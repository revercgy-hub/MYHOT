#!/usr/bin/env node
/**
 * L3 · 聚合单局画像（结构数据 + 离线可看 HTML）
 *
 * Usage: node scripts/fiscal/bureau-profile/profile-compose.mjs --bureau=beijing
 * 输入: corpus.jsonl + tags.jsonl + manifest.json + narrative.md（可选，WorkBuddy 写的阶段判断）
 * 产物: profile.json / profile.html（纯离线，不接站点、不读数据库）
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../../..");
const args = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith("--")).map((a) => {
  const i = a.indexOf("=");
  return i < 0 ? [a.slice(2), true] : [a.slice(2, i), a.slice(i + 1)];
}));
const bureauId = String(args.bureau || "beijing");
const OUT = args.out ? path.resolve(String(args.out)) : path.join(ROOT, ".data/fiscal-qa/bureau-profile");
const DIR = path.join(OUT, bureauId);
const registry = JSON.parse(fs.readFileSync(path.join(ROOT, "industry/bureaus/registry.json"), "utf8"));
const bureau = registry.bureaus.find((b) => b.bureau_id === bureauId);
const taxonomy = JSON.parse(fs.readFileSync(path.join(ROOT, "industry/bureaus/taxonomy.json"), "utf8"));

const readJsonl = (f) => fs.existsSync(f)
  ? fs.readFileSync(f, "utf8").split("\n").filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean)
  : [];
const corpus = readJsonl(path.join(DIR, "corpus.jsonl"));
const tags = new Map(readJsonl(path.join(DIR, "tags.jsonl")).map((r) => [r.article_key, r]));
const manifest = fs.existsSync(path.join(DIR, "manifest.json"))
  ? JSON.parse(fs.readFileSync(path.join(DIR, "manifest.json"), "utf8")) : null;
const FROM = manifest?.window?.from || new Date(Date.now() - 90 * 86400000).toISOString().slice(0, 10);
const TO = manifest?.window?.to || new Date().toISOString().slice(0, 10);
const DAYS = manifest?.window?.days || 90;
const PREV_FROM = new Date(Date.parse(FROM) - DAYS * 86400000).toISOString().slice(0, 10);

const dateOf = (r) => {
  const d = (r.pub_date || "").slice(0, 10) || r.list_date;
  if (/^20\d{2}-\d{2}-\d{2}$/.test(d || "")) return d;
  const t = String(r.url_token || "");
  return /^20\d{6}$/.test(t) ? `${t.slice(0, 4)}-${t.slice(4, 6)}-${t.slice(6, 8)}` : null;
};
const inRange = (r, a, b) => { const d = dateOf(r); return d && d >= a && d < b; };
const current = corpus.filter((r) => inRange(r, FROM, TO) && r.body_status === "ok");
const previous = corpus.filter((r) => inRange(r, PREV_FROM, FROM) && r.body_status === "ok");

const countBy = (arr, key, allowed) => {
  const c = {};
  for (const r of arr) {
    const v = r?.[key];
    const list = Array.isArray(v) ? v : (v == null ? [] : [v]); // domains/actions 是数组，internal_type 是标量
    for (const x of list) if (!allowed || allowed.has(x)) c[x] = (c[x] || 0) + 1;
  }
  return Object.entries(c).sort((a, b) => b[1] - a[1]).map(([name, count]) => ({ name, count }));
};
const layerOf = (r) => tags.get(r.article_key)?.layer || "untagged";

/** 强度信号按正文重算，且只统计 business 层：semi 里的「学习典型案例通报」不能算本局实施问责。 */
const signalOf = (body) => {
  const t = String(body || "").replace(/\s+/g, "");
  return {
    has_amount: /\d+(?:\.\d+)?\s*(?:万元|亿元|元)/.test(t),
    has_problem: /(?:发现问题|问题线索|风险隐患|违规|存在.{0,12}问题)/.test(t),
    has_rectification: /(?:整改|纠正|闭环)/.test(t),
    has_enforcement: /(?:问责|追责|处罚|责令|处理决定)/.test(t),
    is_quantified: /\d+\s*(?:个|家|项|次|篇|条|起|人|批次|%|％|余家|余人|万)|[一二三四五六七八九十两]\s*(?:个强化|个进阶|维发力|项|条|方面)/.test(t),
    is_cross_dept: /(?:联合|协同|会同|跨部门)/.test(t),
  };
};

