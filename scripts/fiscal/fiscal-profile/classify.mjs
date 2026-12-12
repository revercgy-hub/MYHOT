#!/usr/bin/env node
/**
 * rule-v2 判定器：把语料按 8 大主类 + 7 专题 + 工作性质 判定，产出可核验的判定证据。
 *
 *   node scripts/fiscal/fiscal-profile/classify.mjs --mode=calibrate
 *      用库内已有 agent 标注（793 篇）做一致性校准，输出混淆矩阵与分歧样本，不写库。
 *   node scripts/fiscal/fiscal-profile/classify.mjs --mode=apply [--scope=all|other|pending] [--push]
 *      生成 fiscal_articles / fiscal_article_tags 的更新 SQL；加 --push 才写库。
 *
 * 设计约束（对应第二轮整改任务书 P0-4）：
 *   1. 非业务内容（党建/人事/培训/公告）必须判为 excluded，不能计入「其他财政监管业务」；
 *   2. 「其他」是残差类，只有在正文确实没有 7 类强特征时才成立，且必须进复核队列；
 *   3. 专题命中要求正文有对应实质内容，避免「数智赋能」这类泛化词把非 AI 文章打成 AI 专题；
 *   4. 每条判定都要留下命中词，供人工复核逐条对照。
 */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const DIR = path.join(ROOT, ".data/fiscal-qa/fiscal-profile");
const OUT = path.join(DIR, "classify");
const TAX = JSON.parse(fs.readFileSync(path.join(ROOT, "industry/fiscal/taxonomy.json"), "utf8"));
const LEX = JSON.parse(fs.readFileSync(path.join(ROOT, "industry/fiscal/lexicon.json"), "utf8"));
const CMD = process.argv[2] || "--mode=calibrate";
const ARGS = Object.fromEntries(process.argv.slice(2).map((a) => { const m = /^--([^=]+)(?:=(.*))?$/.exec(a); return m ? [m[1], m[2] ?? "true"] : [a, "true"]; }));

const SSH = process.env.MYHOT_NAS_SSH || "C:/Windows/System32/OpenSSH/ssh.exe";
const SSH_CONFIG = process.env.MYHOT_NAS_SSH_CONFIG || path.join(os.homedir(), ".ssh/config.txt");
const HOST = process.env.MYHOT_NAS_HOST || "fnnas";
const DBC = process.env.MYHOT_NAS_DB_CONTAINER || "fiscalhot-staging-db-1";
const DBN = process.env.MYHOT_NAS_DB || "fiscalhot_staging";
const REMOTE_PSQL = `docker exec -i ${DBC} sh -lc 'psql -U "$POSTGRES_USER" -d ${DBN} -At -v ON_ERROR_STOP=1 -f -'`;
/**
 * 两种 SQL 通道，与 pipeline.mjs 保持一致：
 *  - 默认（本机开发）：SSH 到 NAS，再 docker exec 进 db 容器跑 psql。
 *  - MYHOT_PSQL_URL=<postgres url>：本进程所在主机直连 psql（NAS 每日链在容器内用这个）。
 * 两条通道都用 `-At -v ON_ERROR_STOP=1 -f -`，输出格式一致。
 */
const PSQL_URL = process.env.MYHOT_PSQL_URL || "";
const PSQL_ARGS = PSQL_URL ? [PSQL_URL, "-At", "-v", "ON_ERROR_STOP=1", "-f", "-"] : null;

const q = (v) => v === null || v === undefined ? "NULL" : `'${String(v).replace(/\u0000/g, "").replace(/'/g, "''")}'`;
const jb = (v) => `${q(JSON.stringify(v ?? []))}::jsonb`;
const countOf = (hay, needle) => { let n = 0, i = 0; while ((i = hay.indexOf(needle, i)) !== -1) { n++; i += needle.length; } return n; };

