#!/usr/bin/env node
/**
 * 财政监管业务画像 · 官网采集器（任务书 §3）
 *
 * 真实采集，不使用任何模拟数据。输出 JSONL 到 .data/fiscal-qa/fiscal-profile/，
 * 由 import.mjs 写入 PostgreSQL fiscal_* 表。
 *
 *   node scripts/fiscal/fiscal-profile/collect.mjs --bureau=beijing --max-pages=2
 *   node scripts/fiscal/fiscal-profile/collect.mjs --all --days=90
 *   node scripts/fiscal/fiscal-profile/collect.mjs --all --lookback=7   # 每日增量
 *
 * 规格：全局并发 ≤3、单域名 1.5–3s 随机抖动、超时 18s、5xx/网络指数退避最多 3 次、
 * 403/404/解析异常立即记 crawl_errors、UTF-8/GBK 自动识别、日期三源并存、三级去重、
 * 断点续跑（已抓 URL 跳过）、按日期边界停止翻页。
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const CFG = JSON.parse(fs.readFileSync(path.join(ROOT, "industry/fiscal/sources.json"), "utf8"));
const DEFAULTS = CFG.defaults;
const OUT_DIR = path.join(ROOT, ".data/fiscal-qa/fiscal-profile");
const UA = "MYHOT-FiscalProfileBot/1.0 (+internal research; contact: site admin)";
const STOP_MARKERS = ["责任编辑", "扫一扫", "相关链接", "打印本页", "关闭窗口", "分享到", "网站地图"];

const argv = Object.fromEntries(process.argv.slice(2).map((a) => {
  const m = /^--([^=]+)(?:=(.*))?$/.exec(a);
  return m ? [m[1], m[2] ?? "true"] : [a, "true"];
}));
const DAYS = Number(argv.days || DEFAULTS.window_days);
const LOOKBACK = argv.lookback ? Number(argv.lookback) : null;
const MAX_PAGES = argv["max-pages"] ? Number(argv["max-pages"]) : Infinity;
const CONCURRENCY = Math.min(Number(argv.concurrency || DEFAULTS.max_concurrency), 3);
const DELAY_MIN = Number(argv.delay || DEFAULTS.request_delay_min_ms);
const DELAY_MAX = DEFAULTS.request_delay_max_ms;
const ALL = Boolean(argv.all);
const ONLY = argv.bureau ? String(argv.bureau).split(",") : null;

fs.mkdirSync(OUT_DIR, { recursive: true });
const CORPUS = path.join(OUT_DIR, "corpus.jsonl");
const ERRORS = path.join(OUT_DIR, "errors.jsonl");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const jitter = () => DELAY_MIN + Math.random() * (DELAY_MAX - DELAY_MIN);
const compact = (s) => String(s || "").replace(/\s+/g, "");
const q = (s) => String(s ?? "").replace(/'/g, "''");
const sha1 = (s) => crypto.createHash("sha1").update(s).digest("hex");
const sha256 = (s) => crypto.createHash("sha256").update(s).digest("hex");
const normUrl = (u) => { try { const x = new URL(u); x.hash = ""; for (const k of [...x.searchParams.keys()]) if (/^(utm_|from|spm|share)/i.test(k)) x.searchParams.delete(k); return x.toString(); } catch { return u; } };
const normTitle = (s) => compact(s).replace(/[，。！？、：；""''《》（）()\[\]【】\s\-—_·.,!?:;"'\/]/g, "").toLowerCase();
const dateOf = (s) => { const m = /20\d{2}-\d{2}-\d{2}/.exec(String(s || "")); return m ? m[0] : null; };
/** 标题里的 HTML 实体必须在这里解码，否则 &nbsp; 会原样入库并显示到页面（第二轮整改 07）。 */
const ENTITY_MAP = { nbsp: " ", amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", ldquo: "“", rdquo: "”", lsquo: "‘", rsquo: "’", mdash: "—", ndash: "–", hellip: "…", middot: "·" };
const decodeEntities = (s) => String(s || "")
  .replace(/&([a-z]+);/gi, (m, k) => ENTITY_MAP[k.toLowerCase()] ?? " ")
  .replace(/&#(\d+);/g, (_, d) => { const c = Number(d); return c > 31 && c < 65536 ? String.fromCodePoint(c) : " "; })
  .replace(/&(#x[0-9a-f]+);/gi, " ")
  .replace(/\s+/g, " ").trim();
const tokenDate = (u) => { const m = /t(20\d{6})_/.exec(u); return m ? `${m[1].slice(0, 4)}-${m[1].slice(4, 6)}-${m[1].slice(6, 8)}` : null; };
const beijingToday = () => new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10);
const shiftDate = (d, days) => new Date(Date.parse(d + "T00:00:00Z") - days * 86400000).toISOString().slice(0, 10);

function decodeBody(buf) {
  let s = buf.toString("utf8");
  if ((s.match(/\uFFFD/g) || []).length > 30) {
    try { s = new TextDecoder("gbk").decode(buf); } catch { /* keep utf8 */ }
  }
  return s;
}

function meta(html, name) {
  const m = new RegExp(`<meta[^>]+name=["']${name}["'][^>]+content=["']([^"']*)`, "i").exec(html);
  if (m) return m[1].trim();
  const m2 = new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]+name=["']${name}["']`, "i").exec(html);
  return m2 ? m2[1].trim() : null;
}

function cleanBody(html, selectors) {
  let seg = "";
  for (const sel of selectors) {
    const cls = sel.startsWith(".") ? sel.slice(1) : null;
    const id = sel.startsWith("#") ? sel.slice(1) : null;
    const re = cls
      ? new RegExp(`<div[^>]+class=["'][^"']*${cls.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[^"']*["'][^>]*>([\\s\\S]*)`, "i")
      : id
        ? new RegExp(`<div[^>]+id=["']${id}["'][^>]*>([\\s\\S]*)`, "i")
        : new RegExp(`<${sel}[^>]*>([\\s\\S]*)`, "i");
    const m = re.exec(html);
    if (m) { seg = m[1]; break; }
  }
  if (!seg) seg = html;
  seg = seg.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, " ")
           .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, " ")
           .replace(/<!--[\s\S]*?-->/g, " ")
           .replace(/<(?:p|div|br|tr|li|h[1-6])[^>]*>/gi, "\n");
  let txt = seg.replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/g, " ").replace(/&ldquo;|&rdquo;/g, '"')
    .replace(/&mdash;/g, "—").replace(/&[a-z]+;|&#\d+;/gi, " ")
    .replace(/[ \t\u3000]+/g, " ").replace(/\n\s*\n+/g, "\n").trim();
  for (const stop of STOP_MARKERS) {
    const i = txt.indexOf(stop);
    if (i > 200) txt = txt.slice(0, i);
  }
  return txt.trim();
}

/* ---------- SimHash for cross-site reprint detection (taskbook §3.3 tier 3) ---------- */
function simhash(text) {
  const t = compact(text).slice(0, 8000);
  const grams = new Map();
  for (let i = 0; i + 3 <= t.length; i++) {
    const g = t.slice(i, i + 3);
    const h = sha1(g).slice(0, 8);
    grams.set(g, parseInt(h, 16));
  }
  const bits = new Array(64).fill(0);
  for (const v of grams.values()) for (let b = 0; b < 64; b++) bits[b] += ((BigInt(v) >> BigInt(b)) & 1n) ? 1 : -1;
  let out = 0n;
  for (let b = 0; b < 64; b++) if (bits[b] > 0) out |= 1n << BigInt(b);
  return out.toString(16).padStart(16, "0");
}
function hamming(a, b) { return ((BigInt("0x" + a) ^ BigInt("0x" + b)).toString(2).match(/1/g) || []).length; }

/* ---------- HTTP ---------- */
async function get(url, retries = 3) {
  let last;
  for (let i = 0; i <= retries; i++) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 18000);
    try {
      const r = await fetch(url, { headers: { "User-Agent": UA, "Accept": "text/html,application/xhtml+xml" }, signal: ctl.signal, redirect: "follow" });
      if (!r.ok) {
        await r.body?.cancel();
        if (r.status === 403 || r.status === 404) return { error: `HTTP_${r.status}`, status: r.status, body: "" };
        throw new Error(`HTTP_${r.status}`);
      }
      const buf = Buffer.from(await r.arrayBuffer());
      return { status: r.status, html: decodeBody(buf), final: r.url };
    } catch (e) {
      last = e;
    } finally {
      clearTimeout(timer);
    }
    if (i < retries) await sleep(700 * 2 ** i);
  }
  return { error: last?.name === "AbortError" ? "TIMEOUT" : "NETWORK", message: String(last?.message || last).slice(0, 200), body: "" };
}

