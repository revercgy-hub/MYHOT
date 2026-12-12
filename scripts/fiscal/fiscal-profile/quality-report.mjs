#!/usr/bin/env node
/**
 * 财政监管画像 · 采集覆盖率与数据质量报告（任务书 §7.3 / §7.4）
 * 全部数字来自 NAS 数据库真实查询，未采集/失败站点如实标注，不用 0 代替。
 *   node scripts/fiscal/fiscal-profile/quality-report.mjs --days=90
 */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const DIR = path.join(ROOT, ".data/fiscal-qa/fiscal-profile");
const SRC = JSON.parse(fs.readFileSync(path.join(ROOT, "industry/fiscal/sources.json"), "utf8"));
const DAYS = Number((process.argv.find((a) => a.startsWith("--days=")) || "--days=90").split("=")[1]);
const SSH = process.env.MYHOT_NAS_SSH || "C:/Windows/System32/OpenSSH/ssh.exe";
const SSH_CONFIG = process.env.MYHOT_NAS_SSH_CONFIG || path.join(os.homedir(), ".ssh/config.txt");
const HOST = process.env.MYHOT_NAS_HOST || "fnnas";
const DBC = process.env.MYHOT_NAS_DB_CONTAINER || "fiscalhot-staging-db-1";
const DBN = process.env.MYHOT_NAS_DB || "fiscalhot_staging";
const REMOTE = `docker exec -i ${DBC} sh -lc 'psql -U "$POSTGRES_USER" -d ${DBN} -At -v ON_ERROR_STOP=1 -f -'`;
const today = new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10);
const from = new Date(Date.now() + 8 * 3600000 - (DAYS - 1) * 86400000).toISOString().slice(0, 10);
const q = (v) => v === null || v === undefined ? "NULL" : `'${String(v).replace(/'/g, "''")}'`;

function psql(sql, label) {
  const r = spawnSync(SSH, ["-F", SSH_CONFIG, "-o", "BatchMode=yes", HOST, REMOTE], { input: sql, encoding: "utf8", maxBuffer: 64 * 1024 * 1024, timeout: 300000 });
  if (r.error || r.status !== 0) throw new Error(`psql(${label}) 失败: ${r.error?.message || (r.stderr || "").slice(-600)}`);
  return r.stdout.trim();
}
const query = (sql, label) => JSON.parse(psql(`SELECT coalesce(json_agg(x), '[]'::json) FROM (${sql}) x;`, label) || "[]");

const per = query(`SELECT s.bureau_code, s.bureau_name, s.region_group, s.is_supplement, s.status, s.last_success_at::text,
  (SELECT count(*) FROM fiscal_articles a WHERE a.bureau_code=s.bureau_code) AS total,
  (SELECT count(*) FROM fiscal_articles a WHERE a.bureau_code=s.bureau_code AND a.publish_date >= ${q(from)}) AS in_window,
  (SELECT count(*) FROM fiscal_articles a WHERE a.bureau_code=s.bureau_code AND a.is_business_valid=true) AS valid,
  (SELECT count(*) FROM fiscal_articles a WHERE a.bureau_code=s.bureau_code AND a.is_business_valid=false) AS excluded,
  (SELECT min(publish_date)::text FROM fiscal_articles a WHERE a.bureau_code=s.bureau_code) AS date_min,
  (SELECT max(publish_date)::text FROM fiscal_articles a WHERE a.bureau_code=s.bureau_code) AS date_max,
  (SELECT count(*) FROM fiscal_crawl_errors e WHERE e.source_id=s.bureau_code AND e.created_at > now() - interval '7 days') AS errors_7d,
  (SELECT string_agg(distinct e.error_type, ',') FROM fiscal_crawl_errors e WHERE e.source_id=s.bureau_code AND e.created_at > now() - interval '7 days') AS error_types
  FROM fiscal_sources s ORDER BY s.is_supplement, s.bureau_code`, "per_source");
const runs = query(`SELECT id, trigger_type, started_at::text, finished_at::text, total_sites, success_sites, new_articles, status FROM fiscal_crawl_runs ORDER BY id DESC LIMIT 10`, "runs");
const totals = JSON.parse(psql(`SELECT json_build_object(
  'articles',(SELECT count(*) FROM fiscal_articles),
  'in_window',(SELECT count(*) FROM fiscal_articles WHERE publish_date >= ${q(from)}),
  'valid',(SELECT count(*) FROM fiscal_articles WHERE is_business_valid=true),
  'excluded',(SELECT count(*) FROM fiscal_articles WHERE is_business_valid=false),
  'pending',(SELECT count(*) FROM fiscal_classification_jobs WHERE status='pending'),
  'failed_jobs',(SELECT count(*) FROM fiscal_classification_jobs WHERE status='failed'),
  'cases',(SELECT count(*) FROM fiscal_cases),
  'sources',(SELECT count(*) FROM fiscal_article_sources),
  'errors',(SELECT count(*) FROM fiscal_crawl_errors),
  'date_min',(SELECT min(publish_date)::text FROM fiscal_articles),
  'date_max',(SELECT max(publish_date)::text FROM fiscal_articles),
  'distinct_bureaus',(SELECT count(DISTINCT bureau_code) FROM fiscal_articles));`, "totals").trim() || "{}");

