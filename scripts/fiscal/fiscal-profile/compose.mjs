#!/usr/bin/env node
/**
 * 财政监管业务画像 · 局×周期画像聚合（任务书 §2.1 / §2.2 / §6）
 *
 * 读 fiscal_articles 已标注结果 → 写 fiscal_profiles 与 fiscal_settings.overview_cache，
 * 并在 .data 下产出可审计的 profiles.json / profiles.md。
 *
 * 关键口径：
 *  - 8 大主类严格互斥，占比分母 = 已分类且 is_business_valid=true 的文章数；
 *  - 横向专题可重叠，不参与主类占比；
 *  - 上期窗口未标注（覆盖率 < 0.6 或样本 < 10）时，变化一律标「不可比」，绝不输出「新增/升温」；
 *  - 未采集 / 采集失败站点不显示为 0，按 fiscal_sources.status 与 crawl_errors 标注四态。
 *
 *   node scripts/fiscal/fiscal-profile/compose.mjs --days=90 --push
 */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const DIR = path.join(ROOT, ".data/fiscal-qa/fiscal-profile");
const TAX = JSON.parse(fs.readFileSync(path.join(ROOT, "industry/fiscal/taxonomy.json"), "utf8"));
const SRC = JSON.parse(fs.readFileSync(path.join(ROOT, "industry/fiscal/sources.json"), "utf8"));
const ARGS = Object.fromEntries(process.argv.slice(2).map((a) => { const m = /^--([^=]+)(?:=(.*))?$/.exec(a); return m ? [m[1], m[2] ?? "true"] : [a, "true"]; }));
const DAYS = Number(ARGS.days || 90);

const SSH = process.env.MYHOT_NAS_SSH || "C:/Windows/System32/OpenSSH/ssh.exe";
const SSH_CONFIG = process.env.MYHOT_NAS_SSH_CONFIG || path.join(os.homedir(), ".ssh/config.txt");
const HOST = process.env.MYHOT_NAS_HOST || "fnnas";
const DBC = process.env.MYHOT_NAS_DB_CONTAINER || "fiscalhot-staging-db-1";
const DBN = process.env.MYHOT_NAS_DB || "fiscalhot_staging";
const REMOTE = `docker exec -i ${DBC} sh -lc 'psql -U "$POSTGRES_USER" -d ${DBN} -At -v ON_ERROR_STOP=1 -f -'`;
/**
 * 两种 SQL 通道，与 pipeline.mjs 一致：默认 SSH→NAS→docker exec；设了 MYHOT_PSQL_URL
 * 则在本机直连 psql（容器内跑时用这个）。两者都用 -At -v ON_ERROR_STOP=1 -f -，输出同构。
 */
const PSQL_URL = process.env.MYHOT_PSQL_URL || "";
const PSQL_ARGS = PSQL_URL ? [PSQL_URL, "-At", "-v", "ON_ERROR_STOP=1", "-f", "-"] : null;
const q = (v) => v === null || v === undefined ? "NULL" : `'${String(v).replace(/\u0000/g, "").replace(/'/g, "''")}'`;
const jb = (v) => `${q(JSON.stringify(v ?? {}))}::jsonb`;
const bjToday = new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10);
const dateMinus = (d, n) => new Date(Date.parse(d + "T00:00:00Z") - n * 86400000).toISOString().slice(0, 10);

function psql(sql, label) {
  const r = spawnSync(PSQL_ARGS ? "psql" : SSH, PSQL_ARGS || ["-F", SSH_CONFIG, "-o", "BatchMode=yes", HOST, REMOTE], { input: sql, encoding: "utf8", maxBuffer: 128 * 1024 * 1024, timeout: 300000 });
  if (r.error) throw new Error(`${PSQL_ARGS ? "psql" : "SSH"} 失败: ${r.error.message}`);
  if (r.status !== 0) throw new Error(`psql 失败(${label}): ${(r.stderr || r.stdout || "").slice(-1000)}`);
  return r.stdout.trim();
}

const FROM = dateMinus(bjToday, DAYS - 1);
const PREV_TO = dateMinus(FROM, 1);
const PREV_FROM = dateMinus(PREV_TO, DAYS - 1);