function psql(sqlText, label) {
  const viaUrl = Boolean(PSQL_ARGS);
  const r = spawnSync(viaUrl ? "psql" : SSH,
    viaUrl ? PSQL_ARGS : ["-F", SSH_CONFIG, "-o", "BatchMode=yes", HOST, REMOTE_PSQL], {
      input: sqlText, encoding: "utf8", maxBuffer: 256 * 1024 * 1024, timeout: 300000,
    });
  if (r.error) throw new Error(`${viaUrl ? "psql" : "SSH"} 失败: ${r.error.message}`);
  if (r.status !== 0) throw new Error(`psql 失败(${label || "query"}): ${(r.stderr || r.stdout || "").slice(-1500)}`);
  return r.stdout;
}

/* ---------------- 语料 ---------------- */
function loadCorpus() {
  const lines = fs.readFileSync(path.join(DIR, "corpus.jsonl"), "utf8").split("\n").filter(Boolean);
  const map = new Map();
  for (const l of lines) {
    try { const r = JSON.parse(l); map.set(r.id, r); } catch { /* skip */ }
  }
  return map;
}

/* ---------------- 判定核心 ---------------- */
function scoreCategories(title, body) {
  const rows = [];
  for (const [code, def] of Object.entries(LEX.categories)) {
    let score = 0;
    const hit = [];
    for (const [kw, w] of def.keywords) {
      const t = countOf(title, kw);
      const b = countOf(body, kw);
      if (!t && !b) continue;
      const part = (t ? w * 2.5 : 0) + w * Math.min(b, 3);
      score += part;
      if (part > 0) hit.push({ kw, w, t, b, part: Number(part.toFixed(1)) });
    }
    hit.sort((a, b) => b.part - a.part);
    rows.push({ code, score: Number(score.toFixed(1)), hits: hit.slice(0, 6), titleHit: hit.some((h) => h.t > 0) });
  }
  rows.sort((a, b) => b.score - a.score);
  return rows;
}

function pickTags(code, title, body) {
  const def = LEX.categories[code];
  if (!def || !def.tags) return [];
  const scored = [];
  for (const [tag, kws] of Object.entries(def.tags)) {
    let s = 0;
    for (const kw of kws) {
      const t = countOf(title, kw);
      const b = countOf(body, kw);
      s += (t ? 3 : 0) + Math.min(b, 3);
    }
    if (s > 0) scored.push([tag, s]);
  }
  scored.sort((a, b) => b[1] - a[1]);
  return scored.slice(0, 2).map(([t]) => t);
}

function scoreTopics(title, body) {
  const out = [];
  for (const [name, def] of Object.entries(LEX.topics)) {
    if (name.startsWith("$")) continue;
    // 强特征门槛：标题命中强词，或正文强词累计≥2 次（单次提及多半是套话，v1.1 泛化主因）
    const strongTitle = (def.strong || []).filter((k) => title.includes(k));
    let strongBody = 0;
    for (const k of def.strong || []) strongBody += Math.min(countOf(body, k), 3);
    if (!strongTitle.length && strongBody < 2) continue;
    if (def.require_title && !strongTitle.length) continue;
    const strongHit = strongTitle.length ? strongTitle : (def.strong || []).filter((k) => body.includes(k));
    let s = 0; const kw = [];
    for (const [k, w] of def.keywords) {
      const t = countOf(title, k);
      const b = countOf(body, k);
      if (!t && !b) continue;
      s += (t ? w * 2.5 : 0) + w * Math.min(b, 3);
      kw.push(k);
    }
    if (s >= (def.min_score || 3)) out.push({ name, score: Number(s.toFixed(1)), kw: kw.slice(0, 5), strong: strongHit.slice(0, 3) });
  }
  out.sort((a, b) => b.score - a.score);
  return out.slice(0, 3);
}

function scoreNature(title, body) {
  let best = { name: "其他", score: 0 };
  for (const [name, kws] of Object.entries(LEX.work_natures)) {
    let s = 0;
    for (const [k, w] of kws) {
      const t = countOf(title, k);
      const b = countOf(body, k);
      if (!t && !b) continue;
      s += (t ? w * 2.5 : 0) + w * Math.min(b, 2);
    }
    if (s > best.score) best = { name, score: Number(s.toFixed(1)) };
  }
  return best;
}

