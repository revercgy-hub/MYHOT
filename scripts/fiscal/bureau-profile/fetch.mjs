#!/usr/bin/env node
/**
 * 财政部监管局工作动态画像 · L1 全量语料抓取（独立旁路）
 *
 * 不写生产数据库、不改 publications/精选链路。产物落在 .data/fiscal-qa/bureau-profile/<bureau>/：
 *   corpus.jsonl  逐篇语料（追加、幂等）
 *   failed.jsonl  抓取失败明细（不重试）
 *   cursor.json   断点（上次完成的列表页）
 *   summary.json  本次运行统计
 *
 * Usage:
 *   node scripts/fiscal/bureau-profile/fetch.mjs --bureau=beijing
 *   node scripts/fiscal/bureau-profile/fetch.mjs --bureau=beijing --max-pages=5 --delay=1050
 *   node scripts/fiscal/bureau-profile/fetch.mjs --bureau=beijing --reset
 *
 * 纪律：同域请求间隔 >= 1000ms；声明页数只作预算上限，遇空页/整页重复即停；
 *       日期三源并存不裁定；正文先剥离 style/script 再取文本。
 */
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../../..");
const REGISTRY_PATH = path.join(ROOT, "industry/bureaus/registry.json");

const rawArgs = process.argv.slice(2).filter((a) => a.startsWith("--"));
const args = Object.fromEntries(rawArgs.map((a) => {
  const i = a.indexOf("=");
  return i < 0 ? [a.slice(2), true] : [a.slice(2, i), a.slice(i + 1)];
}));

const bureauId = String(args.bureau || "beijing");
const registry = JSON.parse(fs.readFileSync(REGISTRY_PATH, "utf8"));
const bureau = registry.bureaus.find((b) => b.bureau_id === bureauId);
if (!bureau) throw new Error(`unknown bureau: ${bureauId}`);

const defaults = registry.defaults || {};
const DELAY = Number(args.delay || defaults.request_delay_ms || 1050);
if (DELAY < 1000) throw new Error("request delay must be >= 1000ms (politeness rule)");
const MAX_PAGES = Number(args["max-pages"] || bureau.declared_pages || 10);
const MIN_CHARS = Number(defaults.body_min_chars || 120);
const OUT = args.out ? path.resolve(String(args.out)) : path.join(ROOT, ".data/fiscal-qa/bureau-profile");
const DIR = path.join(OUT, bureauId);
fs.mkdirSync(DIR, { recursive: true });