const bureaus = per.filter((p) => !p.is_supplement);
const supplement = per.filter((p) => p.is_supplement);
const state = (p) => p.errors_7d > 0 ? `⚠️ 采集异常（${p.error_types || "未知"}）` : p.in_window > 0 ? "✅ 已覆盖" : "⬜ 未覆盖/无数据";
const covered = bureaus.filter((p) => p.in_window > 0 && p.errors_7d === 0).length;
const failed = bureaus.filter((p) => p.errors_7d > 0);

const lines = [
  `# 财政监管画像 · 采集覆盖率与数据质量报告`,
  ``,
  `生成时间：${new Date().toISOString()}（Asia/Shanghai）｜统计窗口：${from} ~ ${today}（近 ${DAYS} 天）`,
  ``,
  `> 本报告所有数字来自 NAS PostgreSQL \`fiscalhot_staging\` 真实查询。未采集或采集失败的站点**不显示为 0**，单独标注状态与原因。`,
  ``,
  `## 一、总体`, ``,
  `| 指标 | 值 |`, `|---|---|`,
  `| 采集目标 | ${SRC.sources.length}（监管局 ${SRC.sources.length - supplement.length} + 主站补充 ${supplement.length}） |`,
  `| 窗口内已覆盖监管局 | ${covered} / ${bureaus.length} |`,
  `| 近 7 天采集异常站点 | ${failed.length}${failed.length ? "（" + failed.map((f) => `${f.bureau_name}: ${f.error_types || "未知"}`).join("；") + "）" : ""} |`,
  `| 语料库文章总数 | ${totals.articles}（窗口内 ${totals.in_window}） |`,
  `| 实际日期区间 | ${totals.date_min || "—"} ~ ${totals.date_max || "—"} |`,
  `| 有效业务文章 / 规则排除 | ${totals.valid} / ${totals.excluded} |`,
  `| 待 WorkBuddy 标注 / 失败队列 | ${totals.pending} / ${totals.failed_jobs} |`,
  `| 特色案例 | ${totals.cases} |`,
  `| 多来源映射（转载合并保留） | ${totals.sources} |`,
  `| 采集错误明细 | ${totals.errors} 条（见 \`fiscal_crawl_errors\`） |`,
  ``,
  `说明：待标注文章由每日 08:20 的 WorkBuddy automation 分片消化（每轮最多 100 篇）；未标注期间画像对比一律标「不可比」，不以规则猜测填充。`,
  ``,
  `## 二、逐局覆盖（${bureaus.length} 家）`, ``,
  `| # | 监管局 | 地区 | 窗口内篇数 | 累计篇数 | 有效/排除 | 日期区间 | 状态 |`,
  `|---:|---|---|---:|---:|---|---|---|`,
  ...bureaus.map((p, i) => `| ${i + 1} | ${p.bureau_name} | ${p.region_group} | ${p.in_window} | ${p.total} | ${p.valid}/${p.excluded} | ${p.date_min || "—"} ~ ${p.date_max || "—"} | ${state(p)} |`),
  ``,
  `## 三、主站转载补充源`, ``,
  ...supplement.map((p) => `- ${p.bureau_name}：窗口内 ${p.in_window} 篇，累计 ${p.total} 篇，状态 ${state(p)}。与主站原文按标题+正文指纹合并，保留全部来源，不计入 35 局覆盖数。`),
  ``,
  `## 四、采集批次`, ``,
  `| run_id | 触发 | 开始 | 目标站点 | 成功 | 新增 | 状态 |`, `|---:|---|---|---:|---:|---:|---|`,
  ...runs.map((r) => `| ${r.id} | ${r.trigger_type} | ${r.started_at} | ${r.total_sites} | ${r.success_sites} | ${r.new_articles} | ${r.status} |`),
  ``,
  `## 五、数据真实性声明`, ``,
  `- 页面所有数值均来自上述数据库查询，零硬编码模拟数据；每条统计可下钻至 \`fiscal_articles.canonical_url\` 官网原文。`,
  `- 三级去重：规范化 URL / 同机构 7 天标题归一 / SimHash 汉明距离 ≤6 跨站转载合并；合并来源写 \`fiscal_article_sources\`。`,
  `- 采集失败、解析异常、超时均记 \`fiscal_crawl_errors\`，不用历史缓存补足，不伪造文章。`,
  `- 公开文章数量仅反映各监管局公开宣传与业务关注度，不代表实际监管工作量或履职质量。`,
];
const out = path.join(ROOT, "docs/fiscal-finance/FISCAL_PROFILE_QUALITY_REPORT.md");
fs.writeFileSync(out, lines.join("\n"));
fs.writeFileSync(path.join(DIR, "quality-report.json"), JSON.stringify({ generated_at: new Date().toISOString(), window: { from, to: today, days: DAYS }, totals, per_source: per, runs }, null, 2));
console.log(`覆盖 ${covered}/${bureaus.length} 局 | 窗口 ${totals.in_window} 篇 | 待标注 ${totals.pending} | 异常 ${failed.length} 局 | ${totals.errors} 条错误`);
console.log(`报告 → ${out}`);
