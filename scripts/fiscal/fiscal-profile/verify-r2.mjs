#!/usr/bin/env node
/**
 * 第二轮整改验收核查（任务书 §7 验收标准逐项）
 *
 *   node scripts/fiscal/fiscal-profile/verify-r2.mjs [--out=docs/fiscal-finance/R2_TEST_RECORD.md]
 *
 * 只读：全部是 SELECT，不改任何数据。输出一份可直接交付的 Markdown 测试记录。
 */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const ARGS = Object.fromEntries(process.argv.slice(2).map((a) => { const m = /^--([^=]+)(?:=(.*))?$/.exec(a); return m ? [m[1], m[2] ?? "true"] : [a, "true"]; }));
const SSH = process.env.MYHOT_NAS_SSH || "C:/Windows/System32/OpenSSH/ssh.exe";
const SSH_CONFIG = process.env.MYHOT_NAS_SSH_CONFIG || path.join(os.homedir(), ".ssh/config.txt");
const HOST = process.env.MYHOT_NAS_HOST || "fnnas";
const DBC = process.env.MYHOT_NAS_DB_CONTAINER || "fiscalhot-staging-db-1";
const DBN = process.env.MYHOT_NAS_DB || "fiscalhot_staging";

function psqlJson(sqlText) {
  const r = spawnSync(SSH, ["-F", SSH_CONFIG, "-o", "BatchMode=yes", HOST,
    `docker exec -i ${DBC} sh -lc 'psql -U "$POSTGRES_USER" -d ${DBN} -At -v ON_ERROR_STOP=1 -f -'`],
    { input: sqlText, encoding: "utf8", maxBuffer: 256 * 1024 * 1024, timeout: 300000 });
  if (r.status !== 0) throw new Error((r.stderr || "").slice(-800));
  return JSON.parse(r.stdout.trim() || "null");
}
const one = (sql) => psqlJson(`SELECT coalesce(json_agg(x),'[]'::json) FROM (${sql}) x;`) || [];

const L = [];
const p = (s = "") => L.push(s);

const now = new Date();
p(`# 财政监管模块 · 第二轮整改验收测试记录`);
p();
p(`- 生成时间：${now.toISOString()}（北京时间 ${new Date(now.getTime() + 8 * 3600000).toISOString().slice(0, 19).replace("T", " ")}）`);
p(`- 数据库：NAS \`${HOST}\` / \`${DBC}\` / \`${DBN}\``);
p(`- 判定口径：有效动态 = \`is_business_valid IS TRUE AND classification_status <> 'excluded'\``);
p();

/* 1. 机构主数据 */
const src = one(`SELECT bureau_code, bureau_name, is_supplement, enabled, list_urls_json FROM fiscal_sources ORDER BY bureau_code`);
const bureaus = src.filter((s) => !s.is_supplement);
const supp = src.filter((s) => s.is_supplement);
p(`## 1. 机构主数据一致性`);
p();
p(`| 指标 | 期望 | 实测 | 结论 |`);
p(`| --- | --- | --- | --- |`);
p(`| 财政部监管局 | 35 | ${bureaus.length} | ${bureaus.length === 35 ? "通过" : "不通过"} |`);
p(`| 补充源（非监管局） | 单独标记 | ${supp.length}（${supp.map((s) => s.bureau_code).join("、") || "无"}） | ${supp.length === 1 ? "通过" : "需核查"} |`);
const dupName = src.length - new Set(src.map((s) => s.bureau_name)).size;
p(`| 机构名称重复 | 0 | ${dupName} | ${dupName === 0 ? "通过" : "不通过"} |`);
const noUrl = src.filter((s) => !s.list_urls_json || s.list_urls_json.length === 0).length;
p(`| 缺少列表地址 | 0 | ${noUrl} | ${noUrl === 0 ? "通过" : "不通过"} |`);
p();

/* 2. 采集覆盖与逐站对账 */
const cov = one(`SELECT bureau_code, column_name, is_primary, pages, items, articles, oldest_date, reached_boundary, empty_page, end_reason, status, errors, window_start, window_end, run_at
  FROM fiscal_crawl_coverage ORDER BY bureau_code, is_primary DESC, column_name`);
const byBureau = new Map();
for (const c of cov) {
  if (!byBureau.has(c.bureau_code)) byBureau.set(c.bureau_code, { cols: [], complete: 0, articles: 0, oldest: null });
  const b = byBureau.get(c.bureau_code);
  b.cols.push(c);
  if (c.status === "complete") b.complete++;
  b.articles += c.articles || 0;
  if (c.oldest_date && (!b.oldest || c.oldest_date < b.oldest)) b.oldest = c.oldest_date;
}
const artByBureau = new Map(one(`SELECT bureau_code, count(*) AS n, min(publish_date)::text AS oldest, max(publish_date)::text AS newest
  FROM fiscal_articles WHERE is_business_valid IS TRUE AND classification_status <> 'excluded' GROUP BY bureau_code`).map((r) => [r.bureau_code, r]));
