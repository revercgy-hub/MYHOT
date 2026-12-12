#!/usr/bin/env node
/**
 * 摘要入库（第二轮整改 · 语料补全）
 *
 *   node scripts/fiscal/fiscal-profile/wb-summary-import.mjs           # 只做校验并生成 SQL
 *   node scripts/fiscal/fiscal-profile/wb-summary-import.mjs --push    # 校验后写库
 *
 * 输入：.data/fiscal-qa/fiscal-profile/wb/out/chunk-*.jsonl
 *       每行 {"id":"...","summary":"..."}
 * 口径：
 *  - 只接受待处理清单（pending-summary-ids.json）内的 id，防止错写；
 *  - 同一 id 多条时保留最后一条；
 *  - 摘要长度 30–300 字，超出即判异常并跳过（不写库），在报告里列明；
 *  - model_version / prompt_version 记为 workbuddy-r2，便于回溯是哪条链路产出的。
 */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const DIR = path.join(ROOT, ".data/fiscal-qa/fiscal-profile");
const WB = path.join(DIR, "wb");
const OUT = path.join(ROOT, ".data/fiscal-qa/fiscal-profile/classify");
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
  const r = spawnSync(PSQL_ARGS ? "psql" : SSH, PSQL_ARGS || ["-F", SSH_CONFIG, "-o", "BatchMode=yes", HOST, REMOTE_PSQL], { input: sqlText, encoding: "utf8", maxBuffer: 256 * 1024 * 1024, timeout: 600000 });
  if (r.error) throw new Error(`${PSQL_ARGS ? "psql" : "SSH"} 失败: ${r.error.message}`);
  if (r.status !== 0) throw new Error(`psql 失败(${label || "q"}): ${(r.stderr || r.stdout || "").slice(-1200)}`);
  return r.stdout;
}

/* ---------- 1. 收集 ---------- */
const pending = new Set(JSON.parse(fs.readFileSync(path.join(DIR, "pending-summary-ids.json"), "utf8")).map((x) => (typeof x === "string" ? x : x.id)));
const outDir = path.join(WB, "out");
const files = fs.readdirSync(outDir).filter((f) => /^chunk-\d+\.jsonl$/.test(f)).sort();
const map = new Map();
const dup = [];
const bad = [];
let raw = 0;
for (const f of files) {
  for (const line of fs.readFileSync(path.join(outDir, f), "utf8").split("\n")) {
    if (!line.trim()) continue;
    raw++;
    let o;
    try { o = JSON.parse(line); } catch { bad.push({ file: f, reason: "JSON 解析失败", line: line.slice(0, 80) }); continue; }
    const id = String(o.id || "").trim();
    const s = String(o.summary || "").replace(/\s+/g, " ").trim();
    if (!pending.has(id)) { bad.push({ file: f, reason: "id 不在待处理清单", id }); continue; }
    if (s.length < 30 || s.length > 300) { bad.push({ file: f, reason: `长度 ${s.length} 越界`, id }); continue; }
    if (map.has(id)) dup.push(id);
    map.set(id, s);
  }
}
const missing = [...pending].filter((id) => !map.has(id));
console.log(`分块文件 ${files.length} 个，读入 ${raw} 行`);
console.log(`有效 ${map.size} 篇 / 待处理 ${pending.size} 篇；缺 ${missing.length}；重复 ${dup.length}；剔除 ${bad.length}`);

/* ---------- 2. 生成 SQL ---------- */
fs.mkdirSync(OUT, { recursive: true });
const stamp = new Date().toISOString();
const sql = [];
sql.push("BEGIN;");
let n = 0;
for (const [id, s] of map) {
  n++;
  sql.push(`UPDATE fiscal_articles SET ai_summary=${q(s)}, model_version='workbuddy-r2', prompt_version='wb-summary-r2' WHERE id=${q(id)} AND ai_summary IS NULL;`);
}
sql.push("COMMIT;");
const sqlPath = path.join(OUT, "summary-apply.sql");
fs.writeFileSync(sqlPath, sql.join("\n"));
console.log(`生成 ${n} 条 UPDATE → ${sqlPath}`);

/* ---------- 3. 报告 ---------- */
const lens = [...map.values()].map((s) => s.length);
const report = {
  generated_at: stamp,
  files: files.length,
  raw_lines: raw,
  accepted: map.size,
  pending: pending.size,
  missing,
  duplicates: [...new Set(dup)],
  rejected: bad.slice(0, 50),
  summary_len: { min: Math.min(...lens), max: Math.max(...lens), avg: Math.round(lens.reduce((a, b) => a + b, 0) / lens.length) },
};
fs.writeFileSync(path.join(OUT, "summary-import-report.json"), JSON.stringify(report, null, 1));
console.log(`摘要字数 min=${report.summary_len.min} max=${report.summary_len.max} avg=${report.summary_len.avg}`);
if (missing.length) console.log(`缺篇（前 20）：${missing.slice(0, 20).join(",")}`);
if (bad.length) console.log(`剔除（前 5）：${JSON.stringify(bad.slice(0, 5))}`);

/* ---------- 4. 写库 ---------- */
if (ARGS.push) {
  if (!map.size) throw new Error("没有可写入的摘要");
  const r = psql(sql.join("\n"), "summary-apply");
  console.log("写入完成:", r.trim().split("\n").slice(-2).join(" "));
  const chk = psql(`SELECT count(*) FILTER (WHERE ai_summary IS NOT NULL) AS with_sum, count(*) FILTER (WHERE ai_summary IS NULL AND is_business_valid IS TRUE) AS valid_nosum FROM fiscal_articles;`, "check");
  console.log("校验:", chk.trim());
} else {
  console.log("未加 --push，仅生成 SQL。");
}
