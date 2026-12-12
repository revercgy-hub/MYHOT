import { after, test } from "node:test";
import assert from "node:assert/strict";
import "./setup.ts";
import { upsertMaterial } from "@aihot/backend/content/materials";
import { closeDb, sql } from "@aihot/backend/db";
import { loadPool } from "@aihot/backend/publication/pool";
import { listTopicSummaries, loadTopicFilter, loadTopicPage } from "@aihot/backend/publication/topics";

after(closeDb);

test("institution counts and pages include confirmed official sources and keep the public release gate", async () => {
  const slug = "test-topic-publisher";
  const official = `${slug}-official`;
  const other = `${slug}-other`;
  const allOnly = `${slug}-all`;
  const now = new Date();
  const at = new Date(now.getTime() - 3600_000);
  const later = new Date(now.getTime() + 3600_000);
  await sql`INSERT INTO sources (id, name, kind, first_party, owner_entity_id) VALUES
    (${official}, '测试官方信源', 'rss', true, ${slug}), (${other}, '测试其他信源', 'rss', false, ${slug})`;
  try {
    await sql`INSERT INTO topics (slug, name, grp, entity_id, tags, definition, related, position) VALUES
      (${slug}, '测试机构', 'company', ${slug}, '{}', '测试机构主题', '{}', 1000),
      (${allOnly}, '仅动态', 'field', null, ${[allOnly]}, '测试动态主题', '{}', 1001)`;
    async function entry(name: string, source: string, settings: { tags?: string[]; selected?: boolean; gate?: Date; visibility?: string; eligible?: boolean } = {}) {
      const url = `https://example.org/${slug}/${name}`;
      const { articleId } = await upsertMaterial({ sourceId: source, url, title: name, via: "fetch" });
      await sql`INSERT INTO publications
        (article_id,title,source_id,channel,url,discovered_at,timeline_at,sort_at,visible_after,visibility,eligible,selected,first_party,tags)
        VALUES (${articleId},${name},${source},'news',${url},${at},${at},${at},${settings.gate ?? at},${settings.visibility ?? "public"},
          ${settings.eligible ?? true},${settings.selected ?? true},${source === official},${settings.tags ?? []})`;
      return articleId;
    }
    const bySource = await entry("官方发布无标签", official);
    const both = await entry("官方发布且带标签", official, { tags: [`entity:${slug}`] });
    const bySubject = await entry("其他来源明确主题", other, { tags: [`entity:${slug}`] });
    const dynamic = await entry("官方普通动态", official, { tags: [allOnly], selected: false });
    await entry("其他来源仅提及", other, { tags: [slug] });
    await entry("官方尚未释放", official, { gate: later });
    await entry("官方已撤回", official, { visibility: "withdrawn" });
    await entry("官方不入公开内容池", official, { eligible: false });

    const directory = await listTopicSummaries();
    const topic = directory.find((t) => t.slug === slug);
    assert.deepEqual([topic?.total, topic?.allTotal], [3, 4]);
    assert.deepEqual(new Set((await loadTopicPage(slug, 1, now))?.items.map((i) => i.id)), new Set([bySource, both, bySubject]));
    assert.deepEqual(new Set((await loadTopicPage(slug, 1, now, "all"))?.items.map((i) => i.id)), new Set([bySource, both, bySubject, dynamic]));
    const onlyDynamics = await loadTopicPage(allOnly, 1, now, "all");
    assert.deepEqual([onlyDynamics?.topic.total, onlyDynamics?.topic.allTotal, onlyDynamics?.items[0]?.id], [0, 1, dynamic]);
    const filter = await loadTopicFilter(slug);
    const pool = await loadPool({ channel: "all", category: null, tag: null, topic: slug, ...filter, now });
    assert.deepEqual(new Set(pool.items.map((i) => i.id)), new Set([bySource, both, bySubject, dynamic]));
  } finally {
    await sql`DELETE FROM topics WHERE slug IN ${sql([slug, allOnly])}`;
    await sql`DELETE FROM articles WHERE source_id IN ${sql([official, other])}`;
    await sql`DELETE FROM sources WHERE id IN ${sql([official, other])}`;
  }
});
