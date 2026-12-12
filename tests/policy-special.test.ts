import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { buildApp } from "../apps/api/src/app.ts";
import { upsertMaterial } from "@aihot/backend/content/materials";
import { closeDb, sql } from "@aihot/backend/db";
import { publishArticle } from "@aihot/backend/publication/publish";
import { loadPolicySpecial } from "@aihot/backend/publication/policy-specials";
import { tag } from "./setup.ts";

const T = tag();
const SOURCE = `test-special-${T}`;
const SLUG = "central-economic-work-conference-2026";
const app = await buildApp();

before(async () => {
  await sql`INSERT INTO sources (id, name, kind, tier, participation_mode, site_fulltext, syndicate_fulltext, next_fetch_at)
    VALUES (${SOURCE}, '政策专题测试来源', 'rss', 'T1', 'editorial', false, false, '2100-01-01')`;
});

after(async () => {
  await app.close();
  await sql`DELETE FROM articles WHERE source_id = ${SOURCE}`;
  await sql`DELETE FROM sources WHERE id = ${SOURCE}`;
  await closeDb();
});

async function item(name: string, title: string, timelineAt: string, settings: {
  summary?: string; eligible?: boolean; selected?: boolean; visibility?: string; visibleAfter?: Date;
} = {}) {
  const { articleId } = await upsertMaterial({
    sourceId: SOURCE,
    url: `https://example.org/${T}/${name}`,
    title,
    publishedAt: new Date(timelineAt),
    via: "fetch",
  });
  await sql`INSERT INTO analyses (article_id, input_revision, origin, relevance, category, title_zh, summary_zh, score, selected)
    VALUES (${articleId}, 1, 'rule', 'pass', 'policy', ${title}, ${settings.summary ?? "测试摘要"}, 80, false)`;
  await publishArticle(articleId, { releasedAt: new Date("2026-12-01T00:00:00.000Z") });
  await sql`UPDATE publications SET timeline_at = ${new Date(timelineAt)}, eligible = ${settings.eligible ?? true}, selected = ${settings.selected ?? false},
    visibility = ${settings.visibility ?? "public"}, visible_after = ${settings.visibleAfter ?? new Date("2026-12-01T00:00:00.000Z")}
    WHERE article_id = ${articleId}`;
  return articleId;
}

async function api(url: string) {
  const response = await app.inject({ method: "GET", url });
  return { status: response.statusCode, body: JSON.parse(response.body) as any };
}