const F_CORPUS = path.join(DIR, "corpus.jsonl");
const F_FAILED = path.join(DIR, "failed.jsonl");
const F_CURSOR = path.join(DIR, "cursor.json");
const F_SUMMARY = path.join(DIR, "summary.json");
if (args.reset) for (const f of [F_CORPUS, F_FAILED, F_CURSOR, F_SUMMARY]) if (fs.existsSync(f)) fs.unlinkSync(f);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const normDate = (s) => {
  const m = String(s).match(/(20\d{2})[-/.年](\d{1,2})[-/.月](\d{1,2})/);
  return m ? `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}` : null;
};
const decodeEnt = (s) => String(s)
  .replace(/&nbsp;|&#160;/gi, " ")
  .replace(/&amp;/gi, "&").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">")
  .replace(/&quot;/gi, '"').replace(/&#39;|&apos;/gi, "'")
  .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
  .replace(/\r/g, "");

function decodeBody(buf, contentType) {
  const cs = (String(contentType).match(/charset=([\w-]+)/i) || [])[1] || "utf-8";
  const norm = cs.toLowerCase().replace(/^gb2312$/, "gbk").replace(/^gb18030$/, "gbk");
  try { return new TextDecoder(norm).decode(buf); } catch { return buf.toString("utf8"); }
}

async function get(url) {
  const res = await fetch(url, {
    headers: { "user-agent": `MyHOTBot/1.0 (+bureau-profile; ${registry.source || "mof.gov.cn"})` },
    signal: AbortSignal.timeout(20000),
    redirect: "follow",
  });
  const buf = Buffer.from(await res.arrayBuffer());
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return { status: res.status, html: decodeBody(buf, res.headers.get("content-type") || ""), bytes: buf.length, finalUrl: res.url };
}

function listUrl(n) {
  const u = bureau.column_url;
  if (n === 0) return u;
  if (/index\.htm$/i.test(u)) return u.replace(/index\.htm$/i, `index_${n}.htm`);
  return new URL(`index_${n}.htm`, u).href;
}

/** 列表解析：优先按 <li> 分块，失败则退回整页正则。 */
function parseList(html, baseUrl) {
  const out = [];
  const seen = new Set();
  const push = (block) => {
    const m = block.match(/href=["']([^"']*t(\d{8})_\d+\.htm)["'][^>]*title=["']([^"']+)["']/i)
      || block.match(/href=["']([^"']*t(\d{8})_\d+\.htm)["'][^>]*>\s*([^<]+)/i);
    if (!m) return;
    let url;
    try { url = new URL(m[1], baseUrl).href; } catch { return; }
    if (seen.has(url)) return;
    seen.add(url);
    const dm = block.match(/(20\d{2}[-/.]\d{1,2}[-/.]\d{1,2})/);
    out.push({ url, title: decodeEnt(m[3]).trim(), list_date: dm ? normDate(dm[1]) : null, url_token: m[2] });
  };
  for (const b of html.split(/<li\b/i).slice(1)) push(b.slice(0, 3000));
  if (!out.length) {
    const re = /href=["']([^"']*t(\d{8})_\d+\.htm)["'][^>]*title=["']([^"']+)["']/gi;
    let m;
    while ((m = re.exec(html))) push(m[0] + " " + html.slice(m.index, m.index + 500));
  }
  return out;
}

function meta(html, name) {
  const m = html.match(new RegExp(`<meta[^>]+name=["']${name}["'][^>]+content=["']([^"']*)`, "i"))
    || html.match(new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]+name=["']${name}["']`, "i"));
  return m ? decodeEnt(m[1]).trim() : null;
}

/** 正文抽取+清洗。必须剥离 style/script，否则 CSS 会让正文长度虚高 50–100%。 */
function cleanBody(html) {
  const cls = String(bureau.detail?.bodySelector || ".my_doccontent").replace(/^\./, "");
  let seg = html;
  const m = html.match(new RegExp(`<div[^>]+class=["'][^"']*${cls}[^"']*["'][^>]*>([\\s\\S]*)`, "i"));
  if (m) seg = m[1];
  seg = seg.replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ");
  seg = seg.replace(/<\/(?:p|div|tr|li|h[1-6]|table|section)[^>]*>/gi, "\n")
    .replace(/<br[^>]*\/?>/gi, "\n");
  let txt = decodeEnt(seg.replace(/<[^>]+>/g, " "));
  txt = txt.replace(/[ \t\u3000]+/g, " ").replace(/\n[ \t]*/g, "\n").replace(/\n{2,}/g, "\n").trim();
  for (const stop of ["责任编辑", "扫一扫", "相关链接", "打印本页", "关闭窗口", "分享到", "上一篇", "下一篇"]) {
    const i = txt.indexOf(stop);
    if (i > 200) txt = txt.slice(0, i);
  }
  return txt.trim();
}

function readJsonl(file) {
  if (!fs.existsSync(file)) return [];
  return fs.readFileSync(file, "utf8").split("\n").filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
}
const append = (file, obj) => fs.appendFileSync(file, JSON.stringify(obj) + "\n", "utf8");

const existing = readJsonl(F_CORPUS);
const seenUrls = new Set(existing.map((r) => r.url));
const cursor = fs.existsSync(F_CURSOR) ? JSON.parse(fs.readFileSync(F_CURSOR, "utf8")) : { last_completed_page: -1 };
const stats = { bureau_id: bureauId, started_at: new Date().toISOString(), pages_read: 0, list_items: 0, new_items: 0, ok: 0, short: 0, failed: 0, stop_reason: null };

console.log(`[${bureauId}] ${bureau.name} | ${bureau.column_url}`);
console.log(`[${bureauId}] 已有语料 ${existing.length} 篇，断点 page=${cursor.last_completed_page}，预算 ${MAX_PAGES} 页，间隔 ${DELAY}ms`);

for (let page = cursor.last_completed_page + 1; page < MAX_PAGES; page++) {
  const url = listUrl(page);
  let html;
  try {
    await sleep(DELAY);
    html = (await get(url)).html;
  } catch (e) {
    stats.stop_reason = `list_error@page${page}: ${e.message}`;
    append(F_FAILED, { type: "list", url, page, error: e.message, at: new Date().toISOString() });
    break;
  }
  const items = parseList(html, url);
  stats.pages_read++;
  stats.list_items += items.length;
  if (!items.length) { stats.stop_reason = `empty_page@${page}`; break; }
  const fresh = items.filter((i) => !seenUrls.has(i.url));
  if (!fresh.length && page > 0) { stats.stop_reason = `duplicate_page@${page}`; break; }
  console.log(`[${bureauId}] page ${page}: ${items.length} 条 / 新 ${fresh.length} 条`);

  for (const it of fresh) {
    try {
      await sleep(DELAY);
      const d = await get(it.url);
      const body = cleanBody(d.html);
      const pub = meta(d.html, "PubDate");
      const rec = {
        bureau_id: bureauId,
        // 同栏目 URL 前缀完全相同，绝不能用 base64 前缀做 key（会整源撞车）；按完整 URL 哈希。
        article_key: createHash("sha1").update(it.url).digest("hex").slice(0, 16),
        title: it.title, url: it.url,
        list_date: it.list_date, pub_date: pub, url_token: it.url_token,
        body, body_len: body.length,
        body_status: body.length >= MIN_CHARS ? "ok" : "short",
        page_no: page, fetched_at: new Date().toISOString(),
        source_bytes: d.bytes,
      };
      append(F_CORPUS, rec);
      seenUrls.add(it.url);
      stats.new_items++;
      stats[rec.body_status]++;
    } catch (e) {
      stats.failed++;
      append(F_FAILED, { type: "detail", url: it.url, page, error: e.message, at: new Date().toISOString() });
      console.log(`[${bureauId}]   FAIL ${e.message} ${it.url}`);
    }
  }
  fs.writeFileSync(F_CURSOR, JSON.stringify({ last_completed_page: page, updated_at: new Date().toISOString() }, null, 2), "utf8");
}

const corpus = readJsonl(F_CORPUS);
const dates = corpus.map((r) => r.list_date || (r.pub_date || "").slice(0, 10)).filter((d) => /^20\d{2}-/.test(d)).sort();
stats.finished_at = new Date().toISOString();
stats.corpus_total = corpus.length;
stats.date_min = dates[0] || null;
stats.date_max = dates[dates.length - 1] || null;
stats.status = stats.stop_reason && stats.stop_reason.startsWith("list_error") ? "PARTIAL" : "CORPUS_DONE";
fs.writeFileSync(F_SUMMARY, JSON.stringify(stats, null, 2), "utf8");
console.log(`[${bureauId}] DONE ${JSON.stringify(stats)}`);