function noiseSignal(title, cats) {
  const N = LEX.noise;
  const always = [];
  for (const [group, kws] of Object.entries(N.always)) {
    const hit = kws.filter((k) => title.includes(k));
    if (hit.length) always.push({ group, hit });
  }
  if (always.length) return { level: "always", detail: always.flatMap((a) => a.hit), group: always[0].group };

  // weak：标题无强业务词时才排除（w>=3 的业务词出现在标题，说明文章有实质监管内容）
  const strongInTitle = cats.some((c) => c.titleHit && c.hits.some((h) => h.t > 0 && h.w >= N.strong_business_weight));
  const weak = [];
  for (const [group, kws] of Object.entries(N.weak)) {
    const hit = kws.filter((k) => title.includes(k));
    if (hit.length) weak.push({ group, hit });
  }
  if (weak.length && !strongInTitle) return { level: "weak", detail: weak.flatMap((w) => w.hit), group: weak[0].group };
  return { level: null, detail: [] };
}

function classify(rec) {
  const title = rec.title || "";
  const body = rec.content_text || "";
  const cats = scoreCategories(title, body);
  const s1 = cats[0], s2 = cats[1];
  const noise = noiseSignal(title, cats);
  const cfg = LEX.confidence;

  // 1) 非业务判定：活动/学习/机关事务/党建人事类，不计入 8 大类，也不进案例库
  if (noise.level) {
    return {
      decision: "excluded",
      reason: `${noise.level === "always" ? "标题即非业务活动" : "标题为党建/人事类且无强业务词"}（${noise.group}：${noise.detail.slice(0, 4).join("/")}）`,
      top: s1.code, s1: s1.score, s2: s2.score, cats, topics: [], nature: { name: "其他", score: 0 },
      confidence: 0.9, queued: false,
    };
  }

  // 2) 主类：s1 < 2 视为残差
  const code = s1.score >= 2 ? s1.code : "other_business";
  const topScore = s1.score >= 2 ? s1.score : s1.score;
  const base = cfg.base + cfg.span * (topScore / (topScore + s2.score + 1));
  let confidence = Math.min(cfg.cap, Math.max(cfg.floor, Number(base.toFixed(3))));
  if (code === "other_business") confidence = Math.min(confidence, 0.5);
  if (topScore < 4) confidence = Math.min(confidence, 0.54);

  return {
    decision: "business",
    code,
    tags: pickTags(code, title, body),
    topics: scoreTopics(title, body),
    nature: scoreNature(title, body),
    confidence,
    queued: confidence < cfg.review_threshold,
    s1: s1.score, s2: s2.score, cats,
  };
}

