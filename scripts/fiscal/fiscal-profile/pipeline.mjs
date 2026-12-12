#!/usr/bin/env node
/**
 * 财政监管业务画像 · 入库 / 标注 / 校验流水线
 *
 * 本机无 PostgreSQL，数据库在 NAS 容器内；所有 SQL 通过系统 OpenSSH + docker exec -i psql 执行。
 * 连接参数全部来自环境变量（不硬编码任何凭证）：
 *   MYHOT_NAS_SSH        默认 C:/Windows/System32/OpenSSH/ssh.exe
 *   MYHOT_NAS_SSH_CONFIG 默认 C:/Users/<user>/.ssh/config.txt
 *   MYHOT_NAS_HOST       默认 fnnas
 *   MYHOT_NAS_DB_CONTAINER 默认 fiscalhot-staging-db-1
 *   MYHOT_NAS_DB         默认 fiscalhot_staging
 *
 * 子命令：
 *   import   采集产物 → fiscal_* 表（含规则前置过滤）
 *   dump     导出待 WorkBuddy 标注分片（25 篇/片）
 *   apply    校验标注 JSON 并写回（evidence 逐字校验、manual_override 保护）
 *   status   打印库内真实统计（覆盖/分类/案例/错误）
 */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const DIR = path.join(ROOT, ".data/fiscal-qa/fiscal-profile");
const SOURCES = JSON.parse(fs.readFileSync(path.join(ROOT, "industry/fiscal/sources.json"), "utf8"));
const TAX = JSON.parse(fs.readFileSync(path.join(ROOT, "industry/fiscal/taxonomy.json"), "utf8"));
const CMD = process.argv[2] || "status";
const ARGS = Object.fromEntries(process.argv.slice(3).map((a) => { const m = /^--([^=]+)(?:=(.*))?$/.exec(a); return m ? [m[1], m[2] ?? "true"] : [a, "true"]; }));

const SSH = process.env.MYHOT_NAS_SSH || "C:/Windows/System32/OpenSSH/ssh.exe";
const SSH_CONFIG = process.env.MYHOT_NAS_SSH_CONFIG || path.join(os.homedir(), ".ssh/config.txt");
const HOST = process.env.MYHOT_NAS_HOST || "fnnas";
const DBC = process.env.MYHOT_NAS_DB_CONTAINER || "fiscalhot-staging-db-1";
const DBN = process.env.MYHOT_NAS_DB || "fiscalhot_staging";
const REMOTE_PSQL = `docker exec -i ${DBC} sh -lc 'psql -U "$POSTGRES_USER" -d ${DBN} -At -v ON_ERROR_STOP=1 -f -'`;
/**
 * 两种 SQL 通道：
 *  - 默认（本机开发）：SSH 到 NAS，再 docker exec 进 db 容器跑 psql。
 *  - MYHOT_PSQL_URL=<postgres url>：直接在本进程所在主机跑 psql。容器内（NAS 每日采集链）
 *    用这个模式——镜像里带 /usr/bin/psql，能直连 db 服务，不必再套一层 SSH。
 * 两条通道都用 `-At -v ON_ERROR_STOP=1 -f -`，输出格式一致，下游解析不变。
 */
const PSQL_URL = process.env.MYHOT_PSQL_URL || "";
const PSQL_ARGS = PSQL_URL
  ? [PSQL_URL, "-At", "-v", "ON_ERROR_STOP=1", "-f", "-"]
  : null;

const q = (v) => v === null || v === undefined ? "NULL" : `'${String(v).replace(/\u0000/g, "").replace(/'/g, "''")}'`;
const jb = (v) => `${q(JSON.stringify(v ?? {}))}::jsonb`;
const compact = (s) => String(s || "").replace(/\s+/g, "");
const readJsonl = (f) => fs.existsSync(f) ? fs.readFileSync(f, "utf8").split("\n").filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean) : [];

function psql(sqlText, label) {
  const viaUrl = Boolean(PSQL_ARGS);
  const r = spawnSync(viaUrl ? "psql" : SSH,
    viaUrl ? PSQL_ARGS : ["-F", SSH_CONFIG, "-o", "BatchMode=yes", HOST, REMOTE_PSQL], {
      input: sqlText, encoding: "utf8", maxBuffer: 128 * 1024 * 1024, timeout: 300000,
    });
  if (r.error) throw new Error(`${viaUrl ? "psql" : "SSH"} 失败: ${r.error.message}`);
  if (r.status !== 0) throw new Error(`psql 失败(${label || "query"}): ${(r.stderr || r.stdout || "").slice(-1200)}`);
  return r.stdout;
}

