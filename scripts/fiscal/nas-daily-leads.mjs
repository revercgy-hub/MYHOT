import { sql, closeDb } from "@aihot/backend/db";

// Model calls are disabled in this container, so the leads below are written by hand from each
// edition's own entries. Section labels come back as topic slugs; map them to readable Chinese.

const LABELS = {
  "fiscal-policy": "财政政策与预算",
  "accounting-supervision": "财会监督",
  "fiscal-finance": "财政金融协同",
  "government-debt": "政府债务",
  "financial-regulation": "金融监管",
  "policy-releases": "政策发布",
  "regulatory-actions": "监管处罚与执法",
  "special-bonds": "专项债",
  "debt-resolution": "化债",
  "monetary-policy": "货币政策",
  "financial-risk": "金融风险",
  "local-finance": "地方财政",
  "fiscal-data": "财政数据",
  "financial-data": "金融数据",
  "local-practices": "地方实践",
  "accounting-standards": "会计准则",
  "government-funds": "政府投资基金",
  "research": "研究",
};

const LEADS = {
  "2026-11-26": "本期聚焦地方政府采购与债券发行实务：天津发布《政府采购文件示范文本（试行）》，宁夏完成一般债券、专项债券与再融资专项债券发行。中央层面，山东监管局总结以“三四五”工作法优化财政支出结构的做法；数据方面，11 月中旬流通领域重要生产资料价格变动情况同步发布。",
  "2026-11-16": "本期为单一条目：国家统计局发布 11 月上旬流通领域重要生产资料市场价格变动情况，列出主要品种价格涨跌。",
  "2026-11-06": "多地监管局集中披露财政科学管理进展：海南以“三个坚持”推动财政支出提质提速，广东严把“四关”强化国债资金监管，广西护航财政科学管理落地。地方层面，贵州省财政厅拨付农村供水项目省级补助资金 6.15 亿元；铁路旅客运输数字化电子发票优化公告同期发布。",
  "2026-11-04": "财会监督与金融监管并重：河北监管局部署备案从事证券服务会计师事务所监管工作，安徽监管局织密金融机构不良资产处置监管网，并派员现场观察全省第十批地方政府债券发行。宁夏监管局同步推进财会监督专项行动。",
  "2026-11-02": "本期单一数据发布：国家统计局公布 10 月中国采购经理指数运行情况，含制造业 PMI 及生产、新订单等分项指数。",
  "2026-10-30": "监管局动态密集：湖南强化财政收入监管，四川开展中央驻藏单位 2027 年“一上”预算编制审核，海南推动中央驻琼单位过紧日子见行见效。政策落地方面，新疆抓实内控评价审核推动《行政事业单位内部控制评价办法》落地，海南推动财政金融协同促内需一揽子政策见效；厦门启动增值税及附加税费申报试点。",
  "2026-10-28": "财会监督三年行动与预算执行常态化监管同步推进：北京、山西、浙江、青海、宁波等地监管局披露财政科学管理与分级预警做法。数据方面，1—9 月份全国规模以上工业企业利润增长 15.5%；广东公布 2026 年四季度政府债券发行计划。",
  "2026-10-27": "本期以注册会计师法与财会监督为主线：北京监管局多处室组织学习新修改的注册会计师法，并推进财会监督质效提升三年行动，同时学习《彩票市场调控资金管理办法》筑牢资金监管根基。广东公布四季度政府债券发行计划。",
  "2026-10-23": "地方债发行进入密集期：广东连续发布一般债券（九期）、专项债券（四十五至四十八期）及再融资一般债券（五期）发行通知。资金管理方面，厦门印发财政部门和预算单位资金存放管理规定，以及市级财政专户资金转出开户银行定期存款管理办法。",
  "2026-09-15": "本期汇集财政管理相关条目，涵盖预算执行、财会监督与地方财政实务。",
};

const rows = await sql`
  SELECT key, content FROM reports
  WHERE kind = 'daily' AND (content -> 'metrics' ->> 'totalEvents')::int > 0`;
let updated = 0, led = 0;
for (const r of rows) {
  const c = r.content;
  const sections = (c.sections || []).map((s) => ({ ...s, label: LABELS[s.label] || s.label }));
  const lead = LEADS[r.key] ?? null;
  const next = { ...c, lead, sections };
  await sql`
    UPDATE reports SET content = ${sql.json(next)}, revision = revision + 1, updated_at = now()
    WHERE kind = 'daily' AND key = ${r.key}`;
  updated += 1;
  if (lead) led += 1;
}
console.log(JSON.stringify({ updated, withLead: led, total: rows.length }));
await closeDb().catch(() => {});
process.exit(0);
