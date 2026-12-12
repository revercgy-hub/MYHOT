# 陕西监管局正文选择器修复（2026-12-02）

## 症状

`fiscal_articles` / `articles` 中，财政部陕西监管局（`mof-shaanxi-supervision-dynamics`）有 12 篇
`body_status='unconfirmed'`、`body_text` 为空，进不了判定与摘要。补抓日志三种原因：

| reason | 篇数 | 含义 |
|---|---|---|
| `short_body_not_allowed` | 4 | 选中容器文本 < `minTextChars` |
| `selector_not_unique` | 2 | 选择器命中 2–3 次 |
| `body_policy_div_blocks_invalid` | 6 | div 块结构校验未通过 |

## 诊断（实页实测，非推断）

原配置 `bodyPolicies: [{ selector: ".my_doccontent .TRS_Editor", minTextChars: 1500, divTextBlocks: true }]`：

1. **选择器不唯一**：部分页面 TRS 编辑器嵌套（外层 4168 字、内层 3444/2720 字），后代选择器命中 2–3 次。
   正确目标是直接子代 `.my_doccontent > .TRS_Editor`（14 篇实测均唯一命中）。
2. **阈值过高**：这 12 篇正文实测 381–1996 字，其中 8 篇为 384–1443 字。1500 的下限把这批**真正文**
   全部拒绝。该下限是 `divTextBlocks` 的护栏常量（`validateBodyPolicies` 硬编码），本意是防止把
   布局 div 误判成正文。
3. **锚点被当导航**：`policyDivTextBlocksAreComplete` 要求容器内 `<a>` 为 0。实测 t20260928_3998176
   的 3 个 `<a>` 是**无 href 的目录锚点**（“一、思想育廉…”），占正文 3.7%，不构成导航风险。

## 改动

**`industry/sources.json`**（陕西一条）——两条互斥策略，按结构分流：

```json
"bodyPolicies": [
  { "selector": ".my_doccontent > .TRS_Editor:has(p)", "minTextChars": 200 },
  { "selector": ".my_doccontent > .TRS_Editor:not(:has(p))", "minTextChars": 300, "divTextBlocks": true }
]
```

含 `<p>` 的页面走结构化路径；纯 div 页面保留 `divTextBlocks` 护栏（≥3 块、每块 ≥40 字、无结构化节点）。

**`packages/backend/src/content/selected-body.ts`** —— 两处收紧/放宽，其余守卫不动：

1. `divTextBlocks` 的文本下限 1500 → 300（注释说明：结构完整性校验 + identity 绑定已足够，1500 只
   在丢弃真实短稿）。
2. div 完整性校验中 `$("a")` → `$("a[href]")`（无 href 的锚点不是导航信号）。

**测试同步**：`tests/selected-body.test.ts`、`tests/regional-bureau-config.test.ts` 按新契约更新；
nav 包裹场景的期望由 `non_article_container` 改为 `selector_missing`（直接子代选择器不再匹配被
`<nav>` 包住的编辑区，拒绝更彻底）。

## 验证

| 项 | 结果 |
|---|---|
| 14 篇实页（12 失败 + 2 已成功对照） | 14/14 提取成功；已成功的 2 篇长度不变（1804/641） |
| 相关单测（6 个文件 60 项） | 54 通过 / 3 预存失败 / 3 跳过；**改动前后失败集合完全相同** |
| 镜像 | `aihot-staging:20261202-sxbody`（`sha256:156093c7…`），node `v24.23.0` |
| pin 链 | `align-pin.sh` 全量对齐 + `--plan-only` PASS |
| 端到端 | `manual-verify-20261202-1010`：51 源 / 50 ok / 0 新增 / COMPLETE（DB 配置与 catalog 断言通过） |

## 结果

| 指标 | 改前 | 改后 |
|---|---|---|
| 陕西监管局 `ok` | 29 | **40** |
| 陕西监管局 `unconfirmed` | 12 | **1** |
| 全库 `unconfirmed` | 208 | **198** |

**仍剩 1 篇**（`t20261010_4002530.htm`）：页面标题已改为「陕西监管局：牢记“国之大者”…」、
`PubDate` 改为 `2026-10-23`，而库内记录是「财政部陕西监管局牢记…」/`2026-10-10`。站点改过标题与
日期，`identity_mismatch` 守卫正确拒绝。**未强行入库**——强行写入等于把可能错配的正文绑到该行。

## 影响面说明

- `divTextBlocks` 在全库仅陕西一个源使用，阈值改动无外溢。
- `a[href]` 改动只在 `divTextBlocks` 路径生效，其他源走 `bodySelector`/结构化策略，不受影响。
- 新增的 11 篇 `processing_state='new'`，将在下一次产出域（判定）时被处理；其中 5 篇为党务/活动
  类（观看庆祝大会、保密宣传月、读书日、恒爱行动、元宵活动），预计在判定环节被 block，属预期。

## 遗留

1. 上述 1 篇 identity 不匹配，需人工确认是站点改版还是错配。
2. 预存测试失败 3 项（非本次引入）：`fiscal-nas-pending-body-batch` 两项
   （`reviewed saved-body metadata`、`hash-bound manifest opt-in`）、`fiscal-nas-pending-body-batch`
   的 GovCN 契约一项（硬编码 catalog 哈希 `27af3250…`，自 R2 改 catalog 后即失效）。
3. 同类「页内锚点」问题可能存在于其他 TRS 站点，若后续出现同类 `div_blocks_invalid`，优先核对是否
   为无 href 锚点。
