import { candidates } from "@aihot/backend/reports/compose";
import { sql, closeDb } from "@aihot/backend/db";

// composeDaily() insists on an LLM-written lead and this container has model calls disabled, so
// assemble the edition here from the same candidate query and store it in the shape the site reads.

const beijingMidnight = (d) => new Date(`${d}T00:00:00+08:00`);
const addDays = (d, n) => {
  const t = beijingMidnight(d);
  t.setDate(t.getDate() + n);
  return t.toISOString().slice(0, 10);
};

const days = await sql`
  SELECT to_char((timeline_at AT TIME ZONE 'Asia/Shanghai')::date, 'YYYY-MM-DD') AS d, count(*)::int AS n
  FROM publications
  WHERE eligible AND selected AND NOT backfill AND visibility = 'public'
    AND timeline_at >= timestamptz '2026-09-01 00:00:00+08'
  GROUP BY 1 ORDER BY 2 DESC LIMIT 12`;
console.log(JSON.stringify({ days: days.map((x) => `${x.d}:${x.n}`) }));

let written = 0;
for (const day of days) {
  const start = beijingMidnight(addDays(day.d, -1));
  const end = beijingMidnight(day.d);
  const all = await candidates(start, end);
  if (!all.length) continue;

  const bySection = new Map();
  for (const c of all) {
    const label = c.category || "其他";
    const list = bySection.get(label) ?? [];
    if (list.length < 8) list.push(c);
    bySection.set(label, list);
  }
  const sections = [...bySection.entries()]
    .sort((a, b) => b[1].length - a[1].length)
    .map(([label, items]) => ({
      label,
      items: items.map((it) => {
        const { category, factKey, ...rest } = it;
        return rest;
      }),
    }));

  const ordered = sections.flatMap((s) => s.items);
  const content = {
    date: day.d,
    lead: null,
    highlights: [],
    sections,
    flashes: [],
    metrics: {
      totalEvents: ordered.length,
      sourcesCount: new Set(ordered.map((e) => e.sourceId)).size,
      modelsReleased: 0,
      firstPartyEvents: ordered.filter((e) => e.firstParty).length,
    },
    windowStart: start.toISOString(),
    windowEnd: end.toISOString(),
    generator: { version: "manual-assemble", model: "none", repeatsSuppressed: 0 },
  };

  await sql`
    INSERT INTO reports (kind, key, window_start, window_end, content, generated_at, model, revision, origin)
    VALUES ('daily', ${day.d}, ${start}, ${end}, ${sql.json(content)}, now(), 'none', 1, 'manual')
    ON CONFLICT (kind, key) DO UPDATE SET
      content = EXCLUDED.content, window_start = EXCLUDED.window_start,
      window_end = EXCLUDED.window_end, generated_at = now(),
      revision = reports.revision + 1, updated_at = now()`;
  written += 1;
  console.log(JSON.stringify({ date: day.d, events: ordered.length, sections: sections.length }));
}

const [c] = await sql`
  SELECT count(*)::int AS n FROM reports
  WHERE (content -> 'metrics' ->> 'totalEvents')::int > 0`;
console.log(JSON.stringify({ written, reportsWithContent: c.n }));
await closeDb().catch(() => {});
process.exit(0);