function metrics(rows) {
  const layer = { business: 0, semi: 0, internal: 0, untagged: 0 };
  for (const r of rows) layer[layerOf(r)]++;
  const tagRows = rows.map((r) => tags.get(r.article_key)).filter((t) => t && ["business", "semi"].includes(t.layer));
  const businessArticles = rows.filter((r) => tags.get(r.article_key)?.layer === "business");
  const sigRows = businessArticles.map((r) => signalOf(r.body));
  const signals = {};
  for (const k of Object.keys(taxonomy.signals)) signals[k] = sigRows.filter((s) => s[k]).length;
  return {
    total: rows.length,
    tagged: rows.filter((r) => tags.has(r.article_key)).length,
    layer,
    business_ratio: rows.length ? Number(((layer.business + layer.semi) / rows.length).toFixed(3)) : 0,
    domains: countBy(tagRows, "domains", new Set(taxonomy.domains)),
    actions: countBy(tagRows, "actions", new Set(taxonomy.actions)),
    internal_types: countBy(rows.map((r) => tags.get(r.article_key)).filter((t) => t?.layer === "internal"), "internal_type", new Set(taxonomy.internal_types)),
    signals,
    signals_scope: "business_only",
  };
}

const cur = metrics(current);
const prev = metrics(previous);
// 上期未标注（或标注率过低）时绝不产出「新增/升温」这类对比结论——那是假信号。
const comparisonAvailable = prev.total > 0 && prev.tagged >= Math.max(5, Math.floor(prev.total * 0.8));
const comparison = {
  available: comparisonAvailable,
  previous_total: prev.total, previous_tagged: prev.tagged,
  reason: comparisonAvailable ? null : "上期窗口未做标注（本次仅标注近 90 天），占比变化不可比；扩窗标注后自动恢复。",
};
const pct = (m, name) => { const denom = m.domains.reduce((s, d) => s + d.count, 0); const hit = m.domains.find((d) => d.name === name); return denom && hit ? hit.count / denom : 0; };
const domainNames = [...new Set([...cur.domains.map((d) => d.name), ...prev.domains.map((d) => d.name)])];
const changes = comparisonAvailable
  ? domainNames.map((name) => {
    const now = pct(cur, name), before = pct(prev, name);
    const delta = Number((now - before).toFixed(3));
    return { name, current_share: Number(now.toFixed(3)), previous_share: Number(before.toFixed(3)), delta,
      trend: before === 0 && now > 0 ? "新增" : now === 0 ? "退出" : delta > 0.03 ? "升温" : delta < -0.03 ? "降温" : "持平" };
  }).sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
  : domainNames.map((name) => ({ name, current_share: Number(pct(cur, name).toFixed(3)), previous_share: null, delta: null, trend: "不可比" }));

// 周度节奏（按周一归组）
const weeks = {};
for (const r of current) {
  const d = dateOf(r); if (!d) continue;
  const day = new Date(Date.parse(d)); day.setDate(day.getDate() - ((day.getDay() + 6) % 7));
  const wk = day.toISOString().slice(0, 10);
  weeks[wk] = weeks[wk] || { week: wk, total: 0, business: 0 };
  weeks[wk].total++;
  if (["business", "semi"].includes(layerOf(r))) weeks[wk].business++;
}
const weekly = Object.values(weeks).sort((a, b) => a.week.localeCompare(b.week));