/* ---------------- 规则前置过滤（任务书 §4.2 第一级） ---------------- */
function prefilter(r) {
  const body = r.content_text || "";
  const strong = TAX.non_business_exclusion.strong_keywords;
  const hits = strong.filter((k) => body.includes(k));
  const rescue = /(审核|核查|检查|通报|整改|批复|清算|退税|专项|资金监管|绩效评价)/.test(body)
    && /(预算|债务|资金|会计|资产|税收|国库|企业|单位|项目|债券)/.test(body);
  const excluded = hits.length >= 3 && !rescue;

  let best = null, bestScore = 0;
  for (const c of TAX.primary_categories) {
    const n = c.keywords.filter((k) => r.title.includes(k) || body.includes(k)).length;
    if (n > bestScore) { bestScore = n; best = c; }
  }
  const topicHints = [...TAX.preset_topics, ...TAX.extra_topics]
    .filter((t) => t.any.some((k) => r.title.includes(k) || body.includes(k))).map((t) => t.name);
  return {
    excluded,
    hints: {
      candidate_category: best && bestScore >= 2 ? best.name : null,
      category_score: bestScore,
      topic_hints: topicHints,
      excluded_keywords: hits.slice(0, 8),
      rescue_applied: Boolean(rescue),
      rule_version: TAX.version,
    },
  };
}

