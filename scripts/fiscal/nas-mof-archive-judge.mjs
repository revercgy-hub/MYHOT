#!/usr/bin/env node
/**
 * Judge the Ministry of Finance archive by column semantics rather than row by row.
 *
 * These four columns are, by definition, policy documents, official interpretations and fiscal data,
 * so nearly every row is relevant. The exceptions are listed explicitly: procurement notices, staffing
 * announcements and meeting reports that ride along in the notices column.
 */
import { sql, closeDb } from "@aihot/backend/db";
import { publishArticle } from "@aihot/backend/publication/publish";

const BLOCK_RE = /招标|中标|成交|采购|询价|竞争性磋商|人事|招聘|任职|免职|公示|讣告|讣闻|慰问|座谈|会见|调研|走访|党日|党课|警示教育|运动会|联欢|征文/;
const SELECT_RE = /关于印发|指导意见|管理办法|暂行办法|实施细则|专项债|预算调整|政府债务|财政部令|公告20/;

const rows = await sql`
  SELECT a.id, a.title, a.revision, a.body_text, s.name AS src
  FROM articles a JOIN sources s ON s.id = a.source_id
  WHERE a.processing_state = 'new' AND a.body_status = 'ok'
    AND length(coalesce(a.body_text,'')) > 200
    AND s.id IN ('mof-news','mof-policy','mof-interpret','mof-notices','mof-data')`;
console.log(JSON.stringify({ candidates: rows.length }));

let pass = 0, block = 0, selected = 0;
for (const r of rows) {
  const [dup] = await sql`SELECT id FROM analyses WHERE article_id=${r.id} AND input_revision=${r.revision}`;
  if (dup) continue;

  const isBlock = BLOCK_RE.test(r.title);
  let category = "财政政策";
  if (r.src.includes("政策解读")) category = "政策解读";
  else if (r.src.includes("财政数据")) category = "财政数据";
  else if (r.src.includes("通知通告")) category = "财政通知";
  else if (r.src.includes("财政新闻")) category = "财政动态";

  let score = isBlock ? 15 : category === "财政数据" ? 75 : category === "政策解读" ? 70 : 68;
  let isSelected = !isBlock && SELECT_RE.test(r.title) && category !== "财政新闻";

  if (isSelected) { selected += 1; if (selected > 150) isSelected = false; }

  const body = String(r.body_text).replace(/\s+/g, " ").trim();
  const flat = r.title.replace(/\s+/g, "");
  const trimmed = body.startsWith(flat) ? body.slice(flat.length).trim() : body;

  await sql`
    INSERT INTO analyses (article_id, input_revision, origin, model, prompt_version, receipt_ids,
      relevance, category, tags, subjects, title_zh, summary_zh, reason_zh, score, selected, output)
    VALUES (${r.id}, ${r.revision}, 'model', 'workbuddy-agent', 'workbuddy-mof-rule-v1', ${[]}::bigint[],
      ${isBlock ? "block" : "pass"}, ${isBlock ? null : category}, ${[]}::text[], ${[]}::text[],
      ${r.title}, ${isBlock ? null : trimmed.slice(0, 115) || r.title},
      ${isBlock ? "招标采购、人事或会务类，非政策内容" : null},
      ${score}, ${isSelected}, ${sql.json({ by: "rule-mof" })})`;
  await sql`UPDATE articles SET processing_state = ${isBlock ? "blocked" : "analyzed"}, processing_error=NULL WHERE id=${r.id}`;
  await publishArticle(r.id);
  if (isBlock) block += 1; else pass += 1;
}
console.log(JSON.stringify({ finished: true, pass, block, selected }));
await closeDb().catch(() => {});
process.exit(0);