/* ---------------- calibrate ---------------- */
function cmdCalibrate() {
  const corpus = loadCorpus();
  const dbLabels = JSON.parse(psql(
    `SELECT coalesce(json_agg(x),'[]'::json) FROM (
       SELECT a.id, c.code AS cat, a.is_business_valid AS valid, a.confidence,
              coalesce((SELECT string_agg(t.name,'|' ORDER BY t.name) FROM fiscal_article_tags at JOIN fiscal_tags t ON t.id=at.tag_id
                        WHERE at.article_id=a.id AND t.tag_type='topic'),'') AS topics
       FROM fiscal_articles a LEFT JOIN fiscal_categories c ON c.id=a.primary_category_id
       WHERE a.classification_status IN ('done','excluded')) x;`, "labels").trim() || "[]");
  const labelBy = new Map(dbLabels.map((r) => [r.id, r]));

  const confusion = {};
  const topicsAgree = { hit: 0, total: 0 };
  const diverge = [];
  let agree = 0, compared = 0, agreeValid = 0, comparedValid = 0;
  for (const [id, rec] of corpus) {
    const lab = labelBy.get(id);
    if (!lab) continue;
    const r = classify(rec);
    const pred = r.decision === "excluded" ? "excluded" : r.code;
    const real = lab.valid === false ? "excluded" : lab.cat;
    compared++;
    const same = pred === real;
    if (same) agree++;
    key(confusion, real, pred, same);
    if (lab.valid !== false) { comparedValid++; if (pred === real) agreeValid++; }
    if (!same) diverge.push({ id, bureau: rec.bureau_code, title: rec.title.slice(0, 56), real, pred, s1: r.s1, s2: r.s2, conf: r.confidence });
    if (lab.valid !== false && lab.topics) {
      const predTopics = r.decision === "excluded" ? [] : r.topics.map((t) => t.name);
      const realT = lab.topics.split("|").filter(Boolean);
      for (const t of realT) { topicsAgree.total++; if (predTopics.includes(t)) topicsAgree.hit++; }
    }
  }
  const out = {
    checked_at: new Date().toISOString(),
    lexicon_version: LEX.version,
    corpus: corpus.size,
    compared,
    category_accuracy: Number((agree / compared * 100).toFixed(1)),
    valid_only_accuracy: comparedValid ? Number((agreeValid / comparedValid * 100).toFixed(1)) : null,
    topic_recall: topicsAgree.total ? Number((topicsAgree.hit / topicsAgree.total * 100).toFixed(1)) : null,
    confusion,
    diverge_count: diverge.length,
    diverge_sample: diverge.slice(0, 60),
  };
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, "calibration.json"), JSON.stringify(out, null, 2));
  console.log(`校准：对比 ${compared} 篇，主类一致 ${agree}（${out.category_accuracy}%），仅有效集 ${out.valid_only_accuracy}%，专题召回 ${out.topic_recall}%`);
  console.log("混淆矩阵：");
  for (const [k, v] of Object.entries(confusion)) {
    const [real, pred] = k.split("→");
    if (v < 2) continue;
    console.log(`  ${real.padEnd(24)} → ${pred.padEnd(24)} ${v}`);
  }
  console.log(`分歧 ${diverge.length} 条，样例见 ${path.join(OUT, "calibration.json")}`);
}

function key(obj, real, pred, same) {
  const k = `${real || "null"}→${pred}`;
  obj[k] = (obj[k] || 0) + 1;
  return same;
}

/* ---------------- eval: 与人工金标逐条对照 ---------------- */
function cmdEval() {
  const gold = JSON.parse(fs.readFileSync(path.join(DIR, "gold-judgements.json"), "utf8"));
  const corpus = loadCorpus();
  const rows = [];
  for (const g of gold) {
    const rec = corpus.get(g.id);
    if (!rec) { rows.push({ ...g, pred: "missing", ok: false }); continue; }
    const r = classify(rec);
    const pred = r.decision === "excluded" ? "excluded" : r.code;
    rows.push({ idx: g.idx, id: g.id, title: g.title.slice(0, 40), old: g.old, gold: g.gold, pred, ok: pred === g.gold, conf: r.confidence, s1: r.s1, s2: r.s2 });
  }
  const ok = rows.filter((r) => r.ok).length;
  const validGold = rows.filter((r) => r.gold !== "excluded");
  const okValid = validGold.filter((r) => r.ok).length;
  const exGold = rows.filter((r) => r.gold === "excluded");
  const okEx = exGold.filter((r) => r.ok).length;
  const oldOk = rows.filter((r) => r.old === r.gold).length;
  const out = {
    checked_at: new Date().toISOString(), lexicon_version: LEX.version, sample: rows.length,
    gold_accuracy: Number((ok / rows.length * 100).toFixed(1)),
    gold_valid_accuracy: Number((okValid / validGold.length * 100).toFixed(1)),
    gold_excluded_accuracy: Number((okEx / exGold.length * 100).toFixed(1)),
    old_label_accuracy: Number((oldOk / rows.length * 100).toFixed(1)),
    errors: rows.filter((r) => !r.ok),
    rows,
  };
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, "gold-eval.json"), JSON.stringify(out, null, 2));
  console.log(`人工金标 ${rows.length} 篇：rule-v2 全样本 ${out.gold_accuracy}%（有效集 ${out.gold_valid_accuracy}%，排除集 ${out.gold_excluded_accuracy}%），旧标注 ${out.old_label_accuracy}%`);
  for (const e of out.errors) console.log(`  ✗ #${String(e.idx).padStart(2)} 金标 ${e.gold.padEnd(22)} 判定 ${String(e.pred).padEnd(22)} ${e.title}`);
}