/* ---------- parse list page ---------- */
function parseList(html, pageUrl, itemFilter) {
  const out = [];
  const re = /<a\b([^>]*href=["'][^"']*t\d{8}_\d+\.htm["'][^>]*)>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = re.exec(html))) {
    const attrs = m[1], inner = m[2];
    const href = /href=["']([^"']+)["']/i.exec(attrs)?.[1];
    const titleAttr = /title=["']([^"']+)["']/i.exec(attrs)?.[1];
    const title = decodeEntities((titleAttr || inner.replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim());
    if (!href || !title) continue;
    if (itemFilter && !title.includes(itemFilter)) continue;
    const around = html.slice(Math.max(0, m.index - 260), m.index + 260);
    const listDate = dateOf(around) || dateOf(inner);
    out.push({ url: normUrl(new URL(href, pageUrl).toString()), title, list_date: listDate, url_token: tokenDate(href) });
  }
  return out;
}

/* ---------- one source ---------- */
function listUrlOf(listBase, p) {
  if (p === 0) return listBase;
  if (/index\.htm$/i.test(listBase)) return listBase.replace(/index\.htm$/i, `index_${p}.htm`);
  return `${listBase.replace(/\/$/, "")}/index_${p}.htm`;
}

/**
 * 按栏目采集一个机构。每个栏目单独记录覆盖证据（抓了几页、看到几条、最旧日期、
 * 是否翻到窗口起点、失败几次），供逐站对账与「已完整采集」的举证使用。
 * 不再用「最早文章日期」当覆盖证明。
 */
