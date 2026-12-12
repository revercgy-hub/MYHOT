#!/usr/bin/env node
/**
 * L2 · 导入 WorkBuddy 标注结果并逐条校验
 *
 * Usage: node scripts/fiscal/bureau-profile/tag-import.mjs --bureau=beijing
 * 读取 tagged/shard-*.json（每片一个 JSON 数组），校验后幂等写入 tags.jsonl。
 *
 * 关键校验：evidence 必须是该篇正文的连续原句（去空白后子串命中），不命中整条拒绝。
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
const TAGGED_DIR = path.join(DIR, "tagged");
fs.mkdirSync(TAGGED_DIR, { recursive: true });

const taxonomy = JSON.parse(fs.readFileSync(path.join(ROOT, "industry/bureaus/taxonomy.json"), "utf8"));
const DOMAINS = new Set(taxonomy.domains);
const ACTIONS = new Set(taxonomy.actions);
const INTERNAL = new Set(taxonomy.internal_types);
const LAYERS = new Set(Object.keys(taxonomy.layers));
const SIGNAL_KEYS = Object.keys(taxonomy.signals);
const compact = (s) => String(s || "").replace(/\s+/g, "");
const readJsonl = (f) => fs.existsSync(f)
  ? fs.readFileSync(f, "utf8").split("\n").filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean)
  : [];

const corpus = new Map(readJsonl(path.join(DIR, "corpus.jsonl")).map((r) => [r.article_key, r]));
const existing = new Map(readJsonl(path.join(DIR, "tags.jsonl")).map((r) => [r.article_key, r]));
const files = fs.readdirSync(TAGGED_DIR).filter((f) => f.endsWith(".json")).sort();
const rejected = [];
let accepted = 0, seen = 0;

for (const f of files) {
  let rows;
  try { rows = JSON.parse(fs.readFileSync(path.join(TAGGED_DIR, f), "utf8")); }
  catch (e) { console.log(`SKIP ${f}: invalid JSON ${e.message}`); continue; }
  if (!Array.isArray(rows)) { console.log(`SKIP ${f}: not an array`); continue; }
  for (const r of rows) {
    seen++;
    const errs = [];
    const src = corpus.get(r.article_key);
    if (!src) errs.push("unknown article_key");
    if (!LAYERS.has(r.layer)) errs.push(`bad layer: ${r.layer}`);
    if (!Array.isArray(r.domains) || r.domains.length > 3 || r.domains.some((d) => !DOMAINS.has(d))) errs.push("domains not in taxonomy / >3");
    if (!Array.isArray(r.actions) || r.actions.length > 3 || r.actions.some((a) => !ACTIONS.has(a))) errs.push("actions not in taxonomy / >3");
    if (r.layer === "internal") {
      if (!INTERNAL.has(r.internal_type)) errs.push("internal_type not in taxonomy");
      if ((r.domains || []).length || (r.actions || []).length) errs.push("internal must not carry domains/actions");
    } else if (r.internal_type) errs.push("non-internal must not carry internal_type");
    if (!r.gist || compact(r.gist).length > 40) errs.push("gist missing or >40 chars");
    if (!r.evidence) errs.push("evidence missing");
    else if (src && !compact(src.body).includes(compact(r.evidence))) errs.push("evidence is not a verbatim sentence from body");
    if (r.signals && Object.keys(r.signals).some((k) => !SIGNAL_KEYS.includes(k))) errs.push("unknown signal key");
    if (/预计|可能将|显示高度重视|表明重视/.test(String(r.gist) + String(r.evidence))) errs.push("speculative wording");
    if (errs.length) { rejected.push({ file: f, article_key: r.article_key, errors: errs }); continue; }
    existing.set(r.article_key, { ...r, bureau_id: bureauId, tagged_at: new Date().toISOString(), source_file: f });
    accepted++;
  }
}

const all = [...existing.values()];
fs.writeFileSync(path.join(DIR, "tags.jsonl"), all.map((r) => JSON.stringify(r)).join("\n") + (all.length ? "\n" : ""), "utf8");
fs.writeFileSync(path.join(DIR, "rejected.jsonl"), rejected.map((r) => JSON.stringify(r)).join("\n") + (rejected.length ? "\n" : ""), "utf8");
const validation = {
  bureau_id: bureauId, checked_at: new Date().toISOString(),
  shard_files: files.length, rows_seen: seen, accepted, rejected: rejected.length,
  tags_total: all.length,
  evidence_pass_rate: seen ? Number(((seen - rejected.filter((r) => r.errors.some((e) => e.startsWith("evidence"))).length) / seen).toFixed(3)) : null,
};
fs.writeFileSync(path.join(DIR, "validation.json"), JSON.stringify(validation, null, 2), "utf8");
console.log(JSON.stringify(validation, null, 2));
if (rejected.length) {
  console.log("REJECTED SAMPLES:");
  for (const r of rejected.slice(0, 10)) console.log(" ", r.article_key, r.errors.join("; "));
}