/* ---------------- tag-audit: 现有专题标签 vs rule-v2 判定 ---------------- */
function cmdTagAudit() {
  const dbRows = JSON.parse(psql(
    `SELECT coalesce(json_agg(x),'[]'::json) FROM (
       SELECT a.id, a.title, t.name AS topic FROM fiscal_articles a
       JOIN fiscal_article_tags at ON at.article_id=a.id
       JOIN fiscal_tags t ON t.id=at.tag_id AND t.tag_type='topic') x;`, "tagaudit").trim() || "[]");
  const corpus = loadCorpus();
  const rows = [];
  for (const r of dbRows) {
    const rec = corpus.get(r.id);
    if (!rec) continue;
    const v = classify(rec);
    const predTopics = v.decision === "excluded" ? [] : v.topics.map((x) => x.name);
    rows.push({ id: r.id, topic: r.topic, title: r.title.slice(0, 46), decision: v.decision, keep: predTopics.includes(r.topic), pred: predTopics });
  }
  const by = {};
  for (const r of rows) {
    by[r.topic] ||= { total: 0, keep: 0, excluded: 0 };
    by[r.topic].total++;
    if (r.keep) by[r.topic].keep++;
    if (r.decision === "excluded") by[r.topic].excluded++;
  }
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, "tag-audit.json"), JSON.stringify({ checked_at: new Date().toISOString(), by, rows }, null, 2));
  console.log("现有专题标签 · rule-v2 复核：");
  for (const [k, v] of Object.entries(by)) {
    console.log(`  ${k.padEnd(22)} 现有 ${String(v.total).padStart(3)} 篇 → 仍成立 ${String(v.keep).padStart(3)}（${(v.keep / v.total * 100).toFixed(0)}%），其中非业务文章 ${v.excluded}`);
  }
  const drop = rows.filter((r) => !r.keep && r.decision !== "excluded");
  console.log(`\n专题被撤销但仍是业务文章的 ${drop.length} 篇：`);
  for (const r of drop.slice(0, 40)) console.log(`  [${r.topic}] ${r.title}`);
}

