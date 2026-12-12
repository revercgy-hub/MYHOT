// A daily's front-page picture comes from the item its lead is about: the editors' lead matched to an
// item by title, never simply the first highlight.
import "./setup.ts";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtemp, rm, rmdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { promisify } from "node:util";
import type { ReportCitation } from "@aihot/contracts/site";
import { upsertMaterial } from "@aihot/backend/content/materials";
import { closeDb, sql } from "@aihot/backend/db";
import { leadItemOf, listReports, loadReport, v1Daily } from "@aihot/backend/publication/reports";

const cite = (itemId: string, title: string) => ({ itemId, title }) as ReportCitation;
const arena = cite("a", "Claude Opus 5.5 (High) 以 1509 分登顶 Arena Text Arena 榜首");
const openai = cite("b", "OpenAI 暂停最强模型的训练与工具使用，披露智能体利用 DNS 漏洞联网及泄露 GitHub token 等安全事件");

after(closeDb);

test("an editors' lead is matched to the item it is written about", () => {
  assert.equal(leadItemOf("OpenAI 暂停最强模型训练与工具使用，披露智能体安全事件", [arena, openai], [arena, openai])?.itemId, "b");
});

test("a lead that matches no item clearly has no item", () => {
  assert.equal(leadItemOf("多家公司发布新模型，行业竞争加剧", [arena], [arena, openai]), undefined);
});

test("without an editors' lead the first highlight leads", () => {
  assert.equal(leadItemOf(undefined, [arena], [openai, arena])?.itemId, "a");
});

test("agent recompose keeps fresh public selections, an archived prior revision, and a consistent public lead", async () => {
  const source = "test-agent-daily";
  const previous = "2026-01-15";
  const key = "2026-01-16";
  const empty = "2026-01-17";
  const dir = await mkdtemp(path.join(tmpdir(), "aihot-agent-daily-"));
  const run = (args: string[]) => promisify(execFile)(process.execPath, ["scripts/fiscal/nas-daily-agent-compose.mjs", ...args]);
  const publicAt = new Date("2026-01-16T00:00:00Z");
  await sql`INSERT INTO sources (id,name,kind) VALUES (${source},'测试信源','rss')`;
  try {
    const legacy = { itemId: "prior-citation", title: "上一期已收录", sourceName: "测试信源" };
    const { articleId } = await upsertMaterial({
      sourceId: source, url: "https://example.org/agent-daily-new", title: "本期新增数据", via: "fetch",
    });
    const { articleId: repeated } = await upsertMaterial({
      sourceId: source, url: "https://example.org/agent-daily-repeat", title: legacy.title, via: "fetch",
    });
    for (const [id, title] of [[articleId, "本期新增数据"], [repeated, legacy.title]] as const) {
      await sql`INSERT INTO publications
        (article_id,title,source_id,channel,url,discovered_at,timeline_at,sort_at,published_at,visible_after,eligible,selected,backfill)
        VALUES (${id},${title},${source},'news','https://example.org',${publicAt},${publicAt},${publicAt},${publicAt},${publicAt},true,true,true)`;
    }
    legacy.itemId = repeated;
    const old = { lead: "旧版纯文字导语", sections: [{ label: "monetary-finance", items: [legacy] }] };
    for (const [date, content] of [[previous, old], [key, old], [empty, { sections: [] }]] as const) {
      await sql`INSERT INTO reports (kind,key,window_start,window_end,content,generated_at,origin)
        VALUES ('daily',${date},'2026-01-14T01:45:00Z','2026-01-16T01:45:00Z',${sql.json(content)},now(),'manual')`;
    }
    const dump = JSON.parse((await run(["--dump", `--date=${key}`])).stdout);
    assert.deepEqual(dump.sections.flatMap((s: { items: { itemId: string }[] }) => s.items.map((i) => i.itemId)), [articleId]);
    assert.equal(dump.windowEnd, "2026-01-16T01:45:00.000Z");
    const leadPath = path.join(dir, "lead.json");
    await writeFile(leadPath, JSON.stringify({ date: key, planSha256: dump.planSha256, lead: "重编后的导语" }));
    const writeArgs = ["--write", `--lead=${leadPath}`, "--replace"];
    assert.equal(JSON.parse((await run(writeArgs)).stdout).written, true);
    assert.equal(JSON.parse((await run(writeArgs)).stdout).reason, "unchanged");
    const report = await loadReport("daily", key);
    assert.deepEqual(report?.lead, { title: "本期新增数据", leadParagraph: "重编后的导语" });
    assert.equal(report?.revision, 2);
    assert.equal(report?.next, null);
    assert.equal((await loadReport("daily", previous))?.sections[0]?.label, "货币与金融运行");
    assert.equal((await v1Daily(previous))?.report.lead?.leadParagraph, "旧版纯文字导语");
    assert.equal(await loadReport("daily", empty), null);
    assert.equal((await listReports("daily")).some((r) => r.key === empty), false);
    const revisions = await sql`SELECT rr.revision FROM report_revisions rr JOIN reports r ON r.id = rr.report_id
      WHERE r.kind='daily' AND r.key=${key}`;
    assert.deepEqual(revisions.map((r) => r.revision), [1]);
  } finally {
    await sql`DELETE FROM reports WHERE kind='daily' AND key IN ${sql([previous, key, empty])}`;
    await sql`DELETE FROM articles WHERE source_id=${source}`;
    await sql`DELETE FROM sources WHERE id=${source}`;
    await rm(path.join(dir, "lead.json"), { force: true });
    await rmdir(dir);
  }
});