/* ---------------- import ---------------- */
function cmdImport() {
  const rows = readJsonl(path.join(DIR, "corpus.jsonl"));
  const srcs = readJsonl(path.join(DIR, "article_sources.jsonl"));
  const errs = readJsonl(path.join(DIR, "errors.jsonl"));
  const run = fs.existsSync(path.join(DIR, "run.json")) ? JSON.parse(fs.readFileSync(path.join(DIR, "run.json"), "utf8")) : null;
  if (!rows.length) throw new Error("corpus.jsonl 为空，请先跑 collect.mjs");

  const sql = [];
  sql.push("BEGIN;");
  for (const s of SOURCES.sources) {
    sql.push(`INSERT INTO fiscal_sources (bureau_code,bureau_name,region_group,base_url,list_urls_json,parser_type,date_selector,content_selector,enabled,is_supplement,declared_pages,notes,status)
      VALUES (${q(s.bureau_code)},${q(s.bureau_name)},${q(s.region_group)},${q(s.base_url)},${jb(s.list_urls)},${q(s.parser_type)},${q(s.date_selector)},${q(s.content_selector)},${s.enabled},${s.is_supplement},${s.declared_pages ?? "NULL"},${q(s.notes)},'ok')
      ON CONFLICT (bureau_code) DO UPDATE SET bureau_name=EXCLUDED.bureau_name, list_urls_json=EXCLUDED.list_urls_json, content_selector=EXCLUDED.content_selector, enabled=EXCLUDED.enabled, notes=EXCLUDED.notes;`);
  }

  let excluded = 0, pending = 0;
  const masterById = new Map(rows.map((r) => [r.id, r.id]));
  for (const r of rows) {
    const p = prefilter(r);
    if (p.excluded) excluded++; else pending++;
    sql.push(`INSERT INTO fiscal_articles
      (id,canonical_url,source_article_id,bureau_code,title,title_norm,publish_date,published_at,crawled_at,column_name,content_text,content_hash,body_len,is_business_valid,classification_status,rule_hints_json,created_at)
      VALUES (${q(r.id)},${q(r.canonical_url)},${q(r.source_article_id)},${q(r.bureau_code)},${q(r.title)},${q(r.title_norm)},${q(r.publish_date)},${r.publish_date ? q(r.publish_date + "T00:00:00+08") : "NULL"},${q(r.crawled_at)},${q(r.column_name)},${q(r.content_text)},${q(r.content_hash)},${r.body_len},${p.excluded ? "false" : "NULL"},${p.excluded ? "'excluded'" : "'pending'"},${jb(p.hints)},now())
      ON CONFLICT (canonical_url) DO NOTHING;`);
    sql.push(`INSERT INTO fiscal_article_sources (article_id,source_id,raw_url,column_name,published_at,crawled_at)
      VALUES (${q(r.id)},${q(r.source_id)},${q(r.raw_url)},${q(r.column_name)},${r.publish_date ? q(r.publish_date + "T00:00:00+08") : "NULL"},${q(r.crawled_at)})
      ON CONFLICT (raw_url) DO NOTHING;`);
    if (!p.excluded) {
      sql.push(`INSERT INTO fiscal_classification_jobs (article_id,status,model_name,updated_at)
        VALUES (${q(r.id)},'pending',${q(TAX.model.provider)},now()) ON CONFLICT (article_id) DO NOTHING;`);
    }
  }
  for (const s of srcs) {
    const mid = masterById.get(s.master_id) || s.master_id;
    sql.push(`INSERT INTO fiscal_article_sources (article_id,source_id,raw_url,column_name,published_at,crawled_at)
      VALUES (${q(mid)},${q(s.source_id)},${q(s.raw_url)},${q(s.column_name)},${s.publish_date ? q(s.publish_date + "T00:00:00+08") : "NULL"},${q(s.crawled_at)})
      ON CONFLICT (raw_url) DO NOTHING;`);
  }

  if (run) {
    sql.push(`INSERT INTO fiscal_crawl_runs (trigger_type,started_at,finished_at,window_start,window_end,total_sites,success_sites,new_articles,status,detail_json)
      VALUES (${q(run.trigger_type)},${q(run.started_at)},${q(run.finished_at)},${q(shift(run.window_days))},${q(new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10))},${run.total_sites},${run.success_sites},${run.new_articles},${q(run.status)},${jb(run.sites)})
      RETURNING id;`);
    // errors are attached to the latest run via a CTE-free second statement
    sql.push(`CREATE TEMP TABLE _last_run AS SELECT max(id) AS id FROM fiscal_crawl_runs;`);
    for (const e of errs) {
      sql.push(`INSERT INTO fiscal_crawl_errors (run_id,source_id,url,error_type,http_status,message,created_at)
        SELECT id,${q(e.source_id)},${q(e.url)},${q(e.error_type)},${e.http_status ?? "NULL"},${q(e.message)},${q(e.created_at || new Date().toISOString())} FROM _last_run
        WHERE NOT EXISTS (SELECT 1 FROM fiscal_crawl_errors x WHERE x.url = ${q(e.url)} AND x.error_type = ${q(e.error_type)} AND x.created_at::date = ${q((e.created_at || new Date().toISOString()).slice(0, 10))}::date);`);
    }
  }

  // 覆盖证据（逐机构逐栏目）：覆盖是否完整由这张表举证，不再用「最早文章日期」推断。
  const cov = fs.existsSync(path.join(DIR, "coverage.json")) ? JSON.parse(fs.readFileSync(path.join(DIR, "coverage.json"), "utf8")) : null;
  if (cov && Array.isArray(cov.columns)) {
    const wEnd = cov.window_end || new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10);
    // 本次补采的进程启动早于采集器补丁（15:02），evidence 里没有 end_reason/is_primary。
    // 不从无到有编造：只按已记录的事实（reached_boundary / empty_page / items / errors）反推结束原因，
    // 规则固定如下，逐条可复核。
    const derive = (c) => {
      if (c.end_reason) return { end_reason: c.end_reason, status: c.status };
      const exhausted = Boolean(c.empty_page) && (c.items || 0) > 0;
      if (c.reached_boundary) return { end_reason: "window_start_reached", status: "complete" };
      if (exhausted) return { end_reason: "list_exhausted", status: "complete" };
      if ((c.errors || 0) > 0) return { end_reason: "list_error", status: "partial" };
      if (!c.items) return { end_reason: "column_unparsed", status: "uncovered" };
      return { end_reason: "page_cap", status: "partial" };
    };
    // 同名栏目（补充源两个「财政新闻/调查研究」）按列表地址区分，避免唯一键冲突与统计串号。
    const nameCount = {};
    for (const c of cov.columns) nameCount[`${c.bureau_code}|${c.column}`] = (nameCount[`${c.bureau_code}|${c.column}`] || 0) + 1;
    const used = {};
    // 主栏目：每个机构业务量最大的那一个（优先「工作动态」）。原来写死 column==='工作动态'，
    // 浙江的栏目叫「监管工作」就被漏掉，导致 34/35 的假缺口。
    const primaryId = {};
    for (const c of cov.columns) {
      const k = c.bureau_code;
      const score = (c.column === "工作动态" ? 1e9 : 0) + (c.items || 0) * 1000 + (c.pages || 0);
      if (!primaryId[k] || score > primaryId[k].score) primaryId[k] = { score, column: c.column, url: c.list_url };
    }
    for (const c of cov.columns) {
      const d = derive(c);
      let colName = c.column;
      if (nameCount[`${c.bureau_code}|${c.column}`] > 1) {
        const k = `${c.bureau_code}|${c.column}`;
        used[k] = (used[k] || 0) + 1;
        const seg = (c.list_url || "").replace(/^https?:\/\/[^/]+/, "").split("/").filter(Boolean)[1] || `#${used[k]}`;
        colName = `${c.column}(${seg})`;
      }
      sql.push(`INSERT INTO fiscal_crawl_coverage
        (bureau_code,column_name,window_start,window_end,run_at,trigger_type,is_primary,pages,items,articles,oldest_date,reached_boundary,empty_page,end_reason,status,errors,last_error_json)
        VALUES (${q(c.bureau_code)},${q(colName)},${q(c.window_start || cov.window_start)},${q(wEnd)},${q(cov.finished_at || new Date().toISOString())},${q(cov.trigger_type || "manual")},${primaryId[c.bureau_code]?.column === c.column && primaryId[c.bureau_code]?.url === c.list_url},${c.pages || 0},${c.items || 0},${c.articles || 0},${c.oldest_date ? q(c.oldest_date) : "NULL"},${Boolean(c.reached_boundary)},${Boolean(c.empty_page)},${q(d.end_reason)},${q(d.status)},${c.errors || 0},${jb(c.last_error ? { message: String(c.last_error).slice(0, 300) } : {})})
        ON CONFLICT (bureau_code,column_name,window_start,window_end,run_at) DO NOTHING;`);
    }
  }
  sql.push("COMMIT;");
  const text = sql.join("\n");
  const out = path.join(DIR, "import.sql");
  fs.writeFileSync(out, text);
  console.log(`SQL 生成: ${out} (${(text.length / 1024 / 1024).toFixed(2)} MB, ${rows.length} 篇, 规则排除 ${excluded}, 待标注 ${pending}, 合并来源 ${srcs.length}, 错误 ${errs.length})`);
  if (ARGS.push) {
    const res = psql(text, "import");
    console.log("入库完成:", res.trim().split("\n").slice(-3).join(" | "));
  } else {
    console.log("（未加 --push，仅生成 SQL；加 --push 才写库）");
  }
}
const shift = (days) => new Date(Date.now() + 8 * 3600000 - (days || 90) * 86400000).toISOString().slice(0, 10);

