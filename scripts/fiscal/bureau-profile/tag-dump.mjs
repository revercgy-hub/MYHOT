#!/usr/bin/env node
/**
 * L2 · 导出待标注分片（供 WorkBuddy 逐片分析）
 *
 * Usage: node scripts/fiscal/bureau-profile/tag-dump.mjs --bureau=beijing --days=90 --size=25
 * 产物: .data/fiscal-qa/bureau-profile/<bureau>/slices/shard-NNN.json + manifest.json
 *
 * 只导出窗口内、正文 ok、尚未标注的文章。重复运行幂等。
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
const DAYS = Number(args.days || 90);
const SIZE = Number(args.size || 25);
const AS_OF = String(args["as-of"] || new Date().toISOString().slice(0, 10));
const OUT = args.out ? path.resolve(String(args.out)) : path.join(ROOT, ".data/fiscal-qa/bureau-profile");
const DIR = path.join(OUT, bureauId);
const SLICES = path.join(DIR, "slices");
fs.mkdirSync(SLICES, { recursive: true });

const readJsonl = (f) => fs.existsSync(f)
  ? fs.readFileSync(f, "utf8").split("\n").filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean)
  : [];

const corpus = readJsonl(path.join(DIR, "corpus.jsonl"));
const tagged = new Set(readJsonl(path.join(DIR, "tags.jsonl")).map((r) => r.article_key));
const cutoff = new Date(Date.parse(AS_OF) - DAYS * 86400000).toISOString().slice(0, 10);
const prevCutoff = new Date(Date.parse(AS_OF) - 2 * DAYS * 86400000).toISOString().slice(0, 10);

const dateOf = (r) => {
  const d = (r.pub_date || "").slice(0, 10) || r.list_date;
  if (/^20\d{2}-\d{2}-\d{2}$/.test(d || "")) return d;
  const t = String(r.url_token || "");
  return /^20\d{6}$/.test(t) ? `${t.slice(0, 4)}-${t.slice(4, 6)}-${t.slice(6, 8)}` : null;
};

const inWindow = corpus.filter((r) => {
  const d = dateOf(r);
  return d && d >= cutoff && d <= AS_OF && r.body_status === "ok" && !tagged.has(r.article_key);
}).sort((a, b) => (dateOf(b) || "").localeCompare(dateOf(a) || ""));

// 清空旧分片，避免残留导致重复标注
for (const f of fs.readdirSync(SLICES)) if (f.endsWith(".json")) fs.unlinkSync(path.join(SLICES, f));

let shard = 0;
for (let i = 0; i < inWindow.length; i += SIZE) {
  shard++;
  const items = inWindow.slice(i, i + SIZE).map((r) => ({
    article_key: r.article_key, title: r.title,
    pub_date: r.pub_date, list_date: r.list_date, url: r.url, body: r.body,
  }));
  const name = `shard-${String(shard).padStart(3, "0")}.json`;
  fs.writeFileSync(path.join(SLICES, name), JSON.stringify({
    bureau_id: bureauId, shard, window: { from: cutoff, to: AS_OF, days: DAYS }, items,
  }, null, 2), "utf8");
}

const manifest = {
  bureau_id: bureauId, generated_at: new Date().toISOString(),
  window: { from: cutoff, to: AS_OF, days: DAYS },
  previous_window: { from: prevCutoff, to: cutoff },
  corpus_total: corpus.length,
  tagged_total: tagged.size,
  pending_in_window: inWindow.length,
  shards: shard, shard_size: SIZE,
  prompt: "industry/prompts/bureau-profile.md",
  taxonomy: "industry/bureaus/taxonomy.json",
  output_dir: "tagged/",
};
fs.writeFileSync(path.join(DIR, "manifest.json"), JSON.stringify(manifest, null, 2), "utf8");
console.log(JSON.stringify(manifest, null, 2));
