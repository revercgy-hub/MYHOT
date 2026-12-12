#!/usr/bin/env node
// node scripts/fiscal/nas-hot-aggregate.mjs [--days=30] [--top=10] [--dry]
// Keep self-contained: NAS also runs a copy of this file from /app.
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HALF_LIFE_DAYS = 5;
const DAY = 86400000;
const norm = (s) => s.replace(/[\s“”"'（）()]/g, "");

function fingerprint(title) {
  const docs = [...title.matchAll(/《([^》]{4,80})》/g)].map((m) => norm(m[1]));
  if (docs.length) return "doc:" + docs.sort((a, b) => b.length - a.length)[0];
  // A common prefix cannot distinguish different auctions, bond issues or meetings.
  const clean = norm(title).replace(/[，。、；：:]/g, "");
  return "title:" + clean.replace(/^(.*?(?:部门|部委|财政部|国务院))(?:关于|发布|明确|印发)(.{8,}?)(?:的通知)?$/, "$1$2");
}

function weight(row, now) {
  const age = Math.max(0, (now - Date.parse(row.timeline_at)) / DAY);
  const score = Math.min(100, Math.max(0, Number(row.score) || 0));
  // A ten-point difference doubles the editorial component. Decay each article
  // independently: a minor follow-up must not renew the original's entire score.
  const importance = 15 + 50 * 2 ** ((score - 80) / 10);
  return importance * (row.selected ? 1.25 : 1) * 2 ** (-age / HALF_LIFE_DAYS);
}

export function rankEvents(rows, now) {
  const groups = new Map();
  for (const row of rows) {
    const key = fingerprint(row.original_title || row.title);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push({ ...row, points: weight(row, now) });
  }
  const entries = [];
  for (const items of groups.values()) {
    items.sort((a, b) => b.points - a.points || Number(b.first_party) - Number(a.first_party)
      || Date.parse(b.timeline_at) - Date.parse(a.timeline_at) || a.id.localeCompare(b.id));
    const rep = items[0];
    const sources = new Map();
    for (const item of items) if (!sources.has(item.src_id)) sources.set(item.src_id, item);
    const others = [...sources.values()].slice(1, 5);
    // Only distinct sources add heat. Further coverage can contribute at most 40%.
    const heat = rep.points + others.reduce((sum, item) => sum + item.points * 0.1, 0);
    const times = items.map((r) => Date.parse(r.timeline_at));
    entries.push({ rep, sources: [...sources.values()], heat, depth: items.length,
      newest: Math.max(...times), first: Math.min(...times) });
  }
  return entries.sort((a, b) => b.heat - a.heat || b.newest - a.newest || a.rep.id.localeCompare(b.rep.id));
}

async function main(sql) {
  const argv = process.argv.slice(2);
  const arg = (key, fallback) => Number(argv.find((a) => a.startsWith("--" + key + "="))?.split("=")[1] ?? fallback);
  const days = arg("days", 30);
  const topN = arg("top", 10);
  if (![days, topN].every((v) => Number.isSafeInteger(v) && v > 0)) throw Error("Invalid window or list size");
  const now = Date.now();
  const rows = await sql`
    SELECT a.id, a.title AS original_title, p.title, s.name AS src_name, s.id AS src_id, s.tier,
           p.timeline_at, p.url, p.score, p.selected, p.first_party
    FROM articles a
    JOIN publications p ON p.article_id = a.id AND p.eligible AND p.visibility = 'public'
    JOIN sources s ON s.id = a.source_id
    WHERE p.timeline_at BETWEEN ${new Date(now - days * DAY)} AND ${new Date(now)}
      AND (NOT p.selected OR p.visible_after <= ${new Date(now)})`;
  const entries = rankEvents(rows, now);
  const top = entries.slice(0, topN);
  const evidence = { days, halfLifeHours: HALF_LIFE_DAYS * 24, articles: rows.length, clusters: entries.length,
    multiSource: entries.filter((e) => e.sources.length >= 2).length, method: "importance, decay, capped distinct sources" };
  console.log(JSON.stringify({ ...evidence, top: top.map((e) => ({ heat: Math.round(e.heat),
    srcs: e.sources.length, arts: e.depth, title: e.rep.title.slice(0, 60) })) }, null, 1));
  if (argv.includes("--dry")) return;
  if (!top.length) throw Error("No public candidates, ranking unchanged");
  const out = top.map(({ rep, sources, heat, depth, newest, first }, idx) => ({
    rank: idx + 1, storyId: null, storyPublicId: null, title: rep.title, heat: Math.round(heat),
    trend: "unknown", trendPct: null, badges: now - first < 6 * 3600000 ? ["new"] : [],
    participantCount: sources.length, sourceCount: sources.length, signalCount: depth, reportCount: depth,
    sourceNames: [...new Set(sources.map((i) => i.src_name))].slice(0, 8),
    latestAt: new Date(newest).toISOString(), firstReportAt: new Date(first).toISOString(),
    representativeItemId: rep.id, representativeUrl: rep.url, representativeSource: rep.src_name,
    participants: sources.slice(0, 12).map((i) => ({ name: i.src_name, kind: "editorial", tier: i.tier })),
  }));
  const [row] = await sql`
    INSERT INTO hot_rankings (computed_at, rule_version, entries, evidence, published)
    VALUES (now(), 'heat-v3-policy', ${sql.json(out)}, ${sql.json(evidence)}, true) RETURNING id`;
  console.log(JSON.stringify({ rankingId: row.id, entries: out.length, multiSource: out.filter((e) => e.sourceCount >= 2).length }));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { sql, closeDb } = await import("@aihot/backend/db");
  try { await main(sql); } finally { await closeDb(); }
}
