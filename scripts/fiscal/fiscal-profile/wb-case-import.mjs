#!/usr/bin/env node
/**
 * 案例入库（第二轮整改 · 新语料案例补齐）
 *
 *   node scripts/fiscal/fiscal-profile/wb-case-import.mjs          # 校验 + 生成 SQL
 *   node scripts/fiscal/fiscal-profile/wb-case-import.mjs --push   # 校验后写库
 *
 * 输入：.data/fiscal-qa/fiscal-profile/wb/case-out/case-*.jsonl
 *       {"id","keep","tier","background","core_practices":[],"innovation_points":[],"reference_value":"","quotes":[]}
 * 口径：
 *  - keep=false 的文章只把 is_case_candidate 置 false，不进案例库；
 *  - keep=true 的文章 upsert 进 fiscal_cases，同时 is_case_candidate=true；
 *  - quotes 必须能在原文正文里逐字找到，否则该条引文丢弃（不因此否掉整篇，但记入报告）；
 *  - quality_score 用可复核的规则分（结构化+做法表述+量化+篇幅+分类置信度），不取 LLM 自评分。
 */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const DIR = path.join(ROOT, ".data/fiscal-qa/fiscal-profile");
const WB = path.join(DIR, "wb");
const OUT = path.join(DIR, "classify");
const ARGS = Object.fromEntries(process.argv.slice(2).map((a) => { const m = /^--([^=]+)(?:=(.*))?$/.exec(a); return m ? [m[1], m[2] ?? "true"] : [a, "true"]; }));

const SSH = process.env.MYHOT_NAS_SSH || "C:/Windows/System32/OpenSSH/ssh.exe";
const SSH_CONFIG = process.env.MYHOT_NAS_SSH_CONFIG || path.join(os.homedir(), ".ssh/config.txt");
const HOST = process.env.MYHOT_NAS_HOST || "fnnas";
const DBC = process.env.MYHOT_NAS_DB_CONTAINER || "fiscalhot-staging-db-1";
const DBN = process.env.MYHOT_NAS_DB || "fiscalhot_staging";
const REMOTE_PSQL = `docker exec -i ${DBC} sh -lc 'psql -U "$POSTGRES_USER" -d ${DBN} -At -v ON_ERROR_STOP=1 -f -'`;
/**
 * 两种 SQL 通道，与 pipeline.mjs 一致：默认 SSH→NAS→docker exec；设了 MYHOT_PSQL_URL
 * 则在本机直连 psql（容器内跑时用这个）。两者都用 -At -v ON_ERROR_STOP=1 -f -，输出同构。
 */
const PSQL_URL = process.env.MYHOT_PSQL_URL || "";
const PSQL_ARGS = PSQL_URL ? [PSQL_URL, "-At", "-v", "ON_ERROR_STOP=1", "-f", "-"] : null;
const q = (v) => v === null || v === undefined ? "NULL" : `'${String(v).replace(/\u0000/g, "").replace(/'/g, "''")}'`;
const jb = (v) => `${q(JSON.stringify(v ?? []))}::jsonb`;

function psql(sqlText, label) {
  const r = spawnSync(PSQL_ARGS ? "psql" : SSH, PSQL_ARGS || ["-F", SSH_CONFIG, "-o", "BatchMode=yes", HOST, REMOTE_PSQL], { input: sqlText, encoding: "utf8", maxBuffer: 256 * 1024 * 1024, timeout: 600000 });
  if (r.error) throw new Error(`${PSQL_ARGS ? "psql" : "SSH"} 失败: ${r.error.message}`);
  if (r.status !== 0) throw new Error(`psql 失败(${label || "q"}): ${(r.stderr || r.stdout || "").slice(-1500)}`);
  return r.stdout;
}

/* ---------- 原文与置信度 ---------- */
const candIds = new Set(JSON.parse(fs.readFileSync(path.join(WB, "case-candidates.json"), "utf8")).map((c) => c.id));
const corpus = new Map();
for (const l of fs.readFileSync(path.join(DIR, "corpus.jsonl"), "utf8").split("\n").filter(Boolean)) {
  try { const r = JSON.parse(l); if (candIds.has(r.id)) corpus.set(r.id, r); } catch {}
}
const confRows = psql(`SELECT coalesce(json_agg(json_build_object('id',id,'c',confidence)),'[]'::json) FROM fiscal_articles WHERE is_business_valid IS TRUE;`, "conf");
const conf = new Map(JSON.parse(confRows.trim()).map((r) => [r.id, Number(r.c) || 0.6]));

/* ---------- 读抽取结果 ---------- */
const outDir = path.join(WB, "case-out");
const files = fs.readdirSync(outDir).filter((f) => /^case-\d+\.jsonl$/.test(f)).sort();
const PRACTICE = ["做法", "机制", "闭环", "三步", "四维", "三维", "组合拳", "工作法", "联动", "贯通", "全链条", "体系化", "标准化", "流程化", "清单化", "抓实", "举措"];