test("NAS fallback includes freshly released selections and leaves published editions intact", async () => {
  const source = "test-fallback-daily";
  const date = "2026-01-22";
  const run = async (time: string) => {
    const clock = `data:text/javascript,${encodeURIComponent(`Date.now = () => Date.parse(${JSON.stringify(time)});`)}`;
    const { stdout } = await promisify(execFile)(process.execPath,
      ["--import", clock, "scripts/fiscal/nas-daily-agent-compose.mjs", "--fallback"]);
    return JSON.parse(stdout);
  };
  await sql`INSERT INTO sources (id,name,kind) VALUES (${source},'测试信源','rss')`;
  try {
    for (const [slug, release] of [
      ["before", new Date("2026-01-22T01:44:00Z")],
      ["at-cutoff", new Date("2026-01-22T01:45:00Z")],
    ] as const) {
      const title = `测试精选 ${slug}`;
      const url = `https://example.org/fallback-daily-${slug}`;
      const { articleId } = await upsertMaterial({ sourceId: source, url, title, via: "fetch" });
      const original = new Date("2026-01-19T00:00:00Z");
      await sql`INSERT INTO publications
        (article_id,title,source_id,channel,url,discovered_at,timeline_at,sort_at,published_at,visible_after,eligible,selected)
        VALUES (${articleId},${title},${source},'news',${url},${original},${original},${original},${original},${release},true,true)`;
    }
    assert.equal((await run("2026-01-22T01:43:00Z")).reason, "before_cutoff");
    const [first, second] = await Promise.all([run("2026-01-22T02:15:00Z"), run("2026-01-22T02:15:00Z")]);
    assert.equal([first, second].filter((result) => result.written).length, 1);
    const report = await loadReport("daily", date);
    assert.deepEqual(report?.sections.flatMap((section) => section.items.map((item) => item.title)), ["测试精选 before"]);
    assert.equal(report?.revision, 1);
    assert.match(report?.editionNote ?? "", /已公开精选/);
    await sql`UPDATE reports SET model='workbuddy', content=content - 'editionNote' WHERE kind='daily' AND key=${date}`;
    assert.equal((await run("2026-01-22T02:15:00Z")).reason, "already_published");
    const [saved] = await sql`SELECT model, revision FROM reports WHERE kind='daily' AND key=${date}`;
    assert.equal(saved?.model, "workbuddy");
    assert.equal(saved?.revision, 1);
    assert.equal((await run("2026-01-23T02:15:00Z")).written, true);
    assert.equal((await run("2026-01-24T02:15:00Z")).reason, "no_new_selections");
  } finally {
    await sql`DELETE FROM reports WHERE kind='daily' AND key IN (${date},'2026-01-23')`;
    await sql`DELETE FROM articles WHERE source_id=${source}`;
    await sql`DELETE FROM sources WHERE id=${source}`;
  }
});