test("central economic work conference special returns eligible public policy items in the Beijing timeline window", async () => {
  const original = await item("original", "中央经济工作会议在北京举行", "2026-12-10T00:00:00.000Z", {
    summary: "中央经济工作会议在北京举行，部署明年经济工作。",
  });
  const department = await item("department", "财政部部署贯彻落实中央经济工作会议精神", "2026-12-10T08:00:00.000Z");
  const indirect = await item("indirect", "全国发展和改革工作会议部署2027年发展改革重点任务", "2026-12-11T02:00:00.000Z");
  await sql`UPDATE articles SET body_text = '认真落实中央经济工作会议决策部署，研究部署2027年重点任务。内部匹配标记' WHERE id = ${indirect}`;
  const incidental = await item("incidental", "福建省部署2027年基层交流工作", "2026-12-11T02:30:00.000Z");
  await sql`UPDATE articles SET body_text = '会上学习了中央经济工作会议精神。' WHERE id = ${incidental}`;
  const local = await item("local", "福建省贯彻落实中央经济工作会议部署", "2026-12-11T00:00:00.000Z");
  const interpretation = await item("interpretation", "专家解读中央经济工作会议", "2026-12-11T04:00:00.000Z");

  const mentionOnly = await item("mention-only", "宏观经济运行数据发布", "2026-12-11T05:00:00.000Z", {
    summary: "文章顺带提及中央经济工作会议，但没有报道会议部署或解读。",
  });
  const prior = await item("prior", "中央经济工作会议召开前瞻", "2026-12-09T15:59:59.999Z"); // Before Beijing Dec 10
  const nonEligible = await item("noneligible", "国家发展改革委部署落实中央经济工作会议精神", "2026-12-11T06:00:00.000Z", { eligible: false });
  const unreleased = await item("unreleased", "财政部部署贯彻落实中央经济工作会议精神", "2026-12-11T07:00:00.000Z", {
    selected: true,
    visibleAfter: new Date("2099-12-30T00:00:00.000Z"),
  });
  const nonPublic = await item("nonpublic", "福建省落实中央经济工作会议部署", "2026-12-11T08:00:00.000Z", { visibility: "withdrawn" });

  const response = await api(`/api/site/specials/${SLUG}`);
  assert.equal(response.status, 200);
  assert.deepEqual(Object.keys(response.body).sort(), ["slug", "name", "description", "from", "to", "items"].sort());
  assert.equal(response.body.slug, SLUG);
  assert.equal(response.body.name, "2026 年中央经济工作会议");
  assert.equal(response.body.from, "2026-12-10");
  assert.equal(response.body.to, "2027-11-30");
  assert.equal(typeof response.body.description, "string");

  const byId = new Map(response.body.items.map((entry: any) => [entry.id, entry]));
  const expected = new Map([
    [original, { stage: "original", name: "original" }],
    [department, { stage: "department", name: "department" }],
    [indirect, { stage: "department", name: "indirect" }],
    [local, { stage: "local", name: "local" }],
    [interpretation, { stage: "interpretation", name: "interpretation" }],
  ]);
  for (const [id, { stage, name }] of expected) {
    const entry = byId.get(id) as any;
    assert.ok(entry, `expected qualifying item ${id}`);
    assert.deepEqual(Object.keys(entry).sort(), ["id", "source", "stage", "summary", "timelineAt", "title", "url"].sort());
    assert.equal(entry.stage, stage);
    assert.equal(typeof entry.title, "string");
    assert.equal(typeof entry.summary, "string");
    assert.equal(entry.source, "政策专题测试来源");
    assert.equal(entry.url, `https://example.org/${T}/${name}`);
  }
  assert.ok(!JSON.stringify(response.body).includes("内部匹配标记"));
  const demand = await item("demand", "辽宁监管局督导财政金融协同促内需政策落地", "2026-12-11T05:00:00.000Z");
  const index = await api("/api/site/specials");
  assert.equal(index.status, 200);
  assert.deepEqual(index.body.specials.map((s: { slug: string }) => s.slug), ["fiscal-finance-demand-2026", SLUG]);
  const [policy, meeting] = index.body.specials;
  assert.equal(policy.count, 1);
  assert.equal(policy.latest.title, "辽宁监管局督导财政金融协同促内需政策落地");
  assert.equal(meeting.count, expected.size);
  assert.equal(meeting.latest.title, "专家解读中央经济工作会议");
  assert.equal(meeting.latest.timelineAt, "2026-12-11T04:00:00.000Z");
  assert.ok(!JSON.stringify(index.body).includes("内部匹配标记"));
  await sql`UPDATE publications SET visibility = 'withdrawn' WHERE article_id = ${demand}`;
  assert.deepEqual((await api("/api/site/specials")).body.specials, [meeting]);
  for (const id of [mentionOnly, incidental, prior, nonEligible, unreleased, nonPublic]) {
    assert.equal(byId.has(id), false, `unexpected excluded item ${id}`);
  }
  assert.equal(new Date((byId.get(original) as any).timelineAt).toISOString(), "2026-12-10T00:00:00.000Z");

  const upperBound = await item("upper-bound", "福建省贯彻落实中央经济工作会议部署", "2027-11-29T16:00:00.000Z"); // Beijing Nov 30 00:00
  const beyondUpperBound = await item("beyond-upper-bound", "福建省贯彻落实中央经济工作会议部署", "2027-11-30T16:00:00.000Z"); // Beijing Dec 1 00:00
  const later = await loadPolicySpecial(SLUG, new Date("2027-12-02T00:00:00.000Z"));
  assert.ok(later);
  const laterIds = new Set(later.items.map((entry) => entry.id));
  assert.ok(laterIds.has(upperBound));
  assert.equal(laterIds.has(beyondUpperBound), false);

  assert.equal((await api("/api/site/specials/unknown-special-slug")).status, 404);
});