/* ---------------- apply ---------------- */
function cmdApply() {
  const corpus = loadCorpus();
  const scope = ARGS.scope || "all";
  const where = scope === "other"
    ? `AND c.code='other_business' AND a.is_business_valid IS TRUE`
    : scope === "pending" ? `AND a.classification_status='pending'` : "";
  const target = JSON.parse(psql(
    `SELECT coalesce(json_agg(x),'[]'::json) FROM (
       SELECT a.id, a.title FROM fiscal_articles a LEFT JOIN fiscal_categories c ON c.id=a.primary_category_id
       WHERE a.manual_override = false ${where}) x;`, "target").trim() || "[]");
  if (!target.length) { console.log("没有需要判定的行"); return; }

  const missing = [];
  const sql = ["BEGIN;"];
  const stats = { total: 0, excluded: 0, business: 0, queued: 0, other: 0, byCode: {} };
  for (const t of target) {
    const rec = corpus.get(t.id);
    if (!rec) { missing.push(t.id); continue; }
    const r = classify(rec);
    stats.total++;
    if (r.decision === "excluded") {
      stats.excluded++;
      sql.push(`UPDATE fiscal_articles SET is_business_valid=false, primary_category_id=NULL,
        classification_status='excluded', confidence=${r.confidence}, work_nature=NULL,
        review_status='none', review_reason=${q(r.reason)}, model_version='rule-v2', prompt_version=${q(LEX.version)},
        classified_at=now(), rule_hints_json=coalesce(rule_hints_json,'{}'::jsonb) || ${jb({ rule_v2: { decision: "excluded", reason: r.reason } })}
        WHERE id=${q(t.id)} AND manual_override=false;`);
      sql.push(`DELETE FROM fiscal_article_tags WHERE article_id=${q(t.id)} AND source IN ('rule','ai');`);
      continue;
    }
    stats.business++;
    if (r.code === "other_business") stats.other++;
    if (r.queued) stats.queued++;
    stats.byCode[r.code] = (stats.byCode[r.code] || 0) + 1;
    sql.push(`UPDATE fiscal_articles SET is_business_valid=true,
      primary_category_id=(SELECT id FROM fiscal_categories WHERE code=${q(r.code)}),
      classification_status='done', confidence=${r.confidence}, work_nature=${q(r.nature.name)},
      review_status=${r.queued ? "'queued'" : "'none'"}, review_reason=${r.queued ? q(`低置信 ${r.confidence}，待复核`) : "NULL"},
      model_version='rule-v2', prompt_version=${q(LEX.version)}, classified_at=now(),
      rule_hints_json=coalesce(rule_hints_json,'{}'::jsonb) || ${jb({
        rule_v2: {
          category: r.code, s1: r.s1, s2: r.s2,
          hits: (r.cats.find((c) => c.code === r.code) || {}).hits || [],
          secondary_tags: r.tags, topics: r.topics.map((x) => x.name), nature: r.nature.name,
        },
      })}
      WHERE id=${q(t.id)} AND manual_override=false;`);
    sql.push(`DELETE FROM fiscal_article_tags WHERE article_id=${q(t.id)} AND source IN ('rule','ai');`);
    for (const tp of r.topics) {
      sql.push(`INSERT INTO fiscal_article_tags (article_id,tag_id,source,evidence_quotes,confidence,decided_by)
        SELECT ${q(t.id)}, id, 'rule', ${jb(tp.kw)}, ${Math.min(0.95, 0.55 + tp.score / 40).toFixed(3)}, 'rule-v2'
        FROM fiscal_tags WHERE tag_type='topic' AND name=${q(tp.name)}
        ON CONFLICT DO NOTHING;`);
    }
    sql.push(`UPDATE fiscal_classification_jobs SET status='done', model_name='rule-v2', updated_at=now()
      WHERE article_id=${q(t.id)} AND status <> 'done';`);
  }
  sql.push("COMMIT;");
  fs.mkdirSync(OUT, { recursive: true });
  const file = path.join(OUT, `apply-${scope}.sql`);
  fs.writeFileSync(file, sql.join("\n"));
  const report = { checked_at: new Date().toISOString(), scope, ...stats, missing_in_corpus: missing.length, sql: file };
  fs.writeFileSync(path.join(OUT, `apply-${scope}-report.json`), JSON.stringify(report, null, 2));
  console.log(`判定 ${stats.total} 篇：业务 ${stats.business}（其他类 ${stats.other}），非业务 ${stats.excluded}，进复核队列 ${stats.queued}`);
  console.log("主类分布：", JSON.stringify(stats.byCode));
  if (missing.length) console.log(`警告：${missing.length} 篇在 corpus.jsonl 中找不到正文，已跳过`);
  console.log(`SQL → ${file}`);
  if (ARGS.push) { const res = psql(sql.join("\n"), "apply"); console.log("写库完成:", res.trim().split("\n").slice(-2).join(" | ")); }
  else console.log("（未加 --push，仅生成 SQL）");
}

if (ARGS.mode === "apply") cmdApply();
else if (ARGS.mode === "eval") cmdEval();
else if (ARGS.mode === "tag-audit") cmdTagAudit();
else cmdCalibrate();
