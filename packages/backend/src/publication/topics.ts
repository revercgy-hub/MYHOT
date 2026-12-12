import type { TopicMode, TopicPage, TopicSummary } from "@aihot/contracts/site";
import { readFileSync } from "node:fs";
import path from "node:path";
import { REPO_ROOT } from "../config.ts";
import { sql } from "../db.ts";
import { cached } from "../lib/cache.ts";
import { ITEM_COLUMNS, ITEM_FROM, listedCondition, selectedCondition, toFeedItemSummary, topicCondition, type ItemRow } from "./items.ts";

export interface TopicRow {
  slug: string;
  name: string;
  grp: "company" | "field" | "genre";
  entity_id: string | null;
  tags: string[];
  definition: string;
  related: string[];
  position: number;
}

type TopicCount = { slug: string; total: number; allTotal: number; recent: number; pages: number; indexable: boolean; latest: Date | null };
const topicsCache = cached(
  () => sql<TopicRow[]>`SELECT slug, name, grp, entity_id, tags, definition, related, position FROM topics ORDER BY position`,
  { freshMs: 60_000, maxStaleMs: 10 * 60_000 },
);
// Counts may lag by about a minute, like the public directory cache; item reads always check visibility.
const countsCache = cached(queryTopicCounts, { freshMs: 60_000, maxStaleMs: 10 * 60_000 });

/**
 * The topics (stable slugs, names, definitions, related topics) come from the industry pack
 * (industry/topics.json); every environment seeds them from there. Re-runnable.
 */
export async function seedTopics(): Promise<number> {
  const data = JSON.parse(readFileSync(path.join(REPO_ROOT, "industry/topics.json"), "utf8")) as {
    topics: Array<{ slug: string; name: string; group: string; entityId?: string | null; tags: string[]; definition: string; related?: string[] }>;
  };
  let position = 0;
  for (const t of data.topics) {
    await sql`
      INSERT INTO topics (slug, name, grp, entity_id, tags, definition, related, position)
      VALUES (${t.slug}, ${t.name}, ${t.group}, ${t.entityId ?? null}, ${t.tags}, ${t.definition}, ${t.related ?? []}, ${position++})
      ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, grp = EXCLUDED.grp, entity_id = EXCLUDED.entity_id,
        tags = EXCLUDED.tags, definition = EXCLUDED.definition, related = EXCLUDED.related, position = EXCLUDED.position`;
  }
  topicsCache.clear();
  countsCache.clear();
  return data.topics.length;
}

export function listTopics(): Promise<TopicRow[]> {
  return topicsCache.get();
}

export async function loadTopic(slug: string): Promise<TopicRow | null> {
  return (await listTopics()).find((t) => t.slug === slug) ?? null;
}

// The catalog and earlier imports use both spellings of these official entity IDs.
const ENTITY_ALIASES = new Map([
  ["nfra", "nfsa"], ["nfsa", "nfra"], ["nfra-xiamen", "nfsa-xiamen"], ["nfsa-xiamen", "nfra-xiamen"],
  ["csrc-xiamen", "xiamen-csrc"], ["xiamen-csrc", "csrc-xiamen"],
]);

function topicFilter(t: Pick<TopicRow, "entity_id" | "tags">) {
  if (!t.entity_id) return { topicTags: t.tags, topicOwnerEntityIds: [] };
  const ids = [t.entity_id];
  const alias = ENTITY_ALIASES.get(t.entity_id);
  if (alias) ids.push(alias);
  return { topicTags: ids.map((id) => `entity:${id}`), topicOwnerEntityIds: ids };
}

export async function loadTopicFilter(slug: string) {
  const t = await loadTopic(slug);
  return t ? topicFilter(t) : null;
}

export const TOPIC_PAGE_SIZE = 20;

/** Topic pages exist for every topic; indexing still requires enough released selections. */
export function topicPageCounts(): Promise<TopicCount[]> {
  return countsCache.get();
}