/* ---------------- dump: 待标注分片 ---------------- */
function cmdDump() {
  const size = Number(ARGS.size || TAX.model.shard_size);
  const limit = Number(ARGS.limit || 1000);
  const query = `SELECT coalesce(json_agg(x), '[]'::json) FROM (
    SELECT a.id AS article_key, a.title, a.bureau_code, a.publish_date::text,
      left(a.content_text, 1800) AS head, right(a.content_text, 1200) AS tail, a.rule_hints_json
    FROM fiscal_classification_jobs j JOIN fiscal_articles a ON a.id = j.article_id
    WHERE j.status IN ('pending','failed') AND a.classification_status = 'pending' AND a.manual_override = false
    ORDER BY a.publish_date DESC NULLS LAST LIMIT ${limit}) x;`;
  const rows = JSON.parse(psql(query, "dump").trim() || "[]");
  const sliceDir = path.join(DIR, "slices");
  fs.mkdirSync(sliceDir, { recursive: true });
  for (const f of fs.readdirSync(sliceDir)) if (f.endsWith(".json")) fs.unlinkSync(path.join(sliceDir, f));
  // 新一批分片出来后，上一轮的判读/标注中间产物不再参与校验（数据已入库，文件只是中间态）。
  for (const sub of ["tagged", "judgements"]) {
    const d = path.join(DIR, sub);
    if (!fs.existsSync(d)) continue;
    for (const f of fs.readdirSync(d)) if (/^shard-\d+\.json$/.test(f)) fs.unlinkSync(path.join(d, f));
  }
  const n = Math.ceil(rows.length / size);
  for (let i = 0; i < n; i++) {
    const name = `shard-${String(i + 1).padStart(3, "0")}.json`;
    const items = rows.slice(i * size, (i + 1) * size).map((r) => ({
      ...r,
      body_for_prompt: `${r.title}\n${r.head}\n…\n${r.tail}`.slice(0, TAX.model.max_body_chars_for_prompt),
    }));
    fs.writeFileSync(path.join(sliceDir, name), JSON.stringify({
      shard: name, taxonomy_version: TAX.version, prompt_version: TAX.model.prompt_version,
      contract: TAX.output_contract, categories: TAX.primary_categories.map((c) => ({ name: c.name, secondary_tags: c.secondary_tags })),
      topics: [...TAX.preset_topics, ...TAX.extra_topics].map((t) => t.name), work_stages: TAX.work_stages,
      count: items.length, items,
    }, null, 1));
  }
  console.log(`导出 ${rows.length} 篇 → ${n} 片（每片 ${size}），目录 ${sliceDir}`);
  console.log("提示：head/tail 是原文逐字截取片段，evidence_quotes 从中挑带标点的完整句子即可；apply 会查库做去空白子串校验。");
}

