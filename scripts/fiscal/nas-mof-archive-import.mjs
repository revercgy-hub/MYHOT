#!/usr/bin/env node
/**
 * Walk the paged archives of the Ministry of Finance columns and import the history.
 *
 * The column landing page only previews the newest five entries; the full archive lives behind
 * `index_N.htm` (25 rows per page). The daily collector keeps watching only the landing page, so this
 * script exists to seed and top up the back catalogue.
 *
 * Usage: node nas-mof-archive-import.mjs [--pages=5] [--only=mof-policy] [--dry]
 */
import * as cheerio from "cheerio";
import { sql, closeDb } from "@aihot/backend/db";
import { upsertMaterial } from "@aihot/backend/content/materials";

const FEEDS = [
  ["mof-news", "财政部·财政新闻", "https://www.mof.gov.cn/zhengwuxinxi/caizhengxinwen/"],
  ["mof-policy", "财政部·政策发布", "https://www.mof.gov.cn/zhengwuxinxi/zhengcefabu/"],
  ["mof-interpret", "财政部·政策解读", "https://www.mof.gov.cn/zhengwuxinxi/zhengcejiedu/"],
  ["mof-notices", "财政部·通知通告", "https://www.mof.gov.cn/gkml/bulinggonggao/tongzhitonggao/"],
  ["mof-data", "财政部·财政数据", "https://www.mof.gov.cn/gkml/caizhengshuju/"],
  ["mof-gazette", "财政部·财政文告", "https://www.mof.gov.cn/gkml/caizhengwengao/"],
];

const BODY = [".TRS_Editor", ".TRS_UEDITOR", ".my_doccontent", ".news_content", "#zoom", ".content", ".article"];
const DATE_RE = /(20\d{2})[-/年.](\d{1,2})[-/月.](\d{1,2})/;
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const args = process.argv.slice(2);
const pages = Number((args.find((a) => a.startsWith("--pages=")) || "--pages=5").split("=")[1]);
const only = (args.find((a) => a.startsWith("--only=")) || "").split("=")[1];
const dry = args.includes("--dry");

function decode(buf, ct) {
  let cs = (ct.match(/charset=([\w-]+)/i) || [])[1];
  if (!cs) cs = (buf.slice(0, 2048).toString("latin1").match(/charset=["']?([\w-]+)/i) || [])[1] || "utf-8";
  const norm = cs.toLowerCase().replace(/^gb2312$/, "gbk").replace(/^gb18030$/, "gbk");
  try { return new TextDecoder(norm).decode(buf); } catch { return buf.toString("utf8"); }
}
async function get(url) {
  const res = await fetch(url, { headers: { "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0" }, signal: AbortSignal.timeout(25000), redirect: "follow" });
  const buf = Buffer.from(await res.arrayBuffer());
  return { status: res.status, html: decode(buf, res.headers.get("content-type") || ""), size: buf.length, finalUrl: res.url };
}
const parseDate = (s) => {
  const m = s.match(DATE_RE);
  return m ? new Date(`${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}T00:00:00+08:00`) : null;
};

const summary = [];
for (const [id, name, base] of FEEDS) {
  if (only && !only.split(",").includes(id)) continue;
  const seen = new Set();
  const items = [];
  for (let p = 1; p <= pages; p += 1) {
    const url = `${base}index_${p}.htm`;
    let page;
    try { page = await get(url); } catch { break; }
    if (page.status !== 200 || page.size < 1500) break;
    const $ = cheerio.load(page.html);
    let onPage = 0;
    $("ul.xwfb_listbox li, ul.xwbd_lianbolistfrcon li, ul li").each((_, li) => {
      const a = $(li).find("a[href]").first();
      const title = (a.attr("title") || a.text() || "").replace(/\s+/g, " ").trim();
      const href = a.attr("href") || "";
      if (title.length < 8 || !href || /^javascript:/i.test(href)) return;
      let abs; try { abs = new URL(href, page.finalUrl).href; } catch { return; }
      if (!/\.(s?html?|htm|jhtml)/i.test(abs) || seen.has(abs)) return;
      seen.add(abs);
      onPage += 1;
      items.push({ title, url: abs, date: parseDate($(li).text()) });
    });
    if (onPage === 0) break;
  }

  const known = new Set((await sql`SELECT url FROM articles WHERE source_id = ${id}`).map((r) => r.url));
  const todo = items.filter((e) => !known.has(e.url));
  let inserted = 0, bodied = 0;
  if (!dry && todo.length) {
    await sql`
      INSERT INTO sources (id, name, kind, config, tags, first_party, tier, participation_mode,
        interval_minutes, site_fulltext, syndicate_fulltext, enabled, owner_entity_id)
      VALUES (${id}, ${name}, 'web_list', ${sql.json({ url: base, archive: true })},
        ${["官方", "财政部"]}, true, 'T1', 'editorial', 1440, false, false, false, 'mof')
      ON CONFLICT (id) DO UPDATE SET owner_entity_id = COALESCE(sources.owner_entity_id, 'mof')`;
  }
  for (const e of todo.slice(0, 300)) {
    let bodyText = null;
    let date = e.date;
    try {
      const d = await get(e.url);
      const $$ = cheerio.load(d.html);
      let best = "";
      for (const sel of BODY) {
        const box = $$(sel).first().clone();
        if (!box.length) continue;
        box.find("style,script,noscript").remove();
        const t = box.text().split(/\n+/).map((x) => x.replace(/[ \t\u3000]+/g, " ").trim()).filter(Boolean).join("\n").trim();
        if (t.length > best.length) best = t;
      }
      if (best.length >= 120) bodyText = best;
      if (!date) {
        const meta = $$('meta[name="PubDate"], meta[name="pubdate"], meta[name="firstpublishedtime"]').attr("content");
        if (meta) date = parseDate(meta);
      }
    } catch { /* title-only */ }
    if (bodyText) bodied += 1;
    if (dry) { inserted += 1; continue; }
    const dt = bodyText ? `${e.title}\n\n${bodyText}` : null;
    const res = await upsertMaterial({
      sourceId: id, url: e.url, title: e.title, publishedAt: date,
      bodyHtml: dt ? dt.split(/\n+/).map((p) => `<p>${esc(p)}</p>`).join("\n") : null,
      bodyText: dt, bodyStatus: dt ? "ok" : "pending",
      via: "fetch", discoveredAt: new Date(), backfill: "mof-archive",
    });
    if (res.created) inserted += 1;
    if (date) {
      await sql`UPDATE articles SET published_at = ${date}, published_at_claim = ${date}, timeline_at = ${date}
        WHERE source_id = ${id} AND url = ${e.url} AND published_at IS NULL`;
    }
  }
  summary.push({ id, name, listed: items.length, fresh: todo.length, inserted, bodied });
}
console.log(JSON.stringify({ dry, pages, summary }, null, 1));
await closeDb().catch(() => {});
process.exit(0);
