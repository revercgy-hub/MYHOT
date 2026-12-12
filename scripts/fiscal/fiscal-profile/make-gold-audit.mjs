import fs from "node:fs";
const P = ".data/fiscal-qa/fiscal-profile";
const ev = JSON.parse(fs.readFileSync(`${P}/classify/gold-eval.json`, "utf8"));
const gold = JSON.parse(fs.readFileSync(`${P}/gold-judgements.json`, "utf8"));
const name = { central_budget: "中央部门预算", local_fiscal: "地方财政运行", local_debt: "地方政府债务", accounting_supervision: "财会监督", fiscal_financial: "财政金融", policy_funds: "重大政策资金", performance: "预算绩效", other_business: "其他业务", excluded: "非业务（排除）", missing: "—" };
const L = [];
L.push("# 第二轮整改 · 人工金标判定与 rule-v2 对照");
L.push("");
L.push(`抽样方式：按整改前主类分层随机抽样（固定种子 20261201），有效集 60 篇 + 被排除集 15 篇，共 75 篇。`);
L.push("");
L.push("判定规则（逐篇只按这四条判，不逐篇改口径）：");
L.push("");
L.push("1. **业务**＝对被监管对象（预算单位、企业、中介机构、地方财政）实施的审核、检查、核查、调研、监测、评价、整改与政策落实监督。");
L.push("2. **非业务**＝机关自身党建/人事/培训/文体/机关事务/公告，以及对上级会议精神的传达学习（标题出现「组织学习、集体学习、学习贯彻、宣讲、传达」等即归此）。");
L.push("3. 主类按 taxonomy 的 8 类互斥口径；「国有资本收益、服务代表委员、资产盘活、综合调研、财政科学管理」按 taxonomy 归「其他财政监管业务」。");
L.push("4. 标题指向不明但正文以学习/会议为主的，按非业务判。");
L.push("");
L.push("## 汇总");
L.push("");
const gv = ev.rows.filter((r) => r.gold !== "excluded");
const ge = ev.rows.filter((r) => r.gold === "excluded");
const pc = (a, b) => ((a / b) * 100).toFixed(1);
L.push(`| 指标 | 旧标注 | rule-v2 |`);
L.push(`| --- | --- | --- |`);
L.push(`| 全样本 ${ev.sample} 篇 | ${pc(ev.rows.filter((r) => r.old === r.gold).length, ev.rows.length)}% | **${ev.gold_accuracy}%** |`);
L.push(`| 人工判定为业务的 ${gv.length} 篇（8 类判别） | ${pc(gv.filter((r) => r.old === r.gold).length, gv.length)}% | **${ev.gold_valid_accuracy}%** |`);
L.push(`| 人工判定为非业务的 ${ge.length} 篇（非业务识别） | ${pc(ge.filter((r) => r.old === r.gold).length, ge.length)}% | **${ev.gold_excluded_accuracy}%** |`);
L.push("");
L.push(`结论：旧标注在「业务文章怎么分 8 类」上并不差（${pc(gv.filter((r) => r.old === r.gold).length, gv.length)}%），**真正的短板是非业务识别（${pc(ge.filter((r) => r.old === r.gold).length, ge.length)}%）**——党建、集体学习、主题党日、机关事务这些被当成了业务动态，这正是「其他类 23.6%」和「专题泛化」的来源。`);
L.push("");
L.push(`## 逐篇判定`);
L.push("");
L.push(`| # | 标题 | 旧标注 | 人工判定 | rule-v2 | 一致 |`);
L.push(`| --- | --- | --- | --- | --- | --- |`);
for (const r of ev.rows) {
  L.push(`| ${r.idx} | ${(r.title || "").replace(/\|/g, "｜").slice(0, 30)} | ${name[r.old] || r.old} | ${name[r.gold] || r.gold} | ${name[r.pred] || r.pred} | ${r.ok ? "✓" : "✗"} |`);
}
L.push("");
if (ev.errors.length) {
  L.push(`## 未命中逐条说明`);
  L.push("");
  for (const e of ev.errors) {
    L.push(`- **#${e.idx}**「${e.title}」：人工判 ${name[e.gold] || e.gold}，rule-v2 判 ${name[e.pred] || e.pred}。`);
    if (e.gold === "excluded") L.push(`  该文是「组织参加/召开会议」类活动报道，无对被监管对象的监管动作，应为非业务；规则只覆盖了「组织学习/宣讲」，没覆盖「组织参加/工作会议」。`);
    else L.push(`  该文以「护航财政科学管理落地见效」为题、正文为落实举措，业务属性弱、综合性强；规则按正文的财政运行词判为地方财政运行监管，与 taxonomy 的「财政科学管理」归口不一致。`);
  }
  L.push("");
}
L.push(`## 专题口径复核（整改前标签 → rule-v2）`);
L.push("");
const audit = JSON.parse(fs.readFileSync(`${P}/classify/tag-audit.json`, "utf8"));
L.push(`| 专题 | 整改前标签数 | rule-v2 仍成立 | 其中本身是非业务文章 |`);
L.push(`| --- | --- | --- | --- |`);
for (const [k, v] of Object.entries(audit.by)) L.push(`| ${k} | ${v.total} | ${v.keep}（${(v.keep / v.total * 100).toFixed(0)}%） | ${v.excluded} |`);
L.push("");
L.push(`说明：整改前的 AI 专题 35 篇里，只有 7 篇标题含「人工智能/大模型/数智赋能/智能预警/智慧预警/智能化/信息化建设」等强特征，其余靠正文「强化数智赋能」这类套话命中，属泛化误挂。整改后 AI 专题 10 篇，全部标题强特征。`);
L.push("");
fs.writeFileSync("docs/fiscal-finance/R2_GOLD_AUDIT.md", L.join("\n"));
console.log("written", L.length, "lines");