/* ---------------- apply: 标注校验与写回 ---------------- */
function cmdApply() {
  const taggedDir = path.join(DIR, "tagged");
  const files = fs.existsSync(taggedDir) ? fs.readdirSync(taggedDir).filter((f) => f.endsWith(".json")).sort() : [];
  if (!files.length) throw new Error(`没有标注文件，期望 ${taggedDir}/shard-*.json`);
  const catNames = new Set(TAX.primary_categories.map((c) => c.name));
  const tagNames = new Set(TAX.primary_categories.flatMap((c) => c.secondary_tags));
  const topicNames = new Set([...TAX.preset_topics, ...TAX.extra_topics].map((t) => t.name));
  const stageNames = new Set(TAX.work_stages);
  const all = [], rejected = [];
  for (const f of files) {
    let arr;
    try { arr = JSON.parse(fs.readFileSync(path.join(taggedDir, f), "utf8")); } catch (e) { rejected.push({ file: f, reason: `JSON 解析失败 ${e.message}` }); continue; }
    if (!Array.isArray(arr)) { rejected.push({ file: f, reason: "顶层必须是数组" }); continue; }
    arr.forEach((t, i) => {
      const why = [];
      if (!t.article_key) why.push("缺 article_key");
      if (typeof t.is_business_valid !== "boolean") why.push("is_business_valid 非布尔");
      if (t.is_business_valid && !catNames.has(t.primary_category)) why.push("primary_category 非 8 大枚举");
      if (!t.is_business_valid && t.primary_category !== null) why.push("排除时 primary_category 必须为 null");
      if (t.is_business_valid && (!Array.isArray(t.secondary_tags) || t.secondary_tags.length < 1 || t.secondary_tags.length > 4 || t.secondary_tags.some((x) => !tagNames.has(x)))) why.push("secondary_tags 须 1–4 个合法值");
      if (!Array.isArray(t.topic_tags) || t.topic_tags.some((x) => !topicNames.has(x))) why.push("topic_tags 非法");
      if (typeof t.summary !== "string" || t.summary.length < 80 || t.summary.length > 150) why.push("summary 须 80–150 字");
      if (!stageNames.has(t.work_stage)) why.push("work_stage 非枚举");
      if (!Array.isArray(t.evidence_quotes) || t.evidence_quotes.length < 1 || t.evidence_quotes.length > 3) why.push("evidence_quotes 须 1–3 句");
      if (typeof t.confidence !== "number" || t.confidence < 0 || t.confidence > 1) why.push("confidence 非法");
      if (why.length) rejected.push({ file: f, index: i, article_key: t.article_key, reason: why.join("; ") });
      else all.push({ ...t, shard: f });
    });
  }

  if (!all.length) { fs.writeFileSync(path.join(DIR, "validation.json"), JSON.stringify({ accepted: 0, rejected }, null, 2)); throw new Error("0 条通过，详见 validation.json"); }

  // Pull full bodies to verify evidence quotes verbatim (no whitespace).
  const keys = all.map((t) => q(t.article_key)).join(",");
  const bodies = new Map(JSON.parse(psql(
    `SELECT coalesce(json_agg(x), '[]'::json) FROM (SELECT id, content_text, manual_override FROM fiscal_articles WHERE id IN (${keys})) x;`, "bodies"
  ).trim() || "[]").map((r) => [r.id, r]));
  const ok = [];
  for (const t of all) {
    const b = bodies.get(t.article_key);
    if (!b) { rejected.push({ article_key: t.article_key, reason: "库中不存在该文章" }); continue; }
    if (b.manual_override) { rejected.push({ article_key: t.article_key, reason: "manual_override=true，跳过以保护人工修正" }); continue; }
    const cb = compact(b.content_text);
    if (t.evidence_quotes.some((s) => !cb.includes(compact(s)))) { rejected.push({ article_key: t.article_key, reason: "evidence_quotes 非逐字原文" }); continue; }
    ok.push(t);
  }

  const sql = ["BEGIN;"];
  for (const t of ok) {
    const valid = t.is_business_valid;
    sql.push(`UPDATE fiscal_articles SET
      is_business_valid=${valid}, primary_category_id=${valid ? `(SELECT id FROM fiscal_categories WHERE name=${q(t.primary_category)})` : "NULL"},
      ai_summary=${q(t.summary)}, work_stage=${q(t.work_stage)}, confidence=${t.confidence},
      classification_status='done', model_version=${q(TAX.model.model_version)}, prompt_version=${q(TAX.version)},
      evidence_quotes_json=${jb(t.evidence_quotes)}, is_case_candidate=${Boolean(t.is_case_candidate)}
      WHERE id=${q(t.article_key)} AND manual_override=false;`);
    if (valid) {
      for (const tag of [...t.secondary_tags.map((x) => ["secondary", x]), ...t.topic_tags.map((x) => ["topic", x])]) {
        sql.push(`INSERT INTO fiscal_article_tags (article_id,tag_id,source)
          SELECT ${q(t.article_key)}, id, 'ai' FROM fiscal_tags WHERE tag_type=${q(tag[0])} AND name=${q(tag[1])}
          ON CONFLICT DO NOTHING;`);
      }
    }
    if (t.is_case_candidate) {
      sql.push(`INSERT INTO fiscal_cases (article_id,core_practices,innovation_points_json,reference_value,evidence_quotes_json,confidence)
        VALUES (${q(t.article_key)},${q(t.summary)},${jb(t.innovation_points || [])},${q(t.reference_value || null)},${jb(t.evidence_quotes)},${t.confidence})
        ON CONFLICT (article_id) DO NOTHING;`);
    }
    sql.push(`UPDATE fiscal_classification_jobs SET status='done', model_name=${q(TAX.model.model_version)}, shard_id=${q(t.shard)}, updated_at=now() WHERE article_id=${q(t.article_key)} AND status <> 'done';`);
  }
  sql.push("COMMIT;");
  const report = { accepted: ok.length, rejected: rejected.length, rejected_detail: rejected, taxonomy_version: TAX.version, checked_at: new Date().toISOString() };
  fs.writeFileSync(path.join(DIR, "validation.json"), JSON.stringify(report, null, 2));
  console.log(`校验：通过 ${ok.length}，拒绝 ${rejected.length}（evidence 逐字命中率 ${all.length ? ((ok.length / all.length) * 100).toFixed(1) : 0}%）`);
  if (ARGS.push && ok.length) { psql(sql.join("\n"), "apply"); console.log("标注已写库"); }
  else console.log("（未加 --push，仅校验；加 --push 才写库）");
}