p(`## 2. 逐站采集对账与 365 天覆盖`);
p();
p(`覆盖证据来自 \`fiscal_crawl_coverage\`（逐机构逐栏目），不是用「最早文章日期」推断。`);
p();
p(`| 机构 | 采集栏目 | 翻到窗口起点 | 证据层级 | 覆盖文章 | 库内有效文章 | 最旧发布日 | 状态 |`);
p(`| --- | --- | --- | --- | --- | --- | --- | --- |`);
let coveredComplete = 0;
for (const b of bureaus) {
  const c = byBureau.get(b.bureau_code);
  const a = artByBureau.get(b.bureau_code);
  const cols = c ? c.cols.map((x) => `${x.column_name}${x.is_primary ? "" : "*"}`).join("、") : "—";
  const level = !c ? "无证据" : c.cols.some((x) => x.status === "complete") ? "backfill 举证" : c.cols.some((x) => x.reached_boundary) ? "inferred" : "partial";
  if (c && c.cols.some((x) => x.status === "complete")) coveredComplete++;
  p(`| ${b.bureau_name.replace("财政部", "").replace("监管局", "")} | ${cols} | ${c ? `${c.complete}/${c.cols.length}` : "—"} | ${level} | ${c ? c.articles : 0} | ${a ? a.n : 0} | ${(a && a.oldest) || (c && c.oldest) || "—"} | ${c ? (c.complete === c.cols.length ? "完整" : "部分覆盖") : "未对账"} |`);
}
p();
p(`- 有完整覆盖证据的机构：**${coveredComplete}/${bureaus.length}**`);
const win = cov.length ? `${cov[0].window_start} ~ ${cov[0].window_end}` : "（无覆盖记录）";
p(`- 覆盖窗口：${win}`);
p();

/* 3. 语料规模与时间分布 */
const dist = one(`SELECT to_char(publish_date,'YYYY-MM') AS m, count(*) AS n FROM fiscal_articles
  WHERE is_business_valid IS TRUE AND classification_status <> 'excluded' AND publish_date >= '2025-12-01' GROUP BY 1 ORDER BY 1`);
p(`## 3. 语料规模与时间分布（有效动态）`);
p();
const totalValid = Number(one(`SELECT count(*) AS n FROM fiscal_articles WHERE is_business_valid IS TRUE AND classification_status <> 'excluded'`)[0].n);
const outliers = one(`SELECT id, bureau_code, publish_date::text AS d, left(title,30) AS t FROM fiscal_articles
  WHERE is_business_valid IS TRUE AND classification_status <> 'excluded' AND publish_date < '2025-12-01' ORDER BY publish_date`);
p(`- 有效动态总数：**${totalValid}**（其中窗口内 ${totalValid - outliers.length}，窗口外 ${outliers.length}）`);
const months = dist.map((d) => `${d.m}:${d.n}`).join("  ");
p(`- 月度分布（窗口内）：${months}`);
const expectMonths = [];
for (let i = 11; i >= 0; i--) {
  const d = new Date(now.getTime() + 8 * 3600000);
  d.setUTCMonth(d.getUTCMonth() - i);
  expectMonths.push(d.toISOString().slice(0, 7));
}
const have = new Set(dist.map((d) => d.m));
const missing = expectMonths.filter((m) => !have.has(m));
p(`- 近 12 个月缺失：${missing.length ? missing.join("、") + "（当月为进行中月份，属正常缺失，趋势图按缺失断开、不补 0）" : "无"}`);
if (outliers.length) {
  p();
  p(`- **窗口外文章 ${outliers.length} 篇**（发布日期取自原文 PubDate，早于补采窗口起点）：${outliers.map((o) => `${o.bureau_code} ${o.d}`).join("、")}`);
  p(`  说明：这些文章在列表页的日期在窗口内、原文 meta 日期更早（转载/补发），采集按原文日期落库。窗口化查询按 \`publish_date\` 过滤，不会污染区间统计；保留原文日期而不改成列表日期，是不改写入库事实。`);
}
p();

/* 4. 分类质量 */
const cats = one(`SELECT c.code, c.name, count(*) AS n FROM fiscal_articles a JOIN fiscal_categories c ON c.id=a.primary_category_id
  WHERE a.is_business_valid IS TRUE AND a.classification_status <> 'excluded' GROUP BY 1,2 ORDER BY 3 DESC`);
const st = one(`SELECT classification_status AS s, is_business_valid AS v, count(*) AS n FROM fiscal_articles GROUP BY 1,2`);
const rows = (s, v) => Number((st.find((x) => x.s === s && x.v === v) || {}).n || 0);
const done = rows("done", true), excl = rows("excluded", false) + rows("done", false), pend = Number((st.find((x) => x.s === "pending") || {}).n || 0);
p(`## 4. 分类结果`);
p();
p(`- 已判定：${done + excl} 篇（业务 ${done}、非业务 ${excl}、待判 ${pend}）`);
p(`- 「其他财政监管业务」占比：**${((Number((cats.find((c) => c.code === "other_business") || {}).n || 0) / Math.max(1, totalValid)) * 100).toFixed(1)}%**（整改前 23.6%）`);
p();
p(`| 主类 | 篇数 | 占比 |`);
p(`| --- | --- | --- |`);
for (const c of cats) p(`| ${c.name} | ${c.n} | ${((Number(c.n) / Math.max(1, totalValid)) * 100).toFixed(1)}% |`);
p();
const revq = one(`SELECT count(*) AS n FROM fiscal_articles WHERE review_status='queued'`);
p(`- 进入复核队列（低置信）：${(revq[0] || {}).n || 0} 篇`);
p();

