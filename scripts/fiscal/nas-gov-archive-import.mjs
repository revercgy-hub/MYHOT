#!/usr/bin/env node
/**
 * Walk paged archives for non-MOF government sources.
 *
 * Paging shapes differ per site: the securities regulator serves its whole list on a single
 * `index_1.htm` whatever number you ask for, while the statistics bureau genuinely pages through
 * `index_N.html`. Each feed therefore declares its own pattern and page budget.
 *
 * Usage: node nas-gov-archive-import.mjs [--only=csrc-news] [--dry]
 */
import * as cheerio from "cheerio";
import { sql, closeDb } from "@aihot/backend/db";
import { upsertMaterial } from "@aihot/backend/content/materials";

const FEEDS = [
  { id: "csrc-news", name: "中国证监会·新闻发布", base: "http://www.csrc.gov.cn/csrc/c100028/", pattern: "index_{n}.htm", pages: 1, entity: "csrc" },
  { id: "csrc-rules", name: "中国证监会·规章", base: "http://www.csrc.gov.cn/csrc/c101954/", pattern: "index_{n}.htm", pages: 1, entity: "csrc" },
  { id: "stats-release", name: "国家统计局·数据发布", base: "https://www.stats.gov.cn/sj/zxfb/", pattern: "index_{n}.html", pages: 12, entity: "stats" },
  { id: "audit-news", name: "审计署·审计要闻", base: "https://www.audit.gov.cn/n4/n19/", pattern: "index_{n}.html", pages: 1, entity: "audit-office" },
  { id: "audit-dynamics", name: "审计署·审计动态", base: "https://www.audit.gov.cn/n4/n20/", pattern: "index_{n}.html", pages: 1, entity: "audit-office" },
  { id: "mofcom-news", name: "商务部·新闻发布", base: "http://www.mofcom.gov.cn/xwfb/", pattern: "index_{n}.html", pages: 1, entity: "mofcom" },
  { id: "miit-news", name: "工业和信息化部·新闻发布", base: "https://www.miit.gov.cn/xwfb/xwfbh/", pattern: "index_{n}.html", pages: 1, entity: "miit" },
  { id: "sasac-news", name: "国务院国资委·新闻发布", base: "http://www.sasac.gov.cn/n2588025/n2588119/", pattern: "index_{n}.html", pages: 1, entity: "sasac" },
];

const BODY = [".TRS_Editor", ".TRS_UEDITOR", ".art-con", "#con_con", ".zsy_comain", ".news_content",
  ".my_doccontent", "#zoom", ".content", ".article", ".detail", "#content"];
const DATE_RE = /(20\d{2})[-/年.](\d{1,2})[-/月.](\d{1,2})/;
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const args = process.argv.slice(2);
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
for (const feed of FEEDS) {
  if (only && !only.split(",").includes(feed.id)) continue;
  const seen = new Set();
  const items = [];
  const fingerprints = new Set();
  for (let p = 1; p <= feed.pages; p += 1) {
    const url = feed.base + feed.pattern.replace("{n}", String(p));
    let page;
    try { page = await get(url); } catch { break; }
    if (page.status !== 200 || page.size < 1500) break;
    const $ = cheerio.load(page.html);

    // Collect every dated, link-bearing row; the container differs per site so walk li/dd/tr broadly.
    const rows = [];
    $("li, dd, tr, div").each((_, el) => {
      const a = $(el).is("a") ? $(el) : $(el).find("a[href]").first();
      const title = (a.attr("title") || a.text() || "").replace(/\s+/g, " ").trim();
      const href = a.attr("href") || "";
      if (title.length < 10 || !href || /^javascript:/i.test(href)) return;
      const date = parseDate($(el).text());
      if (!date) return;
      let abs; try { abs = new URL(href, page.finalUrl).href; } catch { return; }
      if (!/\.(s?html?|htm|jhtml)$/i.test(abs)) return;
      rows.push({ title, url: abs, date });
    });

    // A page that repeats the previous page's titles is the same list again; stop to avoid loops.
    const fp = rows.slice(0, 5).map((r) => r.title).join("|");
    if (!rows.length || fingerprints.has(fp)) break;
    fingerprints.add(fp);
    for (const r of rows) if (!seen.has(r.url)) { seen.add(r.url); items.push(r); }
  }

  const known = new Set((await sql`SELECT url FROM articles WHERE source_id = ${feed.id}`).map((r) => r.url));
  const todo = items.filter((e) => !known.has(e.url));
  let inserted = 0, bodied = 0;
  if (!dry && todo.length) {
    await sql`
      INSERT INTO sources (id, name, kind, config, tags, first_party, tier, participation_mode,
        interval_minutes, site_fulltext, syndicate_fulltext, enabled, owner_entity_id)
      VALUES (${feed.id}, ${feed.name}, 'web_list', ${sql.json({ url: feed.base, archive: true })},
        ${["官方"]}, true, 'T1', 'editorial', 1440, false, false, false, ${feed.entity})
      ON CONFLICT (id) DO UPDATE SET owner_entity_id = COALESCE(sources.owner_entity_id, ${feed.entity})`;
  }
  for (const e of todo) {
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
      sourceId: feed.id, url: e.url, title: e.title, publishedAt: date,
      bodyHtml: dt ? dt.split(/\n+/).map((p) => `<p>${esc(p)}</p>`).join("\n") : null,
      bodyText: dt, bodyStatus: dt ? "ok" : "pending",
      via: "fetch", discoveredAt: new Date(), backfill: "gov-archive",
    });
    if (res.created) inserted += 1;
    if (date) {
      await sql`UPDATE articles SET published_at = ${date}, published_at_claim = ${date}, timeline_at = ${date}
        WHERE source_id = ${feed.id} AND url = ${e.url} AND published_at IS NULL`;
    }
  }
  summary.push({ id: feed.id, listed: items.length, fresh: todo.length, inserted, bodied });
}
console.log(JSON.stringify({ dry, summary }, null, 1));
await closeDb().catch(() => {});
process.exit(0);
