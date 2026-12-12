#!/usr/bin/env node
/**
 * Mirror fiscal-profile articles into the main site's `articles` pool.
 *
 * 背景：`fiscal_articles`（35 家监管局 · 61 个栏目）与主站 `articles` 是两套采集。实测两边
 * 有 656 篇 URL 相同，但主站缺了约 1900 篇监管局文章——画像抓到的内容里有 3/4 在热点站看不到。
 * 本脚本把画像里「主站没有」的业务文章按统一口径补进主站，之后由既有的判定任务
 * （nas-agent-analysis-import.mjs 那条链）产出 relevance + summary 并投影到 publications。
 *
 * 口径（与主站已有的 backfill 批次一致）：
 * - identity_key 由 identityKeyForUrl() 生成，与主站去重规则完全同源，不会重复入库；
 * - discovered_at = 本次导入时刻，timeline_at = 原文发布日期，backfill=1,
 *   backfill_reason='fiscal-mirror'，因此不会把历史文章顶到时间线最前；
 * - body_status='ok'（正文来自画像已抓取的 content_text），processing_state='new' 交给判定链路；
 * - 只镜像 is_business_valid IS TRUE 的文章；非业务（党务/活动）已在画像侧判死，不进主站池。
 *
 * 幂等：ON CONFLICT (identity_key) DO NOTHING，可反复执行。
 *
 * Usage（容器内）:
 *   node .wb-mirror.mjs                # dry-run，只报计划
 *   node .wb-mirror.mjs --push         # 实际写入
 *   node .wb-mirror.mjs --push --limit=200 --since=2026-06-01
 */
import { sql, closeDb } from "@aihot/backend/db";
import { identityKeyForUrl } from "@aihot/backend/lib/url";
import { contentHash, decideTimeline } from "@aihot/backend/content/materials";
import { init } from "@paralleldrive/cuid2";

const cuid = init({ length: 25 });
const argv = process.argv.slice(2);
const flag = (name) => argv.includes(`--${name}`);
const opt = (name, fallback) => {
  const hit = argv.find((a) => a.startsWith(`--${name}=`));
  return hit === undefined ? fallback : hit.slice(name.length + 3);
};

const PUSH = flag("push");
const LIMIT = Number(opt("limit", "0")) || 0;
const SINCE = opt("since", null);
const INCLUDE_NONBUSINESS = flag("include-nonbusiness");
const SUFFIX = "-supervision-dynamics";
const SUPPLEMENT_CODE = "mof-central-supplement";
const SUPPLEMENT_TARGET = "mof-regional-supervision-dynamics";

const collapse = (s) => String(s ?? "").replace(/\s+/g, " ").trim();

// 1. bureau_code -> sources.id（主站源 id 规则：mof-<code>-supervision-dynamics）
const sourceRows = await sql`
  SELECT id FROM sources WHERE id LIKE 'mof-%' AND id LIKE ${"%" + SUFFIX}`;
const byCode = new Map();
for (const { id } of sourceRows) byCode.set(id.slice(4, -SUFFIX.length), id);
const sourceOf = (code) => {
  if (code === SUPPLEMENT_CODE) return byCode.get(SUPPLEMENT_TARGET.slice(4, -SUFFIX.length)) ?? null;
  return byCode.get(code) ?? null;
};

// 2. 读画像业务文章
const rows = await sql`
  SELECT id, canonical_url, title, content_text, published_at, publish_date,
         bureau_code, column_name, ai_summary
  FROM fiscal_articles
  WHERE canonical_url IS NOT NULL
    AND length(coalesce(content_text, '')) > 200
    ${INCLUDE_NONBUSINESS ? sql`` : sql`AND is_business_valid IS TRUE`}
    ${SINCE ? sql`AND publish_date >= ${SINCE}` : sql``}
  ORDER BY publish_date DESC NULLS LAST`;

// 3. 主站已有 identity
const known = new Set(
  (await sql`SELECT identity_key FROM articles WHERE identity_key LIKE 'url:%'`).map((r) => r.identity_key),
);