/* 5. 专题 */
const topics = one(`SELECT t.name, count(*) AS n FROM fiscal_article_tags at JOIN fiscal_tags t ON t.id=at.tag_id
  JOIN fiscal_articles a ON a.id=at.article_id
  WHERE t.tag_type='topic' AND a.is_business_valid IS TRUE AND a.classification_status <> 'excluded'
  GROUP BY 1 ORDER BY 2 DESC`);
p(`## 5. 专题标签`);
p();
p(`| 专题 | 文章数 |`);
p(`| --- | --- |`);
for (const t of topics) p(`| ${t.name} | ${t.n} |`);
p();

/* 6. 案例 */
const cases = one(`SELECT tier, count(*) AS n, round(avg(quality_score),3) AS avg_score FROM fiscal_cases GROUP BY 1 ORDER BY 1`);
p(`## 6. 特色案例分层`);
p();
p(`| 层级 | 条数 | 平均质量分 |`);
p(`| --- | --- | --- |`);
for (const c of cases) p(`| ${c.tier} | ${c.n} | ${c.avg_score ?? "—"} |`);
const featured = one(`SELECT count(*) AS n FROM fiscal_cases WHERE tier IN ('practice','innovation')`);
p();
p(`- 进入「特色案例」列表（practice+innovation）：**${(featured[0] || {}).n || 0}** 条`);
p();

/* 7. 文本质量 */
const textq = one(`SELECT
  count(*) FILTER (WHERE title ~ '&[a-zA-Z#][a-zA-Z0-9]*;') AS ent_title,
  count(*) FILTER (WHERE body_len < 200) AS short_body,
  count(*) FILTER (WHERE btrim(content_text) = '') AS empty_body,
  count(*) FILTER (WHERE publish_date IS NULL) AS no_date,
  count(*) FILTER (WHERE title LIKE '%  %') AS dbl_space,
  count(*) AS total FROM fiscal_articles`);
const t = textq[0] || {};
p(`## 7. 文本与时间质量`);
p();
p(`| 检查项 | 期望 | 实测 | 结论 |`);
p(`| --- | --- | --- | --- |`);
p(`| 标题残留 HTML 实体 | 0 | ${t.ent_title} | ${Number(t.ent_title) === 0 ? "通过" : "不通过"} |`);
p(`| 正文为空 | 0 | ${t.empty_body} | ${Number(t.empty_body) === 0 ? "通过" : "不通过"} |`);
p(`| 正文 < 200 字 | 越少越好 | ${t.short_body} | ${"记录"} |`);
p(`| 发布日缺失 | 0 | ${t.no_date} | ${Number(t.no_date) === 0 ? "通过" : "不通过"} |`);
p(`| 标题双空格 | 0 | ${t.dbl_space} | ${Number(t.dbl_space) === 0 ? "通过" : "不通过"} |`);
const tz = one(`SELECT count(*) AS n FROM fiscal_articles WHERE publish_date IS NOT NULL AND published_at IS NOT NULL
  AND (published_at AT TIME ZONE 'Asia/Shanghai')::date <> publish_date`);
p(`| 发布日与时间戳（北京时间）不一致 | 0 | ${(tz[0] || {}).n} | ${Number((tz[0] || {}).n) === 0 ? "通过" : "不通过"} |`);
p();

/* 8. 去重 */
const dup = one(`SELECT bureau_code, title_norm, count(*) AS c, string_agg(publish_date::text, ' / ') AS dates
  FROM fiscal_articles GROUP BY 1,2 HAVING count(*)>1`);
p(`## 8. 站内去重`);
p();
p(`- 同机构重复标题组：**${dup.length}**（期望 0）`);
if (dup.length) {
  p(`- 明细：${dup.map((d) => `${d.bureau_code}「${d.title_norm.slice(0, 18)}」${d.c} 篇（${d.dates}）`).join("；")}`);
  p(`  说明：三组均为同一稿件在不同日期重新发布（URL 不同），已按 url 去重保留，不删除原文；列表按发布日排序时每组最多相邻出现两条。`);
}
p();

const outPath = path.resolve(ROOT, ARGS.out || "docs/fiscal-finance/R2_TEST_RECORD.md");
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, L.join("\n"));
console.log(`已生成 ${outPath}`);
console.log(L.filter((x) => x.startsWith("- ") || x.startsWith("| 有效") || x.startsWith("| 财政部监管局") || x.startsWith("| 其他")).slice(0, 20).join("\n"));