// 典型事项：业务层优先按信号强度、再按正文长度
const signalScore = (t) => Object.values(t.signals || {}).filter(Boolean).length;
const highlights = current.filter((r) => ["business", "semi"].includes(layerOf(r)))
  .map((r) => ({ article: r, tag: tags.get(r.article_key) }))
  .filter((x) => x.tag)
  .sort((a, b) => signalScore(b.tag) - signalScore(a.tag) || b.article.body_len - a.article.body_len)
  .slice(0, 6)
  .map(({ article: r, tag: t }) => ({
    date: dateOf(r), title: r.title, url: r.url, layer: t.layer,
    domains: t.domains, actions: t.actions, gist: t.gist, evidence: t.evidence,
    signals: Object.keys(taxonomy.signals).filter((k) => t.signals?.[k]),
  }));

const corpusDates = corpus.map(dateOf).filter(Boolean).sort();
const narrative = fs.existsSync(path.join(DIR, "narrative.md"))
  ? fs.readFileSync(path.join(DIR, "narrative.md"), "utf8").trim() : null;

const profile = {
  schema_version: "1.0", bureau_id: bureauId, bureau_name: bureau?.name,
  generated_at: new Date().toISOString(),
  window: { from: FROM, to: TO, days: DAYS },
  coverage: {
    corpus_total: corpus.length,
    corpus_date_min: corpusDates[0] || null, corpus_date_max: corpusDates[corpusDates.length - 1] || null,
    ok_count: corpus.filter((r) => r.body_status === "ok").length,
    short_count: corpus.filter((r) => r.body_status === "short").length,
    window_articles: current.length,
    window_tagged: current.filter((r) => tags.has(r.article_key)).length,
    window_tag_rate: current.length ? Number((current.filter((r) => tags.has(r.article_key)).length / current.length).toFixed(3)) : 0,
    previous_articles: previous.length,
    status: current.length && current.every((r) => tags.has(r.article_key)) ? "PROFILED" : "PARTIAL",
  },
  current: cur, previous: prev, comparison, domain_changes: changes, weekly, highlights,
  narrative,
  taxonomy_version: taxonomy.version,
  note: "画像只描述可见工作重点，不做绩效评价；internal 类只计入活跃度与业务占比。",
};
fs.writeFileSync(path.join(DIR, "profile.json"), JSON.stringify(profile, null, 2), "utf8");

