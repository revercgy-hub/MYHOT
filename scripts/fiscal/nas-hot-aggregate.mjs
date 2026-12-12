#!/usr/bin/env node
/**
 * Build the hot ranking by aggregating articles about the same event.
 *
 * computeHotRanking() counts a story only when two or more sources report it, and this site's sources
 * never reprint each other, so that rule removes everything. Real overlap exists one level down: the
 * same policy document appears as the ministry's original, a local bureau's forward, and an
 * interpretation. Those share a document title, which makes 《...》 a usable event fingerprint.
 *
 * Articles without a document title fall back to a keyword signature so near-duplicate headlines
 * still cluster, but the ranking prefers document-backed groups.
 *
 * Usage: node nas-hot-aggregate.mjs [--days=30] [--top=10] [--dry]
 */
import { sql, closeDb } from "@aihot/backend/db";

const argv = process.argv.slice(2);
const arg = (n, d) => Number((argv.find((a) => a.startsWith(`--${n}=`)) || `--${n}=${d}`).split("=")[1]);
const days = arg("days", 30);
const topN = arg("top", 10);
const dry = argv.includes("--dry");

const rows = await sql`
  SELECT a.id, a.title, s.name AS src_name, s.id AS src_id, s.tier,
         a.timeline_at, p.url, p.score, p.first_party
  FROM articles a
  JOIN publications p ON p.article_id = a.id AND p.eligible AND p.visibility = 'public'
  JOIN sources s ON s.id = a.source_id
  WHERE a.timeline_at >= now() - make_interval(days => ${days}) AND a.timeline_at <= now()
    AND (NOT p.selected OR p.visible_after <= now())`;
console.log(JSON.stringify({ articles: rows.length, days }));

const norm = (s) => s.replace(/[\s“”"'']/g, "").replace(/[（）()]/g, "");
const DOC_RE = /《([^》]{4,44})》/g;

/** Event fingerprint: the document title if there is one, otherwise a keyword signature. */
function fingerprint(title) {
  const docs = [...title.matchAll(DOC_RE)].map((m) => norm(m[1])).filter((d) => d.length >= 4);
  if (docs.length) return { key: `doc:${docs.sort((a, b) => b.length - a.length)[0]}`, kind: "doc" };
  // Keyword fallback: drop issuer prefixes and boilerplate, keep the meat.
  const cleaned = title
    .replace(/^财政部[^：:]{0,12}监管局[：:]?/, "")
    .replace(/^[^：:]{2,14}(监管局|财政厅|财政局|税务局)[：:]?/, "")
    .replace(/(关于|的通知|的公告|的通知$)/g, "")
    .replace(/[，。、；：""''（）()《》\s]/g, "");
  if (cleaned.length < 8) return null;
  const grams = [];
  for (let i = 0; i + 4 <= Math.min(cleaned.length, 40); i += 4) grams.push(cleaned.slice(i, i + 4));
  return { key: `kw:${grams.slice(0, 5).join("|")}`, kind: "kw" };
}

const groups = new Map();
for (const r of rows) {
  const fp = fingerprint(r.title);
  if (!fp) continue;
  const g = groups.get(fp.key) ?? { key: fp.key, kind: fp.kind, items: [] };
  g.items.push(r);
  groups.set(fp.key, g);
}

const now = Date.now();
const entries = [];
for (const g of groups.values()) {
  const sources = new Set(g.items.map((i) => i.src_id));
  const latest = g.items.reduce((a, b) => (new Date(b.timeline_at) > new Date(a.timeline_at) ? b : a));
  const newest = new Date(latest.timeline_at).getTime();
  const ageDays = (now - newest) / 86400000;
  // Heat rewards breadth (distinct sources), depth (articles) and recency together.
  const breadth = sources.size;
  const depth = g.items.length;
  const recency = Math.max(0, 1 - ageDays / days);
  const heat = Math.round(breadth * 40 + depth * 12 + recency * 30);
  const rep = [...g.items].sort((a, b) => Number(b.first_party) - Number(a.first_party) || Number(b.score ?? 0) - Number(a.score ?? 0))[0];
  entries.push({ g, rep, breadth, depth, heat, newest });
}
entries.sort((a, b) => b.heat - a.heat || b.newest - a.newest);

const top = entries.slice(0, topN);
console.log(JSON.stringify({
  clusters: entries.length,
  multiSource: entries.filter((e) => e.breadth >= 2).length,
  top: top.map((e) => ({ heat: e.heat, srcs: e.breadth, arts: e.depth, title: e.rep.title.slice(0, 34) })),
}, null, 1));

if (dry) { await closeDb().catch(() => {}); process.exit(0); }

const out = top.map((e, idx) => {
  const latest = e.g.items.reduce((a, b) => (new Date(b.timeline_at) > new Date(a.timeline_at) ? b : a));
  const isNew = now - new Date(e.g.items.reduce((a, b) => (new Date(a.timeline_at) < new Date(b.timeline_at) ? a : b)).timeline_at).getTime() < 6 * 3600 * 1000;
  const badges = [];
  if (isNew) badges.push("new");
  if (e.breadth >= 2) badges.push("surge");
  return {
    rank: idx + 1,
    storyId: null,
    storyPublicId: null,
    title: e.rep.title,
    heat: e.heat,
    trend: e.breadth >= 2 ? "up" : "flat",
    trendPct: null,
    badges,
    participantCount: e.breadth,
    sourceCount: e.breadth,
    signalCount: e.g.items.length,
    reportCount: e.g.items.length,
    sourceNames: [...new Set(e.g.items.map((i) => i.src_name))].slice(0, 8),
    latestAt: new Date(latest.timeline_at).toISOString(),
    firstReportAt: new Date(e.g.items.reduce((a, b) => (new Date(a.timeline_at) < new Date(b.timeline_at) ? a : b)).timeline_at).toISOString(),
    representativeItemId: e.rep.id,
    representativeUrl: e.rep.url,
    representativeSource: e.rep.src_name,
    participants: [...new Set(e.g.items.map((i) => i.src_name))].slice(0, 12).map((n) => ({ name: n, kind: "editorial", tier: "T1" })),
  };
});

const [row] = await sql`
  INSERT INTO hot_rankings (computed_at, rule_version, entries, evidence, published)
  VALUES (now(), 'heat-v2-event-cluster', ${sql.json(out)},
          ${sql.json({ days, clusters: entries.length, multiSource: entries.filter((e) => e.breadth >= 2).length, method: "document-title fingerprint" })}, true)
  RETURNING id`;
console.log(JSON.stringify({ rankingId: row.id, entries: out.length, multiSource: out.filter((e) => e.participantCount >= 2).length }));
await closeDb().catch(() => {});
process.exit(0);
