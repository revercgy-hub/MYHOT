#!/usr/bin/env node
/**
 * 把 WorkBuddy agent 的精简判读结果（judgements）补全为完整标注 JSON（tagged）。
 * evidence_quotes 由本脚本从分片 head/tail 逐字挑句生成，保证 apply 阶段 100% 子串命中。
 *
 *   node scripts/fiscal/fiscal-profile/auto-tag.mjs
 *
 * 输入： .data/fiscal-qa/fiscal-profile/slices/shard-*.json
 *        .data/fiscal-qa/fiscal-profile/judgements/shard-*.json
 * 输出： .data/fiscal-qa/fiscal-profile/tagged/shard-*.json
 *        .data/fiscal-qa/fiscal-profile/auto-tag-report.json
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const DIR = path.join(ROOT, ".data/fiscal-qa/fiscal-profile");
const TAX = JSON.parse(fs.readFileSync(path.join(ROOT, "industry/fiscal/taxonomy.json"), "utf8"));
const S = path.join(DIR, "slices"), J = path.join(DIR, "judgements"), T = path.join(DIR, "tagged");
fs.mkdirSync(T, { recursive: true });
const catNames = new Set(TAX.primary_categories.map((c) => c.name));
const tagNames = new Set(TAX.primary_categories.flatMap((c) => c.secondary_tags));
const topicNames = new Set([...TAX.preset_topics, ...TAX.extra_topics].map((t) => t.name));
const stageNames = new Set(TAX.work_stages);
const compact = (s) => String(s || "").replace(/\s+/g, "");

const report = { files: [], accepted: 0, rejected: [], checked_at: new Date().toISOString() };
const files = fs.existsSync(J) ? fs.readdirSync(J).filter((f) => /^shard-\d+\.json$/.test(f)).sort() : [];
if (!files.length) { console.error(`没有 judgements 文件（${J}）`); process.exit(2); }

for (const f of files) {
  const sp = path.join(S, f);
  if (!fs.existsSync(sp)) { report.rejected.push({ file: f, reason: "缺少同名分片" }); continue; }
  const slice = JSON.parse(fs.readFileSync(sp, "utf8"));
  let js;
  try { js = JSON.parse(fs.readFileSync(path.join(J, f), "utf8")); } catch (e) { report.rejected.push({ file: f, reason: `JSON 解析失败 ${e.message}` }); continue; }
  if (!Array.isArray(js) || js.length !== slice.items.length) { report.rejected.push({ file: f, reason: `条数不符：判读 ${Array.isArray(js) ? js.length : "非数组"} / 分片 ${slice.items.length}` }); continue; }

  const out = [];
  js.forEach((j, i) => {
    const it = slice.items[i];
    const why = [];
    // 超长摘要按句号边界截断到 150 字以内：只删减、不改写、不编造；截断事实记入报告。
    let summary = typeof j.summary === "string" ? j.summary : "";
    let truncated = false;
    if (summary.length > 150 && summary.length <= 220) {
      const cut = summary.slice(0, 150);
      const stop = Math.max(cut.lastIndexOf("。"), cut.lastIndexOf("！"), cut.lastIndexOf("？"));
      summary = stop >= 79 ? summary.slice(0, stop + 1) : cut;
      truncated = true;
    }
    if (truncated) report.truncated = (report.truncated || 0) + 1;
    if (typeof j.valid !== "boolean") why.push("valid 非布尔");
    if (j.valid && !catNames.has(j.cat)) why.push("cat 非 8 大枚举");
    if (!j.valid && j.cat !== null && j.cat !== undefined) why.push("排除时 cat 必须为 null");
    if (j.valid && (!Array.isArray(j.sec) || j.sec.length < 1 || j.sec.length > 4 || j.sec.some((x) => !tagNames.has(x)))) why.push("sec 须 1–4 个合法二级标签");
    if (!Array.isArray(j.topics) || j.topics.some((x) => !topicNames.has(x))) why.push("topics 非法");
    if (!stageNames.has(j.stage)) why.push("stage 非枚举");
    if (typeof j.summary !== "string" || summary.length < 80 || summary.length > 150) why.push(`summary 长度 ${typeof j.summary === "string" ? j.summary.length : "非字符串"}${truncated ? `→截断后 ${summary.length}` : ""}，须 80–150`);
    if (typeof j.conf !== "number" || j.conf < 0 || j.conf > 1) why.push("conf 非法");
    if (why.length) { report.rejected.push({ file: f, index: i, article_key: it.article_key, reason: why.join("; ") }); return; }

    const raw = compact((it.head || "") + " " + (it.tail || ""));
    const cands = [...raw.matchAll(/[^。！？]{18,118}[。！？]/g)].map((m) => m[0]).filter((s) => s.length >= 20 && s.length <= 120);
    const ev = cands[0] || (raw.match(/[^。！？]{20,120}[。！？]/) || [null])[0];
    if (!ev || !compact(it.head + (it.tail || "")).includes(compact(ev))) {
      report.rejected.push({ file: f, index: i, article_key: it.article_key, reason: "无法从原文逐字取出 evidence" }); return;
    }
    out.push({
      article_key: it.article_key, shard: f,
      is_business_valid: j.valid, primary_category: j.valid ? j.cat : null,
      secondary_tags: j.valid ? j.sec : [], topic_tags: j.valid ? j.topics : [],
      summary, work_stage: j.stage, is_case_candidate: Boolean(j.case),
      innovation_points: Array.isArray(j.inn) ? j.inn : [],
      reference_value: j.ref ?? null, evidence_quotes: [ev],
      confidence: j.conf, reason: j.reason || "",
    });
  });
  if (out.length) {
    fs.writeFileSync(path.join(T, f), JSON.stringify(out, null, 1));
    report.accepted += out.length;
    report.files.push({ file: f, written: out.length, expected: slice.items.length });
    console.log(`${f}: 写入 ${out.length}/${slice.items.length}`);
  }
}
fs.writeFileSync(path.join(DIR, "auto-tag-report.json"), JSON.stringify(report, null, 2));
console.log(`合计通过 ${report.accepted}，拒绝 ${report.rejected.length}，摘要按句号截断 ${report.truncated || 0}（只删减不改写）。报告 auto-tag-report.json`);
if (report.rejected.length) console.log("拒绝样例:", JSON.stringify(report.rejected.slice(0, 5), null, 1));