function fetchWindow(start, end) {
  const sql = `SELECT coalesce(json_agg(x), '[]'::json) FROM (
    SELECT a.id, a.bureau_code, a.publish_date::text AS date, c.name AS category, a.work_stage,
      a.is_business_valid, a.is_case_candidate, a.classification_status,
      (SELECT coalesce(json_agg(t.name), '[]'::json) FROM fiscal_article_tags at
        JOIN fiscal_tags t ON t.id = at.tag_id WHERE at.article_id = a.id AND t.tag_type = 'topic') AS topics
    FROM fiscal_articles a LEFT JOIN fiscal_categories c ON c.id = a.primary_category_id
    WHERE a.publish_date BETWEEN ${q(start)} AND ${q(end)}) x;`;
  return JSON.parse(psql(sql, "window") || "[]");
}
function fetchHealth() {
  const sql = `SELECT coalesce(json_agg(x), '[]'::json) FROM (
    SELECT s.bureau_code, s.bureau_name, s.region_group, s.is_supplement, s.status, s.last_success_at::text,
      (SELECT count(*) FROM fiscal_articles a WHERE a.bureau_code = s.bureau_code AND a.is_business_valid = true
        AND a.publish_date >= ${q(FROM)}) AS valid_90d,
      (SELECT count(*) FROM fiscal_crawl_errors e WHERE e.source_id = s.bureau_code AND e.created_at > now() - interval '7 days') AS errors_7d
    FROM fiscal_sources s) x;`;
  return JSON.parse(psql(sql, "health") || "[]");
}

const countBy = (arr, key) => {
  const c = {};
  for (const r of arr) for (const v of (Array.isArray(r[key]) ? r[key] : r[key] ? [r[key]] : [])) c[v] = (c[v] || 0) + 1;
  return Object.entries(c).sort((a, b) => b[1] - a[1]).map(([name, count]) => ({ name, count }));
};
const pct = (rows, name) => { const v = rows.filter((r) => r.category === name).length; return rows.length ? Number((v / rows.length).toFixed(3)) : 0; };
const isoWeek = (d) => { const t = new Date(d + "T00:00:00Z"); const day = (t.getUTCDay() + 6) % 7; t.setUTCDate(t.getUTCDate() - day + 3); const first = new Date(Date.UTC(t.getUTCFullYear(), 0, 4)); return `${t.getUTCFullYear()}-W${String(1 + Math.round(((t - first) / 86400000 - 3 + ((first.getUTCDay() + 6) % 7)) / 7)).padStart(2, "0")}`; };

function metrics(rows) {
  const valid = rows.filter((r) => r.is_business_valid === true && r.category);
  const excluded = rows.filter((r) => r.is_business_valid === false);
  const categories = TAX.primary_categories.map((c) => ({ name: c.name, count: valid.filter((r) => r.category === c.name).length, share: pct(valid, c.name) }));
  const weekly = {};
  for (const r of valid) { const w = isoWeek(r.date); weekly[w] = (weekly[w] || 0) + 1; }
  return {
    total: rows.length, valid: valid.length, excluded: excluded.length,
    untagged: rows.length - valid.length - excluded.length,
    business_ratio: rows.length ? Number((valid.length / rows.length).toFixed(3)) : 0,
    tagged_coverage: rows.length ? Number(((valid.length + excluded.length) / rows.length).toFixed(3)) : 0,
    categories: categories.filter((c) => c.count > 0).sort((a, b) => b.count - a.count),
    topics: countBy(valid, "topics"), stages: countBy(valid, "work_stage"),
    cases: valid.filter((r) => r.is_case_candidate).length,
    weekly: Object.entries(weekly).sort().map(([week, count]) => ({ week, count })),
  };
}