const rows = [];
const bad = [];
const droppedQuotes = [];
for (const f of files) {
  for (const line of fs.readFileSync(path.join(outDir, f), "utf8").split("\n")) {
    if (!line.trim()) continue;
    let o;
    try { o = JSON.parse(line); } catch { bad.push({ file: f, reason: "JSON 解析失败", line: line.slice(0, 100) }); continue; }
    const id = String(o.id || "").trim();
    if (!candIds.has(id)) { bad.push({ file: f, reason: "id 不在候选集", id }); continue; }
    const src = corpus.get(id);
    if (!src) { bad.push({ file: f, reason: "语料中无该 id", id }); continue; }
    const body = src.content_text || "";
    const keep = o.keep !== false;
    // 引文逐字校验
    const quotes = [];
    for (const qq of Array.isArray(o.quotes) ? o.quotes : []) {
      const s = String(qq || "").replace(/\s+/g, "").trim();
      if (s.length < 10) continue;
      if (body.replace(/\s+/g, "").includes(s)) quotes.push(String(qq).trim());
      else droppedQuotes.push({ id, quote: String(qq).slice(0, 60) });
    }
    if (keep) {
      const core = (Array.isArray(o.core_practices) ? o.core_practices : []).map((x) => String(x).trim()).filter(Boolean).slice(0, 4);
      const innov = (Array.isArray(o.innovation_points) ? o.innovation_points : []).map((x) => String(x).trim()).filter(Boolean).slice(0, 3);
      // 质量分（规则可复核）
      const sections = (body.match(/(^|\n)\s*(?:[一二三四五六七八九十]+、|（[一二三四五六七八九十]+）|\d+[.、])/g) || []).length;
      const pHits = PRACTICE.filter((k) => (src.title + body).includes(k)).length;
      const quant = (body.match(/\d+(?:\.\d+)?\s*(?:亿元|万元|%|％|家|户|笔|个|项|人|次)/g) || []).length;
      const score = Math.min(0.3, sections * 0.05) + Math.min(0.3, pHits * 0.06) + Math.min(0.2, quant * 0.04)
        + (body.length >= 800 && body.length <= 6000 ? 0.1 : body.length >= 400 ? 0.05 : 0)
        + (conf.get(id) || 0.6) * 0.1;
      rows.push({
        id,
        tier: ["innovation", "practice", "general"].includes(o.tier) ? o.tier : "practice",
        background: String(o.background || "").slice(0, 200),
        core_practices: core.join("；"),
        core_list: core,
        innovation_points: innov,
        reference_value: String(o.reference_value || "").slice(0, 200),
        quotes,
        score: Number(Math.min(1, score).toFixed(3)),
      });
    } else {
      rows.push({ id, drop: true, reason: String(o.reason || "").slice(0, 200) });
    }
  }
}

const keepRows = rows.filter((r) => !r.drop);
const dropRows = rows.filter((r) => r.drop);
const missing = [...candIds].filter((id) => !rows.some((r) => r.id === id));
console.log(`文件 ${files.length} 个；处理 ${rows.length} 篇（入库 ${keepRows.length}，弃用 ${dropRows.length}）；候选 ${candIds.size}；缺 ${missing.length}`);
console.log(`引文丢弃 ${droppedQuotes.length} 条；解析异常 ${bad.length} 条`);
const tiers = keepRows.reduce((a, r) => ((a[r.tier] = (a[r.tier] || 0) + 1), a), {});
console.log("层级分布:", JSON.stringify(tiers));

/* ---------- 生成 SQL ---------- */
fs.mkdirSync(OUT, { recursive: true });
const sql = ["BEGIN;"];
for (const r of dropRows) {
  sql.push(`UPDATE fiscal_articles SET is_case_candidate=false WHERE id=${q(r.id)};`);
}
for (const r of keepRows) {
  sql.push(`UPDATE fiscal_articles SET is_case_candidate=true WHERE id=${q(r.id)};`);
  sql.push(`INSERT INTO fiscal_cases (article_id,background,core_practices,innovation_points_json,reference_value,evidence_quotes_json,confidence,tier,admission_reason,quality_score)
    VALUES (${q(r.id)},${q(r.background)},${q(r.core_practices)},${jb(r.innovation_points)},${q(r.reference_value)},${jb(r.quotes)},${(conf.get(r.id) || 0.6).toFixed(3)},${q(r.tier)},${q(`规则筛为案例候选 + WorkBuddy 逐篇抽取做法；${r.core_list.length} 条做法、${r.innovation_points.length} 条创新点、${r.quotes.length} 条原文引证`)},${r.score})
    ON CONFLICT (article_id) DO UPDATE SET background=EXCLUDED.background, core_practices=EXCLUDED.core_practices,
      innovation_points_json=EXCLUDED.innovation_points_json, reference_value=EXCLUDED.reference_value,
      evidence_quotes_json=EXCLUDED.evidence_quotes_json, tier=EXCLUDED.tier, admission_reason=EXCLUDED.admission_reason,
      quality_score=EXCLUDED.quality_score;`);
}
sql.push("COMMIT;");
const sqlPath = path.join(OUT, "case-apply.sql");
fs.writeFileSync(sqlPath, sql.join("\n"));
console.log(`生成 SQL → ${sqlPath}`);

fs.writeFileSync(path.join(OUT, "case-import-report.json"), JSON.stringify({
  generated_at: new Date().toISOString(),
  files: files.length, processed: rows.length, kept: keepRows.length, dropped: dropRows.length,
  candidates: candIds.size, missing, tiers,
  dropped_quotes: droppedQuotes.slice(0, 30), bad: bad.slice(0, 30),
  drop_reasons: dropRows.map((r) => ({ id: r.id, reason: r.reason })).slice(0, 40),
}, null, 1));
if (missing.length) console.log("缺篇（前 20）:", missing.slice(0, 20).join(","));

if (ARGS.push) {
  if (!keepRows.length) throw new Error("没有可写入的案例");
  const r = psql(sql.join("\n"), "case-apply");
  console.log("写入完成:", r.trim().split("\n").slice(-2).join(" "));
  const chk = psql(`SELECT count(*) total, count(*) FILTER (WHERE tier='innovation') innov, count(*) FILTER (WHERE tier='practice') prac, count(*) FILTER (WHERE tier='general') gen, round(avg(quality_score),3) avg_score FROM fiscal_cases;`, "check");
  console.log("校验:", chk.trim());
} else {
  console.log("未加 --push，仅生成 SQL。");
}
