#!/usr/bin/env node
/**
 * 栏目探测：读取每个采集目标的官网首页，列出其一级栏目（目录 + 栏目名），
 * 供人工确认哪些是「业务相关栏目」，写入 sources.json 的 columns[]。
 *
 *   node scripts/fiscal/fiscal-profile/discover-columns.mjs
 *   → .data/fiscal-qa/fiscal-profile/columns.json
 *
 * 只做只读探测，不改数据；栏目名的噪声判定放在 NOISE 里，其余输出为候选。
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const CFG = JSON.parse(fs.readFileSync(path.join(ROOT, "industry/fiscal/sources.json"), "utf8"));
const OUT = path.join(ROOT, ".data/fiscal-qa/fiscal-profile/columns.json");
const UA = "MYHOT-FiscalProfileBot/1.0 (+internal research; site admin)";

// 与监管业务无关的一级栏目：党建、文明创建、群团、办事指南、关于我们等直接判负。
const NOISE = /党建|文明|创建|工会|共青团|妇女|扶贫|乡村振兴|老干部|办事指南|关于我们|联系我们|网站地图|下载|专题专栏|图片|视频|互动|留言|信箱|廉政|文化|风采|人物|荣誉|年鉴|历史/i;
const BIZ = /工作动态|监管动态|工作信息|财政监督|监督检查|预算监管|绩效|债务|金融|通知公告|政策|法规|要闻|动态|业务/i;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 20000);
  try {
    const r = await fetch(url, { headers: { "User-Agent": UA }, signal: ctl.signal, redirect: "follow" });
    clearTimeout(t);
    if (!r.ok) return { error: `HTTP_${r.status}` };
    const buf = Buffer.from(await r.arrayBuffer());
    let html = buf.toString("utf8");
    if ((html.match(/\uFFFD/g) || []).length > 30) {
      try { html = new TextDecoder("gbk").decode(buf); } catch { /* keep */ }
    }
    return { html };
  } catch (e) {
    clearTimeout(t);
    return { error: String(e?.name || e) };
  }
}

const out = [];
for (const src of CFG.sources) {
  const rec = { bureau_code: src.bureau_code, base_url: src.base_url, columns: [], error: null };
  const r = await get(src.base_url.endsWith("/") ? src.base_url : `${src.base_url}/`);
  if (r.error) { rec.error = r.error; out.push(rec); console.log(src.bureau_code, "ERR", r.error); continue; }
  const seen = new Set();
  // 栏目目录链接：<a href="./xxx/">栏目名</a>，或 <a href="https://host/xxx/">栏目名</a>
  const re = /<a\b[^>]*href=["'](?:\.\/|\/|https?:\/\/[^"']*?\/)([a-z0-9_]+)\/["'][^>]*>([\s\S]{0,60}?)<\/a>/gi;
  let m;
  while ((m = re.exec(r.html))) {
    const dir = m[1];
    const name = m[2].replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
    if (!name || seen.has(dir)) continue;
    if (/^images?$|^js$|^css$|^pdf$/i.test(dir)) continue;
    seen.add(dir);
    rec.columns.push({
      dir,
      name,
      url: `${src.base_url.replace(/\/$/, "")}/${dir}/index.htm`,
      biz: BIZ.test(name),
      noise: NOISE.test(name),
    });
  }
  // 当前已配置的栏目标记出来
  for (const c of rec.columns) {
    c.is_current = src.list_urls.some((u) => u.includes(`/${c.dir}/`));
  }
  out.push(rec);
  console.log(`${src.bureau_code}: ${rec.columns.filter((c) => !c.noise).map((c) => `${c.dir}(${c.name})`).join(", ") || "无候选"}`);
  await sleep(600);
}

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(out, null, 2));
console.log(`\n写入 ${OUT}`);
