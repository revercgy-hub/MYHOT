#!/usr/bin/env node
/**
 * 案例分层与质量分重算（第二轮整改 P1-案例质量）
 *
 *   node scripts/fiscal/fiscal-profile/case-tier.mjs [--push]
 *
 * 背景：原来 274 条案例全部是 migration 默认的 practice 层，is_featured 全为 false，
 * 排序只能靠入库时间，导致「注会法学习」这类知识性文章和真正的经验做法混在一起。
 *
 * 分层口径（可复核、可解释）：
 *   innovation 重点创新：有首创/试点/新模式/工作法，且正文有量化成效
 *   practice   经验做法：有可复制的机制/做法表述 + 结构化做法分点
 *   general    一般动态：其余（默认不进入「特色案例」列表）
 *
 * 质量分 = 结构化(0-0.3) + 经验表述(0-0.3) + 量化成效(0-0.2) + 篇幅(0-0.1) + 分类置信度(0-0.1)
 */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const DIR = path.join(ROOT, ".data/fiscal-qa/fiscal-profile");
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

function psql(sqlText, label) {
  const r = spawnSync(PSQL_ARGS ? "psql" : SSH, PSQL_ARGS || ["-F", SSH_CONFIG, "-o", "BatchMode=yes", HOST, REMOTE_PSQL], { input: sqlText, encoding: "utf8", maxBuffer: 256 * 1024 * 1024, timeout: 300000 });
  if (r.error) throw new Error(`${PSQL_ARGS ? "psql" : "SSH"} 失败: ${r.error.message}`);
  if (r.status !== 0) throw new Error(`psql 失败(${label || "q"}): ${(r.stderr || r.stdout || "").slice(-1200)}`);
  return r.stdout;
}

const INNOV = ["首创", "率先", "试点", "新模式", "新路径", "创新", "探索", "工作法", "首次", "破题", "首单", "新机制"];
const PRACTICE = ["做法", "机制", "闭环", "三步", "四维", "三维", "组合拳", "工作法", "联动", "贯通", "全链条", "体系化", "标准化", "流程化", "清单化", "抓实", "举措"];
const LEARNING = ["学习", "培训", "宣贯", "研讨", "讲座", "读书", "论坛", "党课", "党建"];

function analyze(rec) {
  const title = rec.title || "";
  const body = rec.content_text || "";
  const len = body.length;
  // 结构化：正文里的分点小标题数量（一、/（一）/1. 等）
  const sections = (body.match(/(^|\n)\s*(?:[一二三四五六七八九十]+、|（[一二三四五六七八九十]+）|\([一二三四五六七八九十]+\)|\d+[.、])/g) || []).length;
  const structScore = Math.min(0.3, sections * 0.05);
  const practiceHits = PRACTICE.filter((k) => title.includes(k) || body.includes(k)).length;
  const innovHits = INNOV.filter((k) => title.includes(k) || body.includes(k)).length;
  const practiceScore = Math.min(0.3, practiceHits * 0.06);
  const quant = (body.match(/\d+(?:\.\d+)?\s*(?:亿元|万元|万元户|%|％|家|户|笔|个|项|人|次)/g) || []).length;
  const quantScore = Math.min(0.2, quant * 0.04);
  const lenScore = len >= 800 && len <= 6000 ? 0.1 : len >= 400 ? 0.05 : 0;
  const isLearning = LEARNING.some((k) => title.includes(k));

  let tier = "general";
  if (!isLearning && innovHits >= 2 && quant >= 2 && len >= 700) tier = "innovation";
  else if (!isLearning && practiceHits >= 3 && sections >= 2 && len >= 600) tier = "practice";

  const reasons = [];
  reasons.push(`正文分点 ${sections} 处`);
  reasons.push(`经验做法词 ${practiceHits} 个`);
  if (quant) reasons.push(`量化成效 ${quant} 处`);
  if (innovHits) reasons.push(`创新表述 ${innovHits} 个`);
  if (isLearning) reasons.push("标题为学习/培训类，不进案例");
  reasons.push(`正文 ${len} 字`);
  return { tier, sections, practiceHits, innovHits, quant, len, isLearning, reason: reasons.join("，"), base: structScore + practiceScore + quantScore + lenScore };
}

const rows = JSON.parse(psql(
  `SELECT coalesce(json_agg(x),'[]'::json) FROM (
     SELECT c.id AS case_id, c.article_id, a.title, a.confidence, a.is_business_valid, a.classification_status, cat.code
     FROM fiscal_cases c JOIN fiscal_articles a ON a.id=c.article_id
     LEFT JOIN fiscal_categories cat ON cat.id=a.primary_category_id
     WHERE c.manual_override = false) x;`, "cases").trim() || "[]");

const corpus = new Map();
for (const l of fs.readFileSync(path.join(DIR, "corpus.jsonl"), "utf8").split("\n").filter(Boolean)) {
  try { const r = JSON.parse(l); corpus.set(r.id, r); } catch { /* skip */ }
}

const sql = ["BEGIN;"];
const report = { checked_at: new Date().toISOString(), total: rows.length, tier: { general: 0, practice: 0, innovation: 0 }, dropped: 0, samples: [] };
for (const r of rows) {
  const rec = corpus.get(r.article_id);
  // 非业务或已排除的文章不进案例库
  if (!rec || r.is_business_valid === false || r.classification_status === "excluded") {
    sql.push(`DELETE FROM fiscal_cases WHERE id=${r.case_id} AND manual_override=false;`);
    report.dropped++;
    continue;
  }
  const a = analyze(rec);
  const conf = Number(r.confidence || 0.6);
  const score = Math.min(0.99, Number((a.base + conf * 0.1).toFixed(3)));
  report.tier[a.tier]++;
  if (report.samples.length < 300) report.samples.push({ article_id: r.article_id, title: (r.title || "").slice(0, 46), cat: r.code, tier: a.tier, score, reason: a.reason });
  sql.push(`UPDATE fiscal_cases SET tier=${q(a.tier)}, admission_reason=${q(a.reason)}, quality_score=${score} WHERE id=${r.case_id} AND manual_override=false;`);
  if (a.tier === "general") continue;
}
sql.push("COMMIT;");
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, "case-tier.sql"), sql.join("\n"));
fs.writeFileSync(path.join(OUT, "case-tier-report.json"), JSON.stringify(report, null, 2));
console.log(`案例 ${report.total} 条：innovation ${report.tier.innovation}，practice ${report.tier.practice}，general ${report.tier.general}，移出案例库（非业务）${report.dropped}`);
console.log(`SQL → ${path.join(OUT, "case-tier.sql")}`);
if (ARGS.push) { const res = psql(sql.join("\n"), "case-tier"); console.log("写库完成:", res.trim().split("\n").slice(-2).join(" | ")); }
else console.log("（未加 --push，仅生成 SQL）");