// 4. 差异集（同 URL 只留正文最长的一条）
const stats = { scanned: rows.length, alreadyInSite: 0, duplicateInFiscal: 0, badUrl: 0, unmapped: 0 };
const unmapped = new Map();
const picked = new Map();
for (const r of rows) {
  if (!sourceOf(r.bureau_code)) {
    stats.unmapped += 1;
    unmapped.set(r.bureau_code, (unmapped.get(r.bureau_code) ?? 0) + 1);
    continue;
  }
  const key = identityKeyForUrl(r.canonical_url);
  if (!key) {
    stats.badUrl += 1;
    continue;
  }
  if (known.has(key)) {
    stats.alreadyInSite += 1;
    continue;
  }
  const prev = picked.get(key);
  if (prev) {
    stats.duplicateInFiscal += 1;
    if ((r.content_text?.length ?? 0) > (prev.content_text?.length ?? 0)) picked.set(key, r);
    continue;
  }
  picked.set(key, r);
}

let items = [...picked.values()];
if (LIMIT > 0) items = items.slice(0, LIMIT);

const byBureau = {};
for (const r of items) byBureau[r.bureau_code] = (byBureau[r.bureau_code] ?? 0) + 1;

const summary = {
  mode: PUSH ? "push" : "dry-run",
  ...stats,
  toInsert: items.length,
  bureauCount: Object.keys(byBureau).length,
  byBureau,
  unmapped: Object.fromEntries(unmapped),
};
console.log(JSON.stringify(summary, null, 1));

if (!PUSH || items.length === 0) {
  await closeDb();
  process.exit(0);
}

// 5. 写入
const now = new Date();
let inserted = 0;
let skipped = 0;
let failed = 0;
let revisions = 0;
const failures = [];
for (const [i, r] of items.entries()) {
  try {
    const sourceId = sourceOf(r.bureau_code);
    const publishedAt = r.published_at
      ? new Date(r.published_at)
      : r.publish_date
        ? new Date(`${r.publish_date}T00:00:00+08:00`)
        : null;
    const t = decideTimeline(publishedAt, now, "fiscal-mirror");
    const title = collapse(r.title).slice(0, 1000) || r.canonical_url;
    const bodyText = r.content_text;
    const excerpt = r.ai_summary ? collapse(r.ai_summary).slice(0, 500) : null;
    const hash = contentHash({ title, bodyText, excerpt });
    const id = cuid();
    const insertedArticle = await sql.begin(async (tx) => {
      const done = await tx`
      INSERT INTO articles (id, source_id, identity_key, url, title, published_at, published_at_claim,
        discovered_at, timeline_at, backfill, backfill_reason, revision, content_hash, excerpt, body_text,
        body_status, media, raw, processing_state, processing_attempts)
      VALUES (${id}, ${sourceId}, ${identityKeyForUrl(r.canonical_url)}, ${r.canonical_url}, ${title},
        ${t.publishedAt}, ${publishedAt}, ${now}, ${t.timelineAt}, ${t.backfill}, ${t.backfillReason},
        1, ${hash}, ${excerpt}, ${bodyText}, 'ok', ${sql.json([])},
        ${sql.json({ mirror: "fiscal-profile", fiscalArticleId: r.id, bureauCode: r.bureau_code, column: r.column_name })},
        'new', 0)
      ON CONFLICT (identity_key) DO NOTHING
      RETURNING id, revision, content_hash, title, body_text`;
      if (!done.length) return false;
      await tx`INSERT INTO article_revisions (article_id, revision, content_hash, title, body_text)
        VALUES (${id}, 1, ${hash}, ${title}, ${bodyText})`;
      await tx`INSERT INTO article_discoveries (article_id, source_id, via, discovered_at)
        VALUES (${id}, ${sourceId}, 'fetch', ${now}) ON CONFLICT DO NOTHING`;
      return true;
    });
    if (insertedArticle) {
      inserted += 1;
      revisions += 1;
    } else {
      skipped += 1;
    }
  } catch (error) {
    failed += 1;
    if (failures.length < 10) failures.push({ url: r.canonical_url, error: String(error?.message ?? error).slice(0, 200) });
  }
  if ((i + 1) % 200 === 0) console.log(JSON.stringify({ progress: i + 1, inserted, skipped, failed }));
}

console.log(JSON.stringify({ finished: true, inserted, revisions, skipped, failed, failures }, null, 1));
await closeDb();
if (failed) process.exitCode = 1;