/**
 * Count public entries in one pass. Institution topics use an explicit subject or a
 * verified first-party publisher. An ordinary mention of an institution does not count.
 */
async function queryTopicCounts(): Promise<TopicCount[]> {
  const now = new Date();
  const [topics, items] = await Promise.all([
    listTopics(),
    sql<{ tags: string[]; timeline_at: Date; selected: boolean; owner: string | null }[]>`
      SELECT p.tags, p.timeline_at, ${selectedCondition(now)} AS selected,
        CASE WHEN p.first_party AND s.first_party THEN s.owner_entity_id END AS owner
      FROM publications p JOIN sources s ON s.id = p.source_id
      WHERE ${listedCondition(now)} AND p.eligible`,
  ]);
  const recentFrom = now.getTime() - 30 * 86400_000;
  return topics.map((t) => {
    const filter = topicFilter(t);
    const tags = new Set(filter.topicTags);
    const owners = new Set(filter.topicOwnerEntityIds);
    let total = 0;
    let allTotal = 0;
    let recent = 0;
    let latest: Date | null = null;
    for (const it of items) {
      if (!(it.owner && owners.has(it.owner)) && !it.tags.some((tag) => tags.has(tag))) continue;
      allTotal += 1;
      if (!it.selected) continue;
      total += 1;
      if (it.timeline_at.getTime() > recentFrom) recent += 1;
      if (!latest || it.timeline_at > latest) latest = it.timeline_at;
    }
    return { slug: t.slug, total, allTotal, recent, latest, pages: Math.max(1, Math.ceil(total / TOPIC_PAGE_SIZE)), indexable: total >= 50 || (total >= 20 && recent > 0) };
  });
}

export async function listTopicSummaries(): Promise<TopicSummary[]> {
  const topics = await listTopics();
  const counts = new Map((await topicPageCounts()).map((c) => [c.slug, c]));
  return topics.map((t) => {
    const c = counts.get(t.slug);
    return { slug: t.slug, name: t.name, group: t.grp, definition: t.definition, total: c?.total ?? 0, allTotal: c?.allTotal ?? 0, recent: c?.recent ?? 0, indexable: c?.indexable ?? false, latestAt: c?.latest?.toISOString() ?? null };
  });
}

export async function loadTopicPage(slug: string, page: number, now = new Date(), mode: TopicMode = "selected"): Promise<TopicPage | null> {
  const row = await loadTopic(slug);
  if (!row || page < 1) return null;
  const topics = await listTopicSummaries();
  const topic = topics.find((t) => t.slug === slug);
  if (!topic) return null;
  const total = mode === "all" ? topic.allTotal : topic.total;
  const pageCount = Math.max(1, Math.ceil(total / TOPIC_PAGE_SIZE));
  if (page > pageCount) return null;
  const filter = topicFilter(row);
  const visible = mode === "all" ? listedCondition(now) : selectedCondition(now);
  // Page ids first, then the joins for those rows only.
  const rows = await sql<ItemRow[]>`
    WITH page AS (
      SELECT p.article_id FROM publications p
      WHERE ${visible} AND p.eligible ${topicCondition(filter.topicTags, filter.topicOwnerEntityIds)}
      ORDER BY p.timeline_at DESC, p.article_id DESC
      LIMIT ${TOPIC_PAGE_SIZE} OFFSET ${(page - 1) * TOPIC_PAGE_SIZE})
    SELECT ${ITEM_COLUMNS} ${ITEM_FROM} WHERE p.article_id IN (SELECT article_id FROM page)
    ORDER BY p.timeline_at DESC, p.article_id DESC`;
  const related = row.related.map((r) => topics.find((t) => t.slug === r)).filter((t): t is TopicSummary => !!t && t.allTotal > 0).map((t) => ({ slug: t.slug, name: t.name }));
  return { topic: { ...topic, related }, items: rows.map(toFeedItemSummary), mode, page, pageCount };
}