/* ---------------- status ---------------- */
function cmdStatus() {
  const out = psql(`SELECT json_build_object(
    'sources',(SELECT count(*) FROM fiscal_sources),
    'bureaus',(SELECT count(*) FROM fiscal_sources WHERE is_supplement=false),
    'articles',(SELECT count(*) FROM fiscal_articles),
    'valid',(SELECT count(*) FROM fiscal_articles WHERE is_business_valid=true),
    'excluded',(SELECT count(*) FROM fiscal_articles WHERE is_business_valid=false),
    'pending',(SELECT count(*) FROM fiscal_classification_jobs WHERE status='pending'),
    'failed',(SELECT count(*) FROM fiscal_classification_jobs WHERE status='failed'),
    'cases',(SELECT count(*) FROM fiscal_cases),
    'errors',(SELECT count(*) FROM fiscal_crawl_errors),
    'date_min',(SELECT min(publish_date)::text FROM fiscal_articles),
    'date_max',(SELECT max(publish_date)::text FROM fiscal_articles));`, "status");
  console.log(out.trim());
}

const CMDS = { import: cmdImport, dump: cmdDump, apply: cmdApply, status: cmdStatus };
if (!CMDS[CMD]) { console.error(`未知子命令 ${CMD}，可用: ${Object.keys(CMDS).join(" / ")}`); process.exit(2); }
try { CMDS[CMD](); } catch (e) { console.error("ERROR:", e.message); process.exit(1); }
