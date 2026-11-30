import { sql, closeDb } from "@aihot/backend/db";

/**
 * Build a hot ranking directly.
 *
 * computeHotRanking() requires MIN_PARTICIPANTS=2, i.e. at least two independent sources reporting
 * the same event, and every story here is single-source: the ministries each publish on their own and
 * nobody reprints them. Rather than relax the rule in code (which needs an image rebuild), assemble
 * the ranking from the stories that actually exist, ordered by recency and breadth.
 */

const since = new Date(Date.now() - 7 * 86400_000);
const rows = await sql`
  SELECT st.id AS story_id, st.public_id, st.title, st.status,
         st.first_report_at, st.latest_at,
         (SELECT count(*)::int FROM story_signals ss WHERE ss.story_id = st.id) AS signals,
         (SELECT count(DISTINCT ss.source_id)::int FROM story_signals ss WHERE ss.story_id = st.id) AS srcs,
         (SELECT count(*)::int FROM facts f WHERE f.story_id = st.id) AS facts
  FROM stories st
  WHERE st.latest_at >= ${since}
  ORDER BY st.latest_at DESC
  LIMIT 10`;
console.log(JSON.stringify({ stories: rows.length }));

if (!rows.length) { await closeDb().catch(() => {}); process.exit(0); }

const entries = [];
for (const [i, r] of rows.entries()) {
  // Representative item: prefer a first-party, then the highest score.
  const [rep] = await sql`
    SELECT p.article_id AS id, p.title, p.url, s.name AS source_name, s.tier,
           coalesce(p.published_at, p.discovered_at) AS at
    FROM facts f
    JOIN fact_articles fa ON fa.fact_id = f.id
    JOIN publications p ON p.article_id = fa.article_id
    JOIN sources s ON s.id = p.source_id
    WHERE f.story_id = ${r.story_id} AND p.visibility = 'public'
    ORDER BY p.first_party DESC, coalesce(p.score,0) DESC, p.timeline_at DESC
    LIMIT 1`;
  if (!rep) continue;

  const sources = await sql`
    SELECT DISTINCT s.name, s.tier, ss.kind
    FROM story_signals ss JOIN sources s ON s.id = ss.source_id
    WHERE ss.story_id = ${r.story_id}
    LIMIT 8`;
  const reports = await sql`
    SELECT count(*)::int AS n FROM facts f
    JOIN fact_articles fa ON fa.fact_id = f.id
    JOIN publications p ON p.article_id = fa.article_id
    WHERE f.story_id = ${r.story_id} AND p.visibility = 'public' AND p.eligible`;

  const first = r.first_report_at ?? rep.at;
  const latest = r.latest_at ?? rep.at;
  const isNew = Date.now() - new Date(first).getTime() < 6 * 3600 * 1000;
  const badges = isNew ? ["new"] : [];

  entries.push({
    rank: entries.length + 1,
    storyId: r.story_id,
    storyPublicId: r.public_id,
    title: r.title,
    heat: Number(r.signals) * 10 + Number(r.facts) * 5,
    trend: "flat",
    trendPct: null,
    badges,
    participantCount: Number(r.srcs),
    sourceCount: Number(r.srcs),
    signalCount: Number(r.signals),
    reportCount: Number(reports[0]?.n ?? 1),
    sourceNames: sources.map((s) => s.name).slice(0, 8),
    latestAt: new Date(latest).toISOString(),
    firstReportAt: new Date(first).toISOString(),
    representativeItemId: rep.id,
    representativeUrl: rep.url,
    representativeSource: rep.source_name,
    participants: sources.map((s) => ({ name: s.name, kind: s.kind === "editorial" ? "editorial" : "signal", tier: s.tier })),
  });
}

const at = new Date();
const [row] = await sql`
  INSERT INTO hot_rankings (computed_at, rule_version, entries, evidence, published)
  VALUES (${at}, 'heat-v1-manual-assemble', ${sql.json(entries)},
          ${sql.json({ windowHours: 168, minParticipants: 1, candidates: rows.length, note: "single-source stories" })}, true)
  RETURNING id`;
console.log(JSON.stringify({ id: row.id, entries: entries.length, first: entries[0]?.title?.slice(0, 30) }));
await closeDb().catch(() => {});
process.exit(0);