function main() {
  const cur = fetchWindow(FROM, bjToday);
  const prev = fetchWindow(PREV_FROM, PREV_TO);
  const health = fetchHealth();
  const bureaus = SRC.sources.filter((s) => !s.is_supplement);
  const profiles = [];
  for (const b of bureaus) {
    const cRows = cur.filter((r) => r.bureau_code === b.bureau_code);
    const pRows = prev.filter((r) => r.bureau_code === b.bureau_code);
    const m = metrics(cRows), pm = metrics(pRows);
    const comparable = pm.total >= 10 && pm.tagged_coverage >= 0.6 && m.tagged_coverage >= 0.6;
    const changes = comparable ? TAX.primary_categories.map((cat) => {
      const now = pct(cRows.filter((r) => r.is_business_valid === true && r.category), cat.name);
      const before = pct(pRows.filter((r) => r.is_business_valid === true && r.category), cat.name);
      const delta = Number((now - before).toFixed(3));
      return { name: cat.name, current_share: now, previous_share: before, delta,
        trend: before === 0 && now > 0 ? "新增" : now === 0 ? "退出" : delta > 0.03 ? "升温" : delta < -0.03 ? "降温" : "持平" };
    }) : [];
    const h = health.find((x) => x.bureau_code === b.bureau_code) || {};
    profiles.push({
      bureau_code: b.bureau_code, bureau_name: b.bureau_name, region_group: b.region_group,
      window: { from: FROM, to: bjToday, days: DAYS }, previous_window: { from: PREV_FROM, to: PREV_TO },
      current: m, previous: pm,
      comparison: { available: comparable, reason: comparable ? null : "上期窗口未标注或样本不足，不可比", changes },
      coverage_state: h.errors_7d > 0 ? "recent_failure" : (h.status === "pending" || m.total === 0) ? "not_covered" : "covered",
      recent_valid_articles: h.valid_90d || 0,
    });
  }

  const allValid = cur.filter((r) => r.is_business_valid === true);
  const overview = {
    generated_at: new Date().toISOString(), window: { from: FROM, to: bjToday, days: DAYS },
    bureau_count: bureaus.length, supplement_sources: SRC.sources.length - bureaus.length,
    covered_bureaus: profiles.filter((p) => p.coverage_state === "covered").length,
    failed_bureaus: profiles.filter((p) => p.coverage_state === "recent_failure").map((p) => p.bureau_code),
    valid_articles: allValid.length,
    last_7d_new: cur.filter((r) => r.is_business_valid === true && r.date >= dateMinus(bjToday, 6)).length,
    active_topics: [...new Set(allValid.flatMap((r) => r.topics || []))].length,
    category_totals: TAX.primary_categories.map((c) => ({ name: c.name, count: allValid.filter((r) => r.category === c.name).length })).sort((a, b) => b.count - a.count),
    // 热点：按涉及监管局数去重，最近 30 天 vs 前 30 天（同长度窗口）
    hotspots: (() => {
      const a = cur.filter((r) => r.date >= dateMinus(bjToday, 29));
      const b = cur.filter((r) => r.date >= dateMinus(bjToday, 59) && r.date < dateMinus(bjToday, 29));
      const names = [...new Set([...a, ...b].flatMap((r) => r.topics || []))];
      return names.map((name) => {
        const bu = (rows) => new Set(rows.filter((r) => (r.topics || []).includes(name) && r.is_business_valid).map((r) => r.bureau_code)).size;
        const n = bu(a), p = bu(b);
        return { name, bureaus: n, previous_bureaus: p, delta: n - p, wow: p ? Number(((n - p) / p).toFixed(3)) : null };
      }).sort((x, y) => y.bureaus - x.bureaus);
    })(),
    note: "公开文章数量仅反映各监管局公开宣传与业务关注度，不代表实际监管工作量或履职质量。",
  };

  fs.writeFileSync(path.join(DIR, "profiles.json"), JSON.stringify({ overview, profiles }, null, 2));
  const md = [`# 财政监管业务画像 · ${FROM} ~ ${bjToday}`, "",
    `- 监管局 ${bureaus.length} 家（已覆盖 ${overview.covered_bureaus}，近 7 天失败 ${overview.failed_bureaus.length}），主站补充源 ${overview.supplement_sources} 个`,
    `- 有效业务文章 ${overview.valid_articles} 篇，近 7 天新增 ${overview.last_7d_new} 篇，活跃专题 ${overview.active_topics} 个`,
    `- 主类分布：${overview.category_totals.filter((c) => c.count).map((c) => `${c.name} ${c.count}`).join(" / ") || "暂无已标注数据"}`,
    `- 热点 Top5：${overview.hotspots.slice(0, 5).map((h) => `${h.name} ${h.bureaus} 局`).join(" / ") || "暂无"}`,
    "", "> 对比窗口标注不足时一律标「不可比」，不输出「新增/升温」。",
    "", ...profiles.filter((p) => p.current.total).map((p) => `## ${p.bureau_name}\n窗口 ${p.current.total} 篇，有效业务 ${p.current.valid} 篇（占比 ${(p.current.business_ratio * 100).toFixed(1)}%），重点：${p.current.categories.slice(0, 3).map((c) => c.name).join("、") || "待标注"}；对比 ${p.comparison.available ? "可比" : "不可比"}。`),
  ].join("\n");
  fs.writeFileSync(path.join(DIR, "profiles.md"), md);

  if (ARGS.push) {
    const sql = ["BEGIN;"];
    for (const p of profiles) sql.push(`INSERT INTO fiscal_profiles (bureau_code,window_start,window_end,profile_json,generated_at)
      VALUES (${q(p.bureau_code)},${q(FROM)},${q(bjToday)},${jb(p)},now())
      ON CONFLICT (bureau_code,window_start,window_end) DO UPDATE SET profile_json=EXCLUDED.profile_json, generated_at=now();`);
    sql.push(`INSERT INTO fiscal_settings (key,value_json,updated_at) VALUES ('overview_cache',${jb(overview)},now())
      ON CONFLICT (key) DO UPDATE SET value_json=EXCLUDED.value_json, updated_at=now();`, "COMMIT;");
    psql(sql.join("\n"), "compose");
    console.log(`画像已写库：${profiles.length} 局，overview_cache 已更新`);
  } else console.log("（未加 --push，仅生成本地文件；加 --push 才写库）");
  console.log(`窗口 ${FROM} ~ ${bjToday} | 有效 ${overview.valid_articles} 篇 | 覆盖 ${overview.covered_bureaus}/${bureaus.length} 局 | 失败 ${overview.failed_bureaus.length}`);
  console.log(`产出: ${path.join(DIR, "profiles.json")} / profiles.md`);
}
main();