async function collectSource(src, state, run) {
  const rows = [], errs = [];
  const windowStart = LOOKBACK ? shiftDate(beijingToday(), LOOKBACK) : shiftDate(beijingToday(), DAYS);
  const columns = src.columns?.length
    ? src.columns
    : src.list_urls.map((u) => ({ name: src.column_name || "工作动态", list_url: u }));
  const evidence = [];
  const seen = new Set();
  let totalPages = 0;

  for (const col of columns) {
    const pageCap = Math.min(MAX_PAGES, Number(col.page_cap || src.page_cap || 120));
    const before = rows.length, errBefore = errs.length;
    let pages = 0, items = 0, reachedBoundary = false, empty = false, oldest = null, lastError = null;
    const isPrimary = evidence.length === 0;

    for (let p = 0; p < pageCap; p++) {
      const listUrl = listUrlOf(col.list_url, p);
      await sleep(jitter());
      const r = await get(listUrl);
      if (r.error) {
        lastError = { url: listUrl, error_type: r.error, http_status: r.status || null, message: r.message || `列表页 ${r.error}` };
        errs.push({ source_id: src.bureau_code, column: col.name, ...lastError });
        break;
      }
      const list = parseList(r.html, listUrl, src.item_filter);
      if (!list.length) { empty = true; break; }
      const fresh = list.filter((it) => !seen.has(it.url));
      fresh.forEach((it) => seen.add(it.url));
      if (!fresh.length) { empty = true; break; }
      items += fresh.length;

      for (const it of fresh) {
        const d = it.list_date || it.url_token;
        if (d && (!oldest || d < oldest)) oldest = d;
        if (d && d < windowStart) reachedBoundary = true;
        if (d && d < windowStart) continue;
        if (state.urls.has(it.url)) continue;

        await sleep(jitter());
        const det = await get(it.url);
        if (det.error) {
          errs.push({ source_id: src.bureau_code, column: col.name, url: it.url, error_type: det.error, http_status: det.status || null, message: det.message || `详情页 ${det.error}` });
          continue;
        }
        const body = cleanBody(det.html, [src.content_selector, ...(src.fallback_selectors || [])]);
        if (body.length < DEFAULTS.body_min_chars) {
          errs.push({ source_id: src.bureau_code, column: col.name, url: it.url, error_type: "SHORT_BODY", http_status: 200, message: `正文 ${body.length} 字，低于阈值` });
          continue;
        }
        const pub = dateOf(meta(det.html, "PubDate")) || it.list_date || it.url_token;
        rows.push({
          id: sha1(normUrl(it.url)).slice(0, 16),
          canonical_url: normUrl(it.url),
          source_article_id: /t\d{8}_(\d+)\.htm/.exec(it.url)?.[1] || null,
          bureau_code: src.is_supplement ? "mof-central-supplement" : src.bureau_code,
          bureau_name: src.bureau_name,
          region_group: src.region_group,
          title: it.title,
          title_norm: normTitle(it.title),
          publish_date: pub,
          list_date: it.list_date,
          pub_date: dateOf(meta(det.html, "PubDate")),
          url_token: it.url_token,
          crawled_at: new Date().toISOString(),
          column_name: col.name,
          content_text: body,
          content_hash: sha256(compact(body)),
          body_len: body.length,
          simhash: simhash(body),
          raw_url: it.url,
          source_id: src.bureau_code,
          is_supplement: Boolean(src.is_supplement),
        });
        state.urls.add(it.url);
      }
      pages++;
      process.stdout.write(`  [${src.bureau_code}/${col.name}] page ${p + 1}: ${fresh.length} 条，累计 ${rows.length} 篇，最旧 ${oldest || "-"}\n`);
      if (reachedBoundary || empty) break;
    }
    totalPages += pages;
    // 覆盖判定：翻到窗口起点，或列表已经到底（后面没有更早的文章了）= 该窗口内「已看全」。
    // 一条都没解析出来（栏目是聚合落地页/正则不匹配）算 uncovered，不能算完整。
    const exhausted = empty && items > 0;
    const endReason = reachedBoundary ? "window_start_reached" : exhausted ? "list_exhausted" : lastError ? "list_error" : "page_cap";
    const status = (reachedBoundary || exhausted) ? "complete" : items === 0 ? "uncovered" : lastError && pages === 0 ? "failed" : "partial";
    evidence.push({
      bureau_code: src.bureau_code,
      column: col.name,
      is_primary: isPrimary,
      list_url: col.list_url,
      pages,
      items,
      articles: rows.length - before,
      oldest_date: oldest,
      window_start: windowStart,
      reached_boundary: reachedBoundary,
      empty_page: empty,
      end_reason: endReason,
      errors: errs.length - errBefore,
      last_error: lastError,
      status,
    });
    if (!LOOKBACK && !ONLY && argv["single-column"]) break;
  }

  run.sites.push({
    bureau_code: src.bureau_code, pages: totalPages,
    articles: rows.length, errors: errs.length,
    reached_boundary: evidence.every((e) => e.reached_boundary),
    empty_page: evidence.every((e) => e.empty_page),
    window_start: windowStart,
  });
  run.coverage.push(...evidence);
  return { rows, errs, host: new URL(src.base_url).hostname };
}

