#!/usr/bin/env node
/**
 * Apply WorkBuddy agent judgements to the article pipeline.
 *   node judge-apply-agent.mjs <verdict.json>
 *
 * Each verdict row carries {id, revision, relevance, category, tags, title_zh, summary_zh,
 * reason_zh, score, selected}. The row is written to `analyses` (model=workbuddy-agent,
 * prompt_version=workbuddy-judge-v1) and the article is marked analysed; all verdicts are then projected through publishArticle so publications/ledger stay
 * consistent with the normal model path.
 */
import { readFileSync } from "node:fs";
import { sql, closeDb } from "@aihot/backend/db";
import { publishArticleTx } from "@aihot/backend/publication/publish";

const file = process.argv[2];
if (!file) throw new Error("用法：judge-apply-agent.mjs <verdict.json>");

const rows = JSON.parse(readFileSync(file, "utf8"));
const results = [];

for (const r of rows) {
  const result = await sql.begin(async (tx) => {
    const [article] = await tx`SELECT revision FROM articles WHERE id = ${r.id} FOR UPDATE`;
    if (!article) return { id: r.id, skip: "missing" };
    if (article.revision !== r.revision) return { id: r.id, skip: "revision_changed" };

    const [existing] = await tx`SELECT id FROM analyses WHERE article_id = ${r.id}
      AND input_revision = ${r.revision} ORDER BY created_at DESC, id DESC LIMIT 1`;
    if (!existing) {
      await tx`
        INSERT INTO analyses (article_id, input_revision, origin, model, prompt_version, relevance, category,
                              tags, title_zh, summary_zh, reason_zh, score, selected, output)
        VALUES (${r.id}, ${r.revision}, 'model', 'workbuddy-agent', 'workbuddy-judge-v1', ${r.relevance},
                ${r.category}, ${r.tags}, ${r.title_zh}, ${r.summary_zh}, ${r.reason_zh}, ${r.score}, ${r.selected},
                ${tx.json({ judgedBy: "workbuddy-agent", judgedAt: new Date().toISOString() })})`;
      await tx`UPDATE articles SET processing_state = ${r.relevance === "block" ? "blocked" : "analyzed"}, processing_error = NULL, processing_queued_at = NULL,
        processing_retry_at = NULL, updated_at = now() WHERE id = ${r.id}`;
    }
    const publication = await publishArticleTx(tx, r.id);
    return { id: r.id, reused: Boolean(existing), selected: publication?.selected ?? false,
      published: Boolean(publication), visibility: publication?.visibility ?? null };
  });
  results.push(result);
}

const ok = results.filter((x) => !x.skip);
console.log(JSON.stringify({
  total: rows.length,
  applied: ok.length,
  selected: ok.filter((x) => x.selected).length,
  published: ok.filter((x) => x.published).length,
  skipped: results.filter((x) => x.skip),
  results,
}, null, 1));

await closeDb();
