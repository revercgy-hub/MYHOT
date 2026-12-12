import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { buildApp } from "../apps/api/src/app.ts";
import { upsertMaterial } from "@aihot/backend/content/materials";
import { closeDb, sql } from "@aihot/backend/db";
import { publishArticle } from "@aihot/backend/publication/publish";
import { loadPool } from "@aihot/backend/publication/pool";
import { parsePoolDates } from "@aihot/contracts/site";
import { tag } from "./setup.ts";

const T = tag();
const SOURCE = `test-pool-date-${T}`;
const app = await buildApp();
const now = new Date("2026-12-20T00:00:00.000Z");

before(async () => {
  await sql`INSERT INTO sources (id, name, kind, tier, participation_mode, site_fulltext, syndicate_fulltext, next_fetch_at)
    VALUES (${SOURCE}, 'Pool date test', 'rss', 'T1', 'editorial', false, false, '2100-01-01')`;
});

after(async () => {
  await app.close();
  await sql`DELETE FROM articles WHERE source_id = ${SOURCE}`;
  await sql`DELETE FROM sources WHERE id = ${SOURCE}`;
  await closeDb();
});

async function item(name: string, publishedAt: string, settings: { eligible?: boolean; visibility?: string; visibleAfter?: Date; summary?: string; title?: string; selected?: boolean } = {}) {
  const { articleId } = await upsertMaterial({
    sourceId: SOURCE,
    url: `https://example.org/${T}/${name}`,
    title: settings.title ?? `${name} ${T}`,
    publishedAt: new Date(publishedAt),
    via: "fetch",
  });
  await sql`INSERT INTO analyses (article_id, input_revision, origin, relevance, category, title_zh, summary_zh, score, selected)
    VALUES (${articleId}, 1, 'rule', 'pass', 'industry', ${settings.title ?? `${name} ${T}`}, ${settings.summary ?? "ordinary summary"}, 80, false)`;
  await publishArticle(articleId, { releasedAt: new Date("2026-12-01T00:00:00Z") });
  await sql`UPDATE publications SET tags = ${[T]}::text[], timeline_at = ${new Date(publishedAt)}, eligible = ${settings.eligible ?? true}, selected = ${settings.selected ?? false},
    visibility = ${settings.visibility ?? "public"}, visible_after = ${settings.visibleAfter ?? new Date("2026-12-01T00:00:00Z")}
    WHERE article_id = ${articleId}`;
  return articleId;
}

async function api(url: string) {
  const response = await app.inject({ method: "GET", url });
  return { status: response.statusCode, body: JSON.parse(response.body) as any };
}

test("parsePoolDates accepts optional ISO calendar dates and rejects malformed or reversed ranges", () => {
  assert.deepEqual(parsePoolDates(), { from: null, to: null });
  assert.deepEqual(parsePoolDates("2026-12-01", null), { from: "2026-12-01", to: null });
  assert.deepEqual(parsePoolDates(null, "2026-12-31"), { from: null, to: "2026-12-31" });
  assert.deepEqual(parsePoolDates("", ""), { from: null, to: null });
  assert.equal(parsePoolDates("2026-02-30", null), null);
  assert.equal(parsePoolDates("2026-12-01T00:00:00Z", null), null);
  assert.equal(parsePoolDates("2026-12-03", "2026-12-02"), null);
});