/* ---------- three-tier dedupe ---------- */
function dedupe(rows, state) {
  const kept = [], sources = [];
  const byUrl = new Map(state.byUrl);
  const byTitle = new Map(state.byTitle);
  const sims = [...state.sims];
  for (const r of rows) {
    // tier 1: canonical URL / article id
    if (byUrl.has(r.canonical_url)) { sources.push({ ...r, master_id: byUrl.get(r.canonical_url), reason: "url" }); continue; }
    // tier 2: same bureau + normalized title within 7 days
    const tk = `${r.bureau_code}|${r.title_norm}`;
    const near = byTitle.get(tk);
    if (near && Math.abs(Date.parse(r.publish_date || "") - Date.parse(near.publish_date || "")) <= 7 * 86400000) {
      sources.push({ ...r, master_id: near.id, reason: "title_7d" }); continue;
    }
    // tier 3: cross-site reprint, simhash hamming <= 6 (~0.9 similarity)
    const dup = sims.find((s) => hamming(s.simhash, r.simhash) <= 6);
    if (dup) { sources.push({ ...r, master_id: dup.id, reason: "simhash" }); continue; }
    byUrl.set(r.canonical_url, r.id);
    byTitle.set(tk, r);
    sims.push({ id: r.id, simhash: r.simhash });
    kept.push(r);
  }
  return { kept, sources, state: { byUrl, byTitle, sims } };
}