// ---- 离线 HTML 样例 ----
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const bar = (label, count, max, color) => `<div class="barrow"><span class="bl">${esc(label)}</span><div class="bt"><i style="width:${max ? (count / max * 100).toFixed(1) : 0}%;background:${color}"></i></div><b>${count}</b></div>`;
const bars = (arr, color, limit = 8) => {
  const top = arr.slice(0, limit), max = top[0]?.count || 0;
  return top.length ? top.map((d) => bar(d.name, d.count, max, color)).join("") : '<p class="empty">无数据</p>';
};
const trendColor = { 新增: "#b42318", 升温: "#d92d20", 持平: "#667085", 降温: "#039855", 退出: "#039855" };
const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(profile.bureau_name)} · 工作动态画像</title>
<style>
:root{--bg:#f7f8fa;--card:#fff;--ink:#101828;--sub:#475467;--line:#eaecf0;--accent:#175cd3;--red:#d92d20;--green:#039855}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:14px/1.65 -apple-system,"Segoe UI","Microsoft YaHei",sans-serif}
.wrap{max-width:1080px;margin:0 auto;padding:32px 20px 60px}
h1{font-size:26px;margin:0 0 6px}h2{font-size:17px;margin:0 0 16px;padding-bottom:10px;border-bottom:1px solid var(--line)}
.sub{color:var(--sub);font-size:13px;margin-bottom:24px}
.card{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:20px 22px;margin-bottom:18px}
.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin-bottom:18px}
.kpi{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:16px}
.kpi .n{font-size:26px;font-weight:700;line-height:1.2}.kpi .l{color:var(--sub);font-size:12px;margin-top:4px}
.grid2{display:grid;grid-template-columns:1fr 1fr;gap:18px}@media(max-width:760px){.grid2{grid-template-columns:1fr}}
.barrow{display:flex;align-items:center;gap:10px;margin:7px 0;font-size:13px}.bl{width:150px;flex:none;color:var(--sub)}
.bt{flex:1;background:#f2f4f7;border-radius:5px;height:14px;overflow:hidden}.bt i{display:block;height:100%;border-radius:5px}
.barrow b{width:34px;text-align:right;font-variant-numeric:tabular-nums}
table{width:100%;border-collapse:collapse;font-size:13px}th,td{padding:9px 8px;border-bottom:1px solid var(--line);text-align:left}th{color:var(--sub);font-weight:600}
.tag{display:inline-block;padding:1px 8px;border-radius:999px;font-size:11px;margin:2px 4px 2px 0;background:#eff4ff;color:#175cd3}
.tag.g{background:#ecfdf3;color:#027a48}.tag.r{background:#fef3f2;color:#b42318}.tag.n{background:#f2f4f7;color:#475467}
.item{border-left:3px solid var(--accent);padding:10px 0 12px 14px;margin:0 0 14px}
.item a{color:var(--ink);text-decoration:none;font-weight:600}.item a:hover{color:var(--accent)}
.item .meta{color:var(--sub);font-size:12px;margin:3px 0 6px}.item .ev{color:var(--sub);font-size:12px;background:#f9fafb;border-radius:6px;padding:8px 10px;margin-top:6px}
.narr{white-space:pre-wrap;background:#f9fafb;border-radius:8px;padding:14px 16px;color:var(--ink)}
.empty{color:#98a2b3;font-size:13px}.foot{color:var(--sub);font-size:12px;margin-top:22px}
</style></head><body><div class="wrap">
<h1>${esc(profile.bureau_name)} · 工作动态画像</h1>
<div class="sub">窗口 ${esc(FROM)} ~ ${esc(TO)}（${DAYS} 天）｜语料 ${profile.coverage.corpus_total} 篇（${esc(profile.coverage.corpus_date_min)} ~ ${esc(profile.coverage.corpus_date_max)}）｜本窗口 ${profile.coverage.window_articles} 篇，已标注 ${profile.coverage.window_tagged} 篇（${(profile.coverage.window_tag_rate * 100).toFixed(0)}%）｜状态 ${esc(profile.coverage.status)}</div>
<div class="kpis">
<div class="kpi"><div class="n">${profile.coverage.window_articles}</div><div class="l">窗口内文章</div></div>
<div class="kpi"><div class="n">${cur.layer.business}</div><div class="l">实质业务篇数</div></div>
<div class="kpi"><div class="n">${(cur.business_ratio * 100).toFixed(0)}%</div><div class="l">业务类占比</div></div>
<div class="kpi"><div class="n">${cur.total ? (cur.layer.internal / cur.total * 100).toFixed(0) : 0}%</div><div class="l">内部事务占比</div></div>
<div class="kpi"><div class="n">${cur.signals.has_problem || 0}</div><div class="l">业务篇提及问题</div></div>
<div class="kpi"><div class="n">${cur.signals.has_rectification || 0}</div><div class="l">业务篇提及整改</div></div>
</div>
<div class="card"><h2>阶段判断</h2><div class="narr">${esc(narrative || "（待 WorkBuddy 基于聚合表填写）")}</div></div>
<div class="grid2">
<div class="card"><h2>重点职能域（业务+半业务）</h2>${bars(cur.domains, "#175cd3")}</div>
<div class="card"><h2>监管动作结构</h2>${bars(cur.actions, "#7f56d9")}</div>
</div>
<div class="grid2">
<div class="card"><h2>内部事务构成（噪声，不计入重点域）</h2>${bars(cur.internal_types.map((x) => ({ name: x.name, count: x.count })), "#98a2b3")}</div>
<div class="card"><h2>强度信号</h2>${bars(Object.entries(cur.signals).map(([name, count]) => ({ name: taxonomy.signals[name] || name, count })), "#d92d20", 6)}</div>
</div>
<div class="card"><h2>与上期相比（${esc(PREV_FROM)} ~ ${esc(FROM)}，上期 ${prev.total} 篇${comparisonAvailable ? "" : `，<span style="color:#b42318">未标注、不可比</span>`}）</h2>
${comparisonAvailable ? "" : '<p class="empty" style="margin:0 0 12px">上期窗口未做标注，本期职能域一律标为「不可比」，不产出新增/升温等假结论。扩窗标注上期后此处自动生效。</p>'}
<table><thead><tr><th>职能域</th><th>本期占比</th><th>上期占比</th><th>变化</th><th>判定</th></tr></thead><tbody>
${changes.map((c) => `<tr><td>${esc(c.name)}</td><td>${(c.current_share * 100).toFixed(1)}%</td><td>${c.previous_share === null ? "—" : (c.previous_share * 100).toFixed(1) + "%"}</td><td>${c.delta === null ? "—" : (c.delta > 0 ? "+" : "") + (c.delta * 100).toFixed(1) + "pp"}</td><td><span class="tag ${c.trend === "新增" || c.trend === "升温" ? "r" : c.trend === "降温" || c.trend === "退出" ? "g" : "n"}">${esc(c.trend)}</span></td></tr>`).join("") || '<tr><td colspan="5" class="empty">无对比数据</td></tr>'}
</tbody></table></div>
<div class="card"><h2>周度发文节奏</h2><table><thead><tr><th>周（周一起）</th><th>发文</th><th>业务类</th><th>业务占比</th></tr></thead><tbody>
${weekly.map((w) => `<tr><td>${esc(w.week)}</td><td>${w.total}</td><td>${w.business}</td><td>${(w.business / w.total * 100).toFixed(0)}%</td></tr>`).join("") || '<tr><td colspan="4" class="empty">无数据</td></tr>'}
</tbody></table></div>
<div class="card"><h2>典型事项（带正文原句，可回溯）</h2>
${highlights.map((h) => `<div class="item"><a href="${esc(h.url)}" target="_blank" rel="noopener">${esc(h.title)}</a>
<div class="meta">${esc(h.date)} · ${esc(h.layer)} · ${h.domains.map((d) => `<span class="tag">${esc(d)}</span>`).join("")}${h.actions.map((a) => `<span class="tag g">${esc(a)}</span>`).join("")}${h.signals.map((s) => `<span class="tag r">${esc(s)}</span>`).join("")}</div>
<div>${esc(h.gist)}</div><div class="ev">证据句：${esc(h.evidence)}</div></div>`).join("") || '<p class="empty">无业务类标注</p>'}
</div>
<div class="foot">口径：固定词表 ${esc(taxonomy.version)}；internal 类只计入活跃度与业务占比，不进入重点域。强度信号为正文关键词级机械判定，<b>仅统计 business 层</b>，不代表本局实施问责或得出监管结论。上期未标注时变化一律标「不可比」。画像只描述可见工作重点，不做绩效评价。${esc(profile.note)}</div>
</div></body></html>`;
fs.writeFileSync(path.join(DIR, "profile.html"), html, "utf8");
console.log(JSON.stringify({ bureau_id: bureauId, status: profile.coverage.status, window_articles: profile.coverage.window_articles,
  window_tagged: profile.coverage.window_tagged, business: cur.layer.business, domains: cur.domains.slice(0, 5),
  highlights: highlights.length, out: path.join(DIR, "profile.html") }, null, 2));
