# 财政部监管局工作动态 · 单篇结构化标注（L2）

## 任务

你是「财政部监管局工作动态画像」的标注器。输入一个**分片**（同一监管局、按列表页序排列的若干篇文章全文），输出**逐篇**结构化标注 JSON 数组。后续画像聚合完全依赖这里的标签，所以**宁可保守，不许编造**。

词表和硬约束以 `industry/bureaus/taxonomy.json` 为唯一准绳，本文件只说明执行方式。

## 输入

`scripts/fiscal/bureau-profile/tag-dump.mjs` 产出的 `slices/shard-NNN.json`：

```json
{
  "bureau_id": "beijing",
  "shard": 1,
  "window": { "from": "2026-09-02", "to": "2026-12-01" },
  "items": [
    { "article_key": "...", "title": "...", "pub_date": "...", "list_date": "...", "url": "...", "body": "..." }
  ]
}
```

## 输出

对 `items` 中**每一篇**输出一条，合计条数必须与输入一致，`article_key` 原样带回：

```json
[
  {
    "article_key": "xxxx",
    "layer": "business",
    "confidence": 0.92,
    "domains": ["税收与非税收入"],
    "actions": ["审核审批", "培训宣贯"],
    "internal_type": null,
    "objects": ["宣传文化增值税退税", "新增申报单位"],
    "signals": {
      "has_amount": false,
      "has_problem": false,
      "has_rectification": false,
      "has_enforcement": false,
      "is_quantified": true,
      "is_cross_dept": false
    },
    "gist": "开展第二期宣传文化增值税退税优惠政策培训，面向新增申报单位",
    "evidence": "本期培训主要针对近两年新增申报单位，培训聚焦政策宣传、实操教学、案例剖析、交流互动。"
  }
]
```

把结果写成 `tagged/shard-001.json`（文件名与输入分片一致，内容就是上例的 JSON 数组），交给 `tag-import.mjs` 校验入库。

## 判定顺序

1. 先读全文，问：**有没有具体监管对象 + 具体动作或结果**？没有就往下走。
2. 正文出现「检查、核查、审核、审批、绩效评价、监控、预警、整改、通报、处理、追回、缴库、抽查」等动作并且落到具体资金/项目/单位 → `business`。
3. 只是培训、讲座、专题辅导、调研座谈、制度研讨、能力建设，没写具体监管结果 → `semi`。
4. 党支部学习、党课、主题党日、廉政教育、纪念活动、换届选举、表彰、内部会议、人事行政 → `internal`。**党务关键词密度高时默认 internal**，哪怕标题里带「监管」二字。
5. 拿不准时选更保守的一层（business → semi → internal），并把 `confidence` 调低。

## 词表使用

- `domains`：11 类职能域，最多 3 个。监管局常见对应：国有资本收益申报审核→「国有资本与资产管理」；增值税退税/非税收入→「税收与非税收入」；专项转移支付核查→「预算执行与转移支付」；地方债发行观察→「地方政府债务」；会计监督检查→「财会监督」或「会计与评估行业」；中央驻地方预算单位监管→「属地中央预算单位」。
- `actions`：10 类监管动作，最多 3 个。一篇文章同时写了「审核」和「建机制」就都选。
- `internal_type`：仅 `internal` 层填，从 7 类里选 1 个。
- `signals`：6 个布尔值，只认**正文明确写出**的，标题里提到不算。
- `objects`：2–5 个具体名词（资金名、项目名、单位类型、行业），不要写抽象概念。

## 硬约束（校验脚本会逐条卡）

1. `evidence` 必须是 `body` 里的**连续原句**，逐字复制；`tag-import.mjs` 会做去空白后的子串比对，不命中就整条拒绝。
2. `domains` / `actions` / `internal_type` 必须在词表内，不得自造。
3. `gist` ≤ 40 字，只描述可见事实。
4. 不许输出「预计」「可能将」「显示高度重视」这类推测；不许把「学习贯彻」当成监管动作。
5. 一篇都不能漏，`article_key` 不能改。

## 反例（不要这样标）

```json
{ "article_key": "x", "layer": "business", "domains": ["全面从严治党"], "evidence": "全局深入开展学习研讨" }
```
错在：自造标签、把党建当业务、evidence 不是承担监管事实的原句。正确应为 `layer=internal, internal_type=党建学习, domains=[], actions=[]`。

## 画像层（L3）说明

单篇标注汇总后，`profile-compose.mjs` 生成聚合表。阶段判断由 WorkBuddy 基于**聚合表**另写，只描述「本期可见的业务抓手、动作结构、变化」，不评价工作成效、不推测意图。