/* ---------- main ---------- */
function loadState() {
  const urls = new Set(), byUrl = new Map(), byTitle = new Map(), sims = [];
  if (fs.existsSync(CORPUS)) {
    for (const line of fs.readFileSync(CORPUS, "utf8").split("\n")) {
      if (!line.trim()) continue;
      try {
        const r = JSON.parse(line);
        urls.add(r.canonical_url);
        byUrl.set(r.canonical_url, r.id);
        byTitle.set(`${r.bureau_code}|${r.title_norm}`, r);
        if (r.simhash) sims.push({ id: r.id, simhash: r.simhash });
      } catch { /* skip broken line */ }
    }
  }
  return { urls, byUrl, byTitle, sims };
}

async function main() {
  const targets = CFG.sources.filter((s) => s.enabled && (!ONLY || ONLY.includes(s.bureau_code)) && (ALL || ONLY || argv.bureau));
  if (!targets.length) { console.error("没有匹配的采集目标。用 --all 或 --bureau=beijing"); process.exit(2); }
  const state = loadState();
  const run = { trigger_type: LOOKBACK ? "cron" : (DAYS > 120 ? "backfill" : "manual"), started_at: new Date().toISOString(), window_days: DAYS, lookback_days: LOOKBACK, window_start: LOOKBACK ? shiftDate(beijingToday(), LOOKBACK) : shiftDate(beijingToday(), DAYS), sites: [], coverage: [], total_new: 0, total_errors: 0, status: "running", host_map: {} };
  const allRows = [], allErrs = [], allSources = [];

  // global concurrency <= 3, one worker per source (each source is its own domain)
  const queue = [...targets];
  const workers = Array.from({ length: Math.min(CONCURRENCY, queue.length) }, async () => {
    while (queue.length) {
      const src = queue.shift();
      if (!src) break;
      try {
        const { rows, errs } = await collectSource(src, state, run);
        allRows.push(...rows); allErrs.push(...errs);
      } catch (e) {
        allErrs.push({ source_id: src.bureau_code, url: src.base_url, error_type: "WORKER_EXCEPTION", http_status: null, message: String(e?.stack || e).slice(0, 300) });
      }
    }
  });
  await Promise.all(workers);

  const d = dedupe(allRows, state);
  allSources.push(...d.sources);
  fs.appendFileSync(CORPUS, d.kept.map((r) => JSON.stringify(r)).join("\n") + (d.kept.length ? "\n" : ""));
  fs.appendFileSync(path.join(OUT_DIR, "article_sources.jsonl"), allSources.map((r) => JSON.stringify(r)).join("\n") + (allSources.length ? "\n" : ""));
  fs.appendFileSync(ERRORS, allErrs.map((r) => JSON.stringify({ ...r, created_at: new Date().toISOString() })).join("\n") + (allErrs.length ? "\n" : ""));

  run.finished_at = new Date().toISOString();
  run.total_sites = targets.length;
  run.success_sites = run.sites.filter((s) => s.errors === 0).length;
  run.new_articles = d.kept.length;
  run.merged_sources = allSources.length;
  run.total_errors = allErrs.length;
  run.status = allErrs.length === 0 ? "ok" : run.new_articles > 0 ? "partial" : "failed";
  fs.writeFileSync(path.join(OUT_DIR, "run.json"), JSON.stringify(run, null, 2));
  // 覆盖证据单独落盘：逐机构逐栏目，供 pipeline import 写入 fiscal_crawl_coverage。
  fs.writeFileSync(path.join(OUT_DIR, "coverage.json"), JSON.stringify({
    window_start: run.window_start, window_end: beijingToday(), started_at: run.started_at, finished_at: run.finished_at,
    trigger_type: run.trigger_type, window_days: run.window_days,
    columns: run.coverage,
  }, null, 2));
  const completeCols = run.coverage.filter((c) => c.status === "complete").length;
  console.log(`\nDONE: sites=${run.total_sites} ok=${run.success_sites} new=${run.new_articles} merged=${allSources.length} errors=${allErrs.length} status=${run.status}`);
  console.log(`coverage: ${completeCols}/${run.coverage.length} 栏目翻到窗口起点（${run.window_start}）`);
  console.log(`corpus → ${CORPUS}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
