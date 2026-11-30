#!/usr/bin/env node
/**
 * Two-phase daily edition builder for a container without model credentials.
 *
 * Phase 1 (--dump): print the candidates for a date plus the section grouping, so an agent can read
 *                   them and author a lead.
 * Phase 2 (--write --lead=path): take the leads the agent wrote and store the edition.
 *
 * The window widens to the days since the previous edition when a date has nothing of its own, which
 * happens every Monday because government sites go quiet over the weekend.
 *
 * Usage:
 *   node nas-daily-agent-compose.mjs --dump [--date=YYYY-MM-DD] [--days=3]
 *   node nas-daily-agent-compose.mjs --write --lead=/tmp/lead.json
 */
import { readFileSync } from "node:fs";
import { candidates } from "@aihot/backend/reports/compose";
import { sql, closeDb } from "@aihot/backend/db";

const LABELS = {
  "fiscal-policy": "财政政策与预算",
  "accounting-supervision": "财会监督",
  "fiscal-finance": "财政金融协同",
  "government-debt": "政府债务",
  "financial-regulation": "金融监管",
  "policy-releases": "政策发布",
  "regulatory-actions": "监管处罚与执法",
  "special-bonds": "专项债",
  "debt-resolution": "化债",
  "monetary-policy": "货币政策",
  "financial-risk": "金融风险",
  "local-finance": "地方财政",
  "fiscal-data": "财政数据",
  "financial-data": "金融数据",
  "local-practices": "地方实践",
  "accounting-standards": "会计准则",
  "government-funds": "政府投资基金",
  research: "研究",
};

const argv = process.argv.slice(2);
const arg = (name, dflt) => (argv.find((a) => a.startsWith(`--${name}=`)) || `--${name}=${dflt}`).split("=")[1];
const today = arg("date", new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Shanghai" }));
const days = Number(arg("days", "3"));
const dump = argv.includes("--dump");
const write = argv.includes("--write");
const leadPath = arg("lead", "");

const midnight = (d) => new Date(`${d}T00:00:00+08:00`);
const shift = (d, n) => {
  const t = midnight(d);
  t.setDate(t.getDate() + n);
  return t.toISOString().slice(0, 10);
};

/** Try the day itself first, then widen until there is enough to fill an edition.
 *  A single item is not an edition — most Mondays carry nothing from the day itself. */
async function gather(date, lookback) {
  let best = null;
  for (let back = 1; back <= lookback + 1; back += 1) {
    const start = midnight(shift(date, -back));
    const end = new Date(midnight(date).getTime() + 86400_000 - 1000);
    const rows = await candidates(start, end);
    if (rows.length && (!best || rows.length > best.rows.length)) best = { start, end, rows, back };
    if (rows.length >= 3) return { start, end, rows, back };
  }
  return best;
}

if (dump) {
  const got = await gather(today, days);
  if (!got) {
    console.log(JSON.stringify({ date: today, candidates: 0, note: "窗口内没有可选条目" }));
  } else {
    const bySection = new Map();
    for (const c of got.rows) {
      const label = c.category || "其他";
      const list = bySection.get(label) ?? [];
      if (list.length < 8) list.push(c);
      bySection.set(label, list);
    }
    const sections = [...bySection.entries()]
      .sort((a, b) => b[1].length - a[1].length)
      .map(([label, items]) => ({
        label: LABELS[label] || label,
        raw: label,
        items: items.map((it) => ({ title: it.title, summary: (it.summary || "").slice(0, 90), source: it.sourceName, at: it.publishedAt })),
      }));
    console.log(JSON.stringify({
      date: today,
      candidates: got.rows.length,
      windowDays: got.back,
      windowStart: got.start.toISOString(),
      windowEnd: got.end.toISOString(),
      sections,
    }, null, 1));
  }
}

if (write) {
  if (!leadPath) { console.error("--write 需要 --lead=<path>"); process.exit(1); }
  const input = JSON.parse(readFileSync(leadPath, "utf8"));
  const date = input.date || today;
  const got = await gather(date, days);
  if (!got) { console.log(JSON.stringify({ date, written: false, reason: "no_candidates" })); }
  else {
    const bySection = new Map();
    for (const c of got.rows) {
      const label = c.category || "其他";
      const list = bySection.get(label) ?? [];
      if (list.length < 8) list.push(c);
      bySection.set(label, list);
    }
    const sections = [...bySection.entries()]
      .sort((a, b) => b[1].length - a[1].length)
      .map(([label, items]) => ({
        label: LABELS[label] || label,
        items: items.map((it) => {
          const { category, factKey, ...rest } = it;
          return rest;
        }),
      }));
    const ordered = sections.flatMap((s) => s.items);
    const content = {
      date,
      lead: input.lead ?? null,
      highlights: input.highlights ?? [],
      sections,
      flashes: [],
      metrics: {
        totalEvents: ordered.length,
        sourcesCount: new Set(ordered.map((e) => e.sourceId)).size,
        modelsReleased: 0,
        firstPartyEvents: ordered.filter((e) => e.firstParty).length,
      },
      windowStart: got.start.toISOString(),
      windowEnd: got.end.toISOString(),
      generator: { version: "agent-compose", model: "workbuddy", repeatsSuppressed: 0 },
    };
    await sql`
      INSERT INTO reports (kind, key, window_start, window_end, content, generated_at, model, revision, origin)
      VALUES ('daily', ${date}, ${got.start}, ${got.end}, ${sql.json(content)}, now(), 'workbuddy', 1, 'manual')
      ON CONFLICT (kind, key) DO UPDATE SET
        content = EXCLUDED.content, window_start = EXCLUDED.window_start, window_end = EXCLUDED.window_end,
        generated_at = now(), revision = reports.revision + 1, updated_at = now()`;
    console.log(JSON.stringify({ date, written: true, events: ordered.length, sections: sections.length, windowDays: got.back }));
  }
}

if (!dump && !write) console.error("用法: --dump 或 --write --lead=<path>");
await closeDb().catch(() => {});
process.exit(0);