test("pool date bounds use Shanghai timeline calendar days, include endpoints, and preserve visibility and search behavior", async () => {
  const start = await item("range-start", "2026-12-01T16:00:00.000Z", { title: `needlex ${T} range-start`, summary: `needlex ${T}` }); // Dec 2 00:00 Shanghai
  const insideOld = await item("range-old-match", "2026-12-02T05:00:00.000Z", { summary: `needlex ${T}` });
  const insideNew = await item("range-new-match", "2026-12-03T05:00:00.000Z", { summary: "ordinary summary" });
  const end = await item("range-end", "2026-12-03T16:00:00.000Z", { summary: `needlex ${T}` }); // Dec 4 00:00 Shanghai
  const before = await item("range-before", "2026-12-01T15:59:59.999Z");
  const after = await item("range-after", "2026-12-04T16:00:00.000Z");
  const ineligible = await item("range-ineligible", "2026-12-02T08:00:00.000Z", { eligible: false });
  const withdrawn = await item("range-withdrawn", "2026-12-02T09:00:00.000Z", { visibility: "withdrawn" });
  const unreleased = await item("range-unreleased", "2026-12-02T10:00:00.000Z", { selected: true, visibleAfter: new Date("2099-12-30T00:00:00Z") });
  const range = { from: "2026-12-02", to: "2026-12-04" };
  const scope = { channel: "all" as const, category: null, tag: T };
  const direct = await loadPool({ ...scope, ...range, now });
  assert.deepEqual(new Set(direct.items.map((entry) => entry.id)), new Set([start, insideOld, insideNew, end]));
  assert.equal(direct.total, 4);
  assert.equal(direct.pageCount, 1);
  // Exercise the live count cache without a search term or fixed clock.
  const firstDay = await loadPool({ ...scope, from: range.from, to: range.from });
  const lastDay = await loadPool({ ...scope, from: range.to, to: range.to });
  assert.equal(firstDay.total, 2);
  assert.equal(lastDay.total, 1);
  assert.equal((await loadPool({ ...scope, ...range })).total, 4);

  const oneSided = await loadPool({ ...scope, from: "2026-12-04", now });
  assert.deepEqual(new Set(oneSided.items.map((entry) => entry.id)), new Set([end, after]));
  const otherSided = await loadPool({ ...scope, to: "2026-12-02", now });
  assert.deepEqual(new Set(otherSided.items.map((entry) => entry.id)), new Set([before, start, insideOld]));

  const timeSearch = await loadPool({ channel: "all", category: null, tag: null, ...range, q: `needlex ${T}`, tab: "time", now });
  const relevanceSearch = await loadPool({ channel: "all", category: null, tag: null, ...range, q: `needlex ${T}`, tab: "relevance", now });
  assert.deepEqual(timeSearch.items.map((entry) => entry.id), [end, insideOld, start]);
  assert.deepEqual(relevanceSearch.items.map((entry) => entry.id), [start, end, insideOld]);
  assert.equal(timeSearch.total, 3);
  assert.equal(relevanceSearch.total, 3);

  const response = await api(`/api/site/pool?channel=all&q=${encodeURIComponent(T)}&from=2026-12-02&to=2026-12-04`);
  assert.equal(response.status, 200);
  assert.deepEqual(new Set(response.body.items.map((entry: { id: string }) => entry.id)), new Set([start, insideOld, insideNew, end]));
  assert.equal(response.body.total, 4);
  assert.equal(response.body.pageCount, 1);
  for (const bad of ["from=2026-02-30", "to=2026-1-02", "from=2026-12-03&to=2026-12-02", "to=0000-01-01", "from=2026-12-01&from=2026-12-02"]) {
    assert.equal((await api(`/api/site/pool?${bad}`)).status, 400, bad);
  }
  const fromOnly = await api(`/api/site/pool?q=${encodeURIComponent(T)}&from=2026-12-04`);
  assert.deepEqual(new Set(fromOnly.body.items.map((entry: { id: string }) => entry.id)), new Set([end, after]));
  const emptyDates = await api(`/api/site/pool?q=${encodeURIComponent(T)}&from=&to=`);
  const noDates = await api(`/api/site/pool?q=${encodeURIComponent(T)}`);
  assert.deepEqual(emptyDates.body.items.map((entry: { id: string }) => entry.id), noDates.body.items.map((entry: { id: string }) => entry.id));
  assert.ok([ineligible, withdrawn, unreleased].every((id) => !direct.items.some((entry) => entry.id === id)));
});
