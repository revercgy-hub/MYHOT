#!/usr/bin/env node
/**
 * Build an edition from already-public selections without calling a model.
 *   node nas-daily-agent-compose.mjs --dump [--date=YYYY-MM-DD] [--days=3]
 *   node nas-daily-agent-compose.mjs --write --lead=/path/to/lead.json [--replace]
 *   node nas-daily-agent-compose.mjs --fallback
 *
 * Pass the dump's planSha256 in lead.json to bind the lead to the exact edition.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { addDays, beijingDate, isValidDate } from "@aihot/contracts/time";
import { candidates, recentlyCovered } from "@aihot/backend/reports/compose";
import { dailySectionLabel, normalizeDailyLead } from "@aihot/backend/reports/daily-format";
import { sql, closeDb } from "@aihot/backend/db";

async function gather(date, days) {
  const end = new Date(`${date}T09:45:00+08:00`);
  if (end.getTime() > Date.now()) return { date, candidates: 0, reason: "before_cutoff" };
  const covered = await recentlyCovered("daily", date);
  for (let back = 1; back <= days; back += 1) {
    const start = new Date(`${addDays(date, -back)}T09:45:00+08:00`);
    const all = await candidates(start, end, { includeBackfill: true, byRelease: true });
    const fresh = all.filter((c) => !covered.has(c.factKey) && !covered.has(`a:${c.itemId}`));
    if (fresh.length === 0) continue;

    const groups = new Map();
    for (const { category, factKey, ...entry } of fresh) {
      const label = dailySectionLabel(category ?? "");
      const items = groups.get(label) ?? [];
      if (items.length < 8) items.push(entry);
      groups.set(label, items);
    }
    const sections = [...groups].map(([label, items]) => ({ label, items }));
    return {
      date, candidates: fresh.length, windowDays: back, windowStart: start.toISOString(), windowEnd: end.toISOString(),
      sections, repeatsSuppressed: all.length - fresh.length,
    };
  }
  return { date, candidates: 0, reason: "no_new_selections" };
}

async function save(plan, input, { replace, fallback }) {
  const ordered = plan.sections.flatMap((s) => s.items);
  const ids = new Set(ordered.map((it) => it.itemId));
  const model = fallback ? "nas-daily-fallback" : "workbuddy";
  const highlights = Array.isArray(input.highlights)
    ? [...new Set(input.highlights.filter((id) => ids.has(id)))].slice(0, 6)
    : [];
  const content = {
    date: plan.date,
    lead: fallback ? { title: `本期收录 ${ordered.length} 条精选`, leadParagraph: "" }
      : normalizeDailyLead(input.lead, ordered[0]?.title),
    ...(fallback ? { editionNote: "本期按截稿时的已公开精选自动编排。" } : {}),
    highlights,
    sections: plan.sections,
    flashes: [],
    metrics: {
      totalEvents: ordered.length,
      sourcesCount: new Set(ordered.map((e) => e.sourceId)).size,
      modelsReleased: 0,
      firstPartyEvents: ordered.filter((e) => e.firstParty).length,
    },
    windowStart: plan.windowStart,
    windowEnd: plan.windowEnd,
    generator: { version: "agent-compose-v2", model, repeatsSuppressed: plan.repeatsSuppressed },
  };
  return sql.begin(async (tx) => {
    await tx`SELECT pg_advisory_xact_lock(hashtext(${`agent-daily:${plan.date}`}))`;
    const [old] = await tx`SELECT id, revision, content, generated_at, content = ${tx.json(content)}::jsonb AS unchanged FROM reports
      WHERE kind = 'daily' AND key = ${plan.date} FOR UPDATE`;
    if (old?.unchanged) return { written: false, reason: "unchanged" };
    if (old && !replace) return { written: false, reason: "already_published" };
    if (old) {
      await tx`INSERT INTO report_revisions (report_id, revision, content, generated_at, reason)
        VALUES (${old.id}, ${old.revision}, ${tx.json(old.content)}, ${old.generated_at}, 'agent-recompose')
        ON CONFLICT DO NOTHING`;
      await tx`UPDATE reports SET content = ${tx.json(content)}, window_start = ${plan.windowStart}, window_end = ${plan.windowEnd},
        generated_at = now(), updated_at = now(), revision = revision + 1, origin = 'manual', model = ${model} WHERE id = ${old.id}`;
    } else {
      await tx`INSERT INTO reports (kind, key, window_start, window_end, content, generated_at, model, origin)
        VALUES ('daily', ${plan.date}, ${plan.windowStart}, ${plan.windowEnd}, ${tx.json(content)}, now(), ${model}, 'manual')`;
    }
    return { written: true, events: ordered.length, sections: plan.sections.length, windowDays: plan.windowDays };
  });
}

async function main() {
  const { values } = parseArgs({ options: {
    dump: { type: "boolean" }, write: { type: "boolean" }, replace: { type: "boolean" }, fallback: { type: "boolean" },
    date: { type: "string" }, days: { type: "string", default: "3" }, lead: { type: "string" },
  } });
  if ([values.dump, values.write, values.fallback].filter(Boolean).length !== 1 ||
    (values.write && !values.lead) || (values.fallback && (values.replace || values.date || values.lead))) {
    throw new Error("用法：--dump 或 --write --lead=<path> [--replace] 或 --fallback");
  }
  const input = values.write ? JSON.parse(readFileSync(values.lead, "utf8")) : {};
  if (input.date && values.date && input.date !== values.date) throw new Error("导语日期与请求日期不一致");
  const date = input.date ?? values.date ?? beijingDate(Date.now());
  const days = Number(values.days);
  if (typeof date !== "string" || !isValidDate(date)) throw new Error("日报日期须为有效的 YYYY-MM-DD");
  if (!Number.isInteger(days) || days < 1 || days > 7) throw new Error("--days 须为 1–7 的整数");
  const plan = await gather(date, values.fallback ? 1 : days);
  if (!plan.candidates) {
    console.log(JSON.stringify({ ...plan, written: false }));
    return;
  }
  const planSha256 = createHash("sha256").update(JSON.stringify(plan)).digest("hex");
  if (values.dump) {
    console.log(JSON.stringify({ ...plan, planSha256 }, null, 2));
    return;
  }
  if (input.planSha256 != null && input.planSha256 !== planSha256) {
    throw new Error("候选清单已改变，请重新导出并核对导语");
  }
  console.log(JSON.stringify({ date, ...await save(plan, input, values), planSha256 }));
}

try {
  await main();
} finally {
  await closeDb();
}
