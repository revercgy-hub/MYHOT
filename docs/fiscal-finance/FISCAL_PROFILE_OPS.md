# 财政监管业务画像模块 · 运维与回滚手册

版本：v1｜2026-12-01｜配套文档 `PHASE0_SURVEY_2026-12-01.md`

## 1. 模块边界

原生集成到 MYHOT：`/fiscal` 前端路由 + `/api/fiscal/*` Fastify 接口 + 独立 `fiscal_*` 数据域。
**不写入** `publications` / `analyses` / 精选链路，**不引入新容器、不新增宿主端口、不改反代规则**。
分类由 WorkBuddy 日常 automation 承担（用户 2026-12-01 指示取消 Ollama 分类），不调用项目内部 LLM。

官源口径：**35 家监管局 + 1 个主站转载补充源 = 36 个采集目标**。任务书「36 家」与财政部官方目录不符（`index_2.htm` 404），页面 KPI 分母为 35。

## 2. 文件清单

| 类别 | 路径（相对仓库根） |
|---|---|
| 数据库 | `database/migrations/0040_fiscal_profile.sql`（14 张 `fiscal_*` 表、8 主类、8 预设专题、35 索引） |
| 配置 | `industry/fiscal/sources.json`（36 目标）、`industry/fiscal/taxonomy.json`（分类口径） |
| 提示词 | `industry/prompts/fiscal-profile-tagging.md` |
| 采集 | `scripts/fiscal/fiscal-profile/collect.mjs` |
| 入库/标注 | `scripts/fiscal/fiscal-profile/pipeline.mjs`（import / dump / apply / status） |
| 画像聚合 | `scripts/fiscal/fiscal-profile/compose.mjs` |
| 环境模板 | `scripts/fiscal/fiscal-profile/.env.example` |
| 后端 | `apps/api/src/routes/fiscal.ts`、`packages/backend/src/fiscal/queries.ts`、`apps/api/src/app.ts`（注册） |
| 前端 | `apps/web/app/routes/fiscal.tsx`、`apps/web/app/components/fiscal/*`、`apps/web/app/routes.ts`、`apps/web/app/components/shell/nav.ts` |
| 文档 | `docs/fiscal-finance/PHASE0_SURVEY_2026-12-01.md`、本文件、质量报告 |
| 数据（gitignore） | `.data/fiscal-qa/fiscal-profile/`：corpus / article_sources / errors / run / import.sql / slices / tagged / validation / profiles.* |

## 3. 命令速查（在仓库根执行）

```bash
# 全量回溯 90 天（首次）
node scripts/fiscal/fiscal-profile/collect.mjs --all --days=90 --concurrency=3
# 每日增量（近 7 天回看）
node scripts/fiscal/fiscal-profile/collect.mjs --all --lookback=7 --concurrency=3
# 单局调试
node scripts/fiscal/fiscal-profile/collect.mjs --bureau=beijing --max-pages=2

# 入库（含规则前置过滤；不加 --push 只生成 SQL 供审计）
node scripts/fiscal/fiscal-profile/pipeline.mjs import --push
node scripts/fiscal/fiscal-profile/pipeline.mjs status

# 导出待标注分片 → WorkBuddy 逐篇标注 → 校验写回
node scripts/fiscal/fiscal-profile/pipeline.mjs dump --limit=100
#   （agent 写 .data/fiscal-qa/fiscal-profile/tagged/shard-*.json）
node scripts/fiscal/fiscal-profile/pipeline.mjs apply --push

# 重算局画像与全国概览缓存
node scripts/fiscal/fiscal-profile/compose.mjs --days=90 --push
```

脚本通过系统 OpenSSH 访问 NAS 数据库：`C:/Windows/System32/OpenSSH/ssh.exe -F C:/Users/cnyyc/.ssh/config.txt -o BatchMode=yes fnnas`，
容器内执行 `psql -U "$POSTGRES_USER" -d fiscalhot_staging`。口令由容器内环境变量提供，仓库与脚本均不含凭证。

## 4. 日常调度

| 时间 | 任务 | 说明 |
|---|---|---|
| 07:00（既存） | 财政金融站·部委与地方增量采集 | 主站既有链路，未改动 |
| **08:20（新增）** | **财政监管画像·日常采集与 WorkBuddy 分类** | 增量采集 → 入库 → agent 逐篇标注 → 校验写回 → 重算画像；每次最多 100 篇，逐步消化积压 |
| 09:15（既存） | 新动态识别分析（agent 判定） | 主站既有链路，未改动 |

> 任务书写「每日 07:00 增量」；07:00 已有主站采集 automation，本模块安排在 08:20 承接，避免同一时刻两个任务争用 SSH/数据库。如需严格 07:00，把新增 automation 的 rrule 改为 `FREQ=DAILY;BYHOUR=7;BYMINUTE=0` 即可。

## 5. 部署（会短暂重启 staging web/api，务必先备份）

备份已完成：`/vol2/1000/docker/fiscalhot-staging/backups/20261201-105844/`（代码 tar + `.env` 快照 + pg_dump + compose 两份），
本机另有 `D:\MYHOT\backups\20261201-105844\AIHOT-repo.tar.gz`。

```sh
# 1) 只同步本模块新增/修改的源码文件到 NAS staging 目录（不要覆盖 .env / compose / .data / backups）
#    用 tar 打包下列路径后在 NAS 解包到 /vol2/1000/docker/fiscalhot-staging：
#      database/migrations/0040_fiscal_profile.sql
#      industry/fiscal/  industry/prompts/fiscal-profile-tagging.md
#      scripts/fiscal/fiscal-profile/
#      apps/api/src/app.ts  apps/api/src/routes/fiscal.ts  packages/backend/src/fiscal/
#      apps/web/app/routes.ts  apps/web/app/routes/fiscal.tsx
#      apps/web/app/components/fiscal/  apps/web/app/components/shell/nav.ts
#      docs/fiscal-finance/PHASE0_SURVEY_2026-12-01.md  docs/fiscal-finance/FISCAL_PROFILE_OPS.md

# 2) 迁移（已执行；新环境执行 scripts/migrate.ts 会自动应用 0040）
# 3) 在 NAS 上构建镜像并重启 web/api（保留卷，禁止 down -v）
cd /vol2/1000/docker/fiscalhot-staging
docker compose --project-name fiscalhot-staging --env-file .env \
  -f docker-compose.yml -f docker-compose.nas-staging.yml up -d --build db setup api web

# 4) 验证
curl -s http://192.168.3.100:3221/api/fiscal/overview | head -c 400
curl -s -o /dev/null -w '%{http_code}\n' http://192.168.3.100:3221/fiscal
```

**compose 未改动**：模块复用现有 `web`/`api` 进程，无新服务、无新端口映射。既有 `0.0.0.0:3221` 是历史映射，本次未新增任何暴露面。

### 实际执行记录（2026-12-01 12:10–12:18，已上线）

- 备份标签 `20261201-105844`（代码 tar + `.env` 快照 + pg_dump + compose 两份）。
- 源码打包 13 MB，解包到**新目录** `/vol2/1000/docker/fiscalhot-staging-20261201-121025`；旧目录 `/vol2/1000/docker/fiscalhot-staging` 与旧镜像完整保留，`.env` 从旧目录复制并 `chmod 600`。
- 构建 `aihot-staging:20261201-121025`（4m44s，Dockerfile 内 npm ci + react-router build）；修正 coverage 双口径后增量构建 `aihot-staging:20261201-121025-c2` 并再次切换。
- 切换命令：`DEPLOY_SHA=<tag> docker compose --project-name fiscalhot-staging --env-file <新目录>/.env -f docker-compose.yml -f docker-compose.nas-staging.yml up -d --no-build db setup api web`（保留卷，**未执行** `down -v`）。
- 切换前 web 镜像（回滚锚点）：`aihot-staging:8973827402b621445ea2d0546932da737a6223d6`（`sha256:ee9ead66eb33d557bbc6206c975ed9649b87973a6de15b4049b4f18543ec54ba`）。把 `DEPLOY_SHA` 改回该值重跑 compose 即可一键回退。
- 第三轮运行镜像 `aihot-staging:20261201-121025-c3`（`sha256:53fe8c65499a...`），上一版 `...-c2` 与初版 `...` 均保留，可逐级回退。迁移 `0041` 已登记 `schema_migrations`，setup 容器重启后幂等无副作用。
- 线上地址：`http://192.168.3.100:3221/fiscal`。实测 `/api/health` 200、`/fiscal` 200、6 个 `/api/fiscal/view/*` 全 200、写接口未登录 401、CSV 带 BOM、xlsx 明确 501。
- 修正点：`loadCoverage()` 原先只按「已分类有效文章」算数据起止，会把「未标注」误报成「未采集」；现改为**采集范围取全部 fiscal_articles + 分类范围单独统计**，note 同时给出两段起止。

### 第三轮：展示口径修正（2026-12-01 12:30–，镜像 `aihot-staging:20261201-121025-c3`）

用户验收反馈的 5 项，逐条按真实数据与真实口径处理，未使用任何模拟值：

| # | 反馈 | 处理 |
|---|---|---|
| 1 | 名片墙应反映特色重点业务，不是采集状态/篇数/更新时间 | 新增 `loadBureauHighlights()`（Top2 主类 + Top2 专题 + 1 篇代表事项 + 样本量），卡片只讲业务构成；无有效业务的局不列入并说明原因 |
| 2 | 计划单列市对标无数据 | 根因是 code 不一致：任务书示例 `xm/sz/qd/nb/dl`，库里真实为 `xiamen/shenzhen/qingdao/ningbo/dalian`。`COMPARE_CODES`、前端 `PLAN_CITIES`、`DEFAULT_BUREAU`、view/bureau 默认 code 全部统一为全称；此前默认「厦门」也是 404 空画像，一并修复 |
| 3 | 「已成功采集局数 33」为什么 | **不是采集失败**：35 局 `status` 全 `ok`、36 源全有文章（质量报告「覆盖 35/35 局」）。33 是「有有效业务动态的局数」被错标成采集数；宁波 18 篇、甘肃 7 篇仍在 586 篇待标注队列。KPI 拆成 `collectedBureaus=35` / `profiledBureaus=33` / `pendingBureaus`，页首写明差额原因 |
| 4 | 热点榜「整改问责」是常规动作，去除 | 词表 v1.1 从 `extra_topics` 移除（保留在 `work_stages`）；迁移 `0041_fiscal_topic_fix.sql` 把该标签 `tag_type` 由 `topic` 降为 `secondary`，**69 条历史关联不删除**，所有 `tag_type IN ('topic','custom_topic')` 统计自动排除；0040 种子同步改为 secondary，保证全新库一致 |
| 5 | 热力矩阵过多散乱 | 默认聚焦：按已分类有效业务数降序取 **前 15 局 × 前 5 类重点主类**；`?heat=all` 可展开全量 36×8。矩阵说明补充「未标注文章不计入任何格子，零值不代表未开展该业务」，`/api/fiscal/overview`（任务书端点）仍返回全量矩阵 |

数据层变更只有一条幂等 `UPDATE fiscal_tags`，不动任何文章/标注记录；`typecheck` 全绿后重新打包、增量构建、切换镜像。

### 第四轮：四张画像模板落地（2026-12-01 12:45–13:05，镜像 `aihot-staging:20261201-1250-t9`）

按用户提供的 4 张模板图逐个实现，全部取真实数据，数据不足时给空态与原因，不用模拟值凑图：

| 模板 | 落地位置 | 实现要点 |
|---|---|---|
| 模板三 · 全国监管热点排行榜 | 全国总览 | 序号 01–07、名称、涨幅、`N家`、渐变条形、状态标签（持续热点/快速升温/新兴热点/有所回落）四态由 `HOTSPOT_RULE`（≥8 局、±10%、+30%）推导；点击名称下钻专题追踪 |
| 模板一 · 单局监管局名片 | 单局画像首屏 | 首字色块 + 局名 + 「计划单列市 · 所在时间范围 · 基于 N 篇」；核心业务标签按**局内占比**分档（唯一第一名最大、达其一半为中号、其余常规），二级/专题标签置灰小字；近期业务布局 100% 堆叠条 + 图例百分比；近期重点工作 01–05 编号；特色监管做法取入选案例前 3 |
| 模板二 · 单局雷达画像 | 单局画像 | 自绘 SVG 6 轴（财会监督/政府债务/财政金融/财政运行/绩效管理/预算监管），目标局实线填充 + 对标局橙色虚线；对标局下拉走 URL 参数 `compare`（默认厦门↔深圳），右侧同步给出两局逐类篇数与合计，并注明「雷达只反映形状、绝对值读表」 |
| 模板五 · 业务风向月度演进 | 全国总览 | 自绘 SVG 气泡矩阵，行 = 主类（按窗口总量降序，默认前 6、可展开全部 8），列 = 自然月，气泡面积 ∝ 篇数；首尾非完整月整列淡色底纹标注 |

后端新增 `loadMonthlyTrend()`（`packages/backend/src/fiscal/queries.ts`）按月聚合 8 主类，`/api/fiscal/view/overview` 返回 `trendMonthly{months,partialMonths,categories,series}`；`VIEW_QUERY_KEYS` 增加 `compare` / `axis`。

同时补两道**防止误导的口径闸门**：

- `hotspotComparison`：上期（前 30 天）已分类有效动态 < 5 篇时 `available=false`，涨幅列显示「—」、状态显示「环比不可比」，并在榜下给出具体上期区间与篇数。当前数据上期为 1 篇，故全榜不可比——这是真实状态，不是功能缺失。
- 月度气泡：有数据的自然月 < 2 时，额外提示「趋势暂不可读」，说明原因是历史文章分类未回填，而非「业务只在一个月开展」。
- 雷达：任一方六类合计 < 10 篇时提示样本量偏小，禁止据此判断业务轻重。

## 6. 备份与回滚

数据库热备（一致性）：
```sh
docker exec fiscalhot-staging-db-1 sh -lc 'pg_dump -U "$POSTGRES_USER" -d fiscalhot_staging -Fc' \
  > /vol2/1000/docker/fiscalhot-staging/backups/<YYYYMMDD-HHMMSS>/db.dump
docker exec -i fiscalhot-staging-db-1 pg_restore --list < db.dump   # 校验
```

回滚（保留卷，禁止 `docker compose down -v`）：
```sh
tar xzf /vol2/1000/docker/fiscalhot-staging/backups/20261201-105844/staging-code.tar.gz \
  -C /vol2/1000/docker/fiscalhot-staging
docker exec -i fiscalhot-staging-db-1 pg_restore -U "$POSTGRES_USER" -d fiscalhot_staging \
  --clean --if-exists < /vol2/1000/docker/fiscalhot-staging/backups/20261201-105844/db.dump
# 本机仓库
tar xzf D:/MYHOT/backups/20261201-105844/AIHOT-repo.tar.gz -C D:/AI-work/MYHOT
```
本机仓库备份 SHA256：`7e773241c75e53f6006a76d0dfb3273b482676ef450cee4588b14a58bad92618`。
数据库 dump SHA256：`f699c88ea47d7083184353840b7f648fd5a6e80d1f89d4d00373e69413f00167`（431 TOC entries / 64 表）。

## 7. 验收自测记录

| 验收项 | 实测结果 |
|---|---|
| 迁移可应用且可回滚 | ✅ NAS 隔离库 `fiscalhot_migrate_test_1201` 应用 0040 通过（14 表 / 8 主类 / 8 专题 / 35 索引 / 中文检索自检命中），测试库已删除；staging 已应用并登记 `schema_migrations` |
| 站点配置真实核验 | ✅ 35 局栏目页 2026-12-01 逐局 HTTP 200；主站补充源另列；`fiscal_sources` 落库 36 行 |
| 真实采集 | ✅ 北京 1 页 10 篇 0 失败 0 短正文；全量 `--all --days=90` 结果见质量报告 |
| 三级去重 | ✅ URL 规范化 / 同机构 7 天标题归一 / SimHash 汉明距离 ≤6 跨站转载合并，合并来源写 `fiscal_article_sources` |
| AI 结构化分类 | ✅ 示范 8 篇：8/8 通过校验，evidence 逐字命中率 100%，有效 3 / 排除 7 / 案例 1；校验拒绝路径已实现 |
| 画像与对比口径 | ✅ 35 局画像 + overview_cache 落库；上期未标注时 `comparison.available=false`，不输出「新增/升温」 |
| 数据库原有数据零破坏 | ✅ 应用 0040 前后 `articles=3900`，`publications`/精选链路未写入 |
| 管理接口鉴权 / 导出防注入 / 容器重启 / 降级 | ✅ 4 个管理写接口未登录均 401；CSV 导出 UTF-8 BOM、121 行、公式注入防护已实现，`.xlsx` 明确 501；容器两次重建后 `fiscal_articles=832`、画像与收藏数据零丢失；Ollama 降级不适用（用户取消 Ollama，分类走 WorkBuddy 日常 automation） |
| 前后端联调 | ✅ 前端 6 个视图端点全部指向 `/api/fiscal/view/*`，字段名与 `components/fiscal/types.ts` 对齐；任务书 §5.3 的 12 个旧端点并存可用；Node 24 `npm run typecheck` 全绿 |
| 第三轮展示口径验收（c3） | ✅ `kpi.collectedBureaus=35 / profiledBureaus=33 / pendingBureaus=[甘肃,宁波]`；热力默认 15 局 × 5 类（75 格），`heat=all` 展开 36×8（288 格），任务书 `/api/fiscal/overview` 仍返回全量；热点榜 7 项、无「整改问责」；名片墙 33 张且无采集元字段、含主类/专题/代表事项/样本量；5 市对标真实值（厦门 5 / 深圳 4 / 青岛 3 / 宁波 0 / 大连 4），默认单局为厦门且 `profile` 非空；6 视图 page+api 全 200；写接口未登录仍 401；`fiscal_articles=832`、已分类 120、69 条历史标签关联零丢失；SSR HTML 含新文案、无旧文案 |

### 7.5 第五轮：586 篇积压一次性清零（2026-12-01）

用户要求「剩下 586 篇都跑完」，不再等每日 100 篇配额。

**执行方式**：`dump --limit=1000 --size=25` 一次性导出 586 篇 → 24 片；按片分派子任务逐篇判读，写 `judgements/shard-NNN.json`（精简字段：`valid/cat/sec/topics/stage/summary/case/conf/reason`）；再由 `auto-tag.mjs` 从原文逐字取 evidence 生成 `tagged/`；最后 `pipeline.mjs apply --push` 写库。

- 判读规范统一写成一次性 brief（8 大类二级标签、7 个专题、「整改问责」禁入 topics、summary 80–150 字硬约束），附 node 自检命令，每片必须 `n=items.length / keyMismatch=0 / badSummary=0 / catBad=0` 才算完成。
- 实际结果：**586/586 通过校验，evidence 子串命中率 100%，0 拒绝**；有效 324 / 排除 262。
- 两个子任务因上游流中断返回 error（015、017）：015 文件已写全但 4 条摘要超 150 字，手工压缩后合规；017 完全缺失，重跑补齐。**判读子任务的 error 回执不等于没产出，必须校验文件落盘状态后再决定重跑。**
- 写库后 `pending=0`、`valid=444`、`excluded=388`、`cases=274`，全量 832 篇处理完毕。

**同步修的两处**：

1. **元信息证据**：`auto-tag.mjs` 取 `head` 第一句，有 34 条撞上页面元信息（`2026年11月24日来源：财政部宁波监管局…`）。用一次性后处理脚本从同一 `head/tail` 里重挑业务句替换（不动 summary 与分类），复查后案例卡「原文依据」全部为真实业务表述。**根因在采集层正文清洗未剥离页头日期/来源，后续应在 import 前剥离，而不是在 evidence 层打补丁。**
2. **过期的队列提示**：`loadCoverage()` 原先恒输出「其余文章在 WorkBuddy 标注队列中」，积压清零后变成假话。改为按窗口内 `classification_status='pending'` 实际计数分支：有积压报数量，无积压改为「该窗口内文章已完成 AI 分类」。镜像 `20261201-1340-t10`。

**90 天窗口聚合结果**（`compose --days=90 --push`）：有效 410 篇、覆盖 35/35 局、热点环比闸门恢复可用（上期 114 篇已分类，`available=true`）。专题格局：财政科学管理 32 局（上期 23）、穿透式监管 27（26）、监督协同 23（21）、财会监督 23（13）、AI 赋能监管 15（5）——财会监督与 AI 赋能监管为本期升温最明显的两项。

### 7.6 雷达对标放开为任意监管局（2026-12-01）

原雷达的对比对象被锁死在 5 个计划单列市（`COMPARE_CODES`），想拿厦门比北京、山东比河南都做不到。改为任意局自由对标。

- **后端**：新增 `loadBureauPeer(code, ctx)`（`packages/backend/src/fiscal/queries.ts`），按同一窗口、同一 `classified()` 口径返回该局 8 主类计数。`/api/fiscal/view/bureau` 增加返回 `profile.peer`（`{code,name,total,categories}`）。`compare` 参数不再校验白名单，任意 `bureau_code` 都接受。
- **默认配对**：`compare` 缺省、或与目标局相同时，走「厦门↔深圳、其余局↔厦门」，避免出现自己跟自己比的空雷达。前后端用同一规则，保证下拉显示值与雷达实际数据一致。
- **前端**：对标下拉改为全部监管局（35 家排除当前局 = 34 项），默认值与后端同源。雷达优先用 `profile.peer`，仅当接口没给时才回退到原 `benchmarks` 五市（兼容旧缓存）。
- **过滤项**：`mof-central-supplement`（财政部主站·监管局动态转载补充）是聚合来源、不是一家局，已从对标列表剔除；它是转载集合，拿来当「另一家局」做结构对比会产生伪差异。
- **5 市并列表格保留**：原「计划单列市对比表」按钮与面板不动，那是并列看总量与结构占比的另一个视图；本次只放开雷达的对标对象。
- 验收：`xiamen→ningbo / shandong→henan / xinjiang→hainan` 均返回正确 peer；`shenzhen` 自身对标自身时回退 `xiamen`；非法 code 返回 `peer=null` 并回退五市数据；六视图 page+api 全 200、写接口 401。镜像 `20261201-1425-peer3`。

### 7.7 对标扩展到周趋势与专题分布（2026-12-01）

7.6 只放开了雷达。按周发布趋势与高频专题分布仍是单局口径，同一页面上只有三分之一在对比。本轮把对标口径贯通到三处。

- **后端**：`BureauPeer` 增加 `weekly: number[]` 与 `topTopics: {tag_id,name,count}[]`。周序列直接复用 `queryWeeklyTrend(ctx, [1..8], code)`——与目标局用同一个 `IYYY-"W"IW` 分桶函数和同一窗口，横轴才对得上；专题查询与 `loadBureauProfile` 的 topTopics **逐字相同**（`tag_type IN ('topic','custom_topic')` + `valid()`），否则两边分子不同。
- **接口**：`profile.peer` 多返回 `weekly` / `topTopics`；ETag 前缀维持 `fiscal-view-bureau-${code}-${peerCode}`。
- **前端**：对标下拉从雷达区块提到「单局画像」页头，与局下拉并排，一次切换同时作用于雷达 / 周趋势 / 专题分布。`LineSeries` 新增 `dash`，对标曲线用橙色虚线（不靠颜色单独区分）；图例同步画虚线。专题分布由标签云改为 `TopicCompare`：两局专题取并集、按合计篇数排序取前 12、每行两条 6px 条共用一个归一化基准（两局最大值），数字列给绝对值，桌面两列排布。
- **口径统一**：`RadarPanel` 不再回退 `benchmarks` 五市数据。此前 `compare` 传了不存在的 code 时，雷达会偷偷用深圳对比、而周趋势和专题没有对标，三处打架。现在三处唯一来源是 `profile.peer`，取不到就三处都不显示对比，并在页头下方给出明确提示，下拉如实显示「未知代码：xxx」而不是跳到第一项。
- **空数据提示**：对标局该窗口无已分类动态时，虚线为 0 值线（注明不是数据缺失）；无专题命中时不画橙条并说明原因。
- **顺带修掉的横轴重叠**：`LineChart` 原来「每 step 取一个 + 强制补最后一列」，14 周时 `2026-W48` 与 `2026-W49` 会挤在一起，且末尾标签被 SVG 右边界裁成 `2026-W`。改为从最后一列往前按固定间隔取（最新一期必有标签、间距均匀），首尾标签分别用 `start` / `end` 对齐防裁切。总览页共用同一组件，一并受益。
- 验收：`xiamen→ningbo` 周合计 17 vs 5、专题 6 vs 4；`shandong→henan` 12 vs 14、5 vs 4；`xinjiang→hainan` 17 vs 17、6 vs 6；`shenzhen` 自比回退 `xiamen`；非法 code 三处同时降级并提示；六视图 page+api 全 200、写接口 401；`bureau` 接口 P50 ≈ 12ms。镜像 `20261201-1516-peertrend6`。

### 7.8 专题口径对齐 + 代表案例直达原文（2026-12-01 14:40–15:20）

用户反馈两处：「专题追踪的关键词筛选和底下的代表案例不匹配」「代表案例点进去应该是接原文，却跳到特色案例的筛选，筛选内容是空的」。两处都是真缺陷，根因不同。

- **关键词与代表案例不同源（根因）**：前端 `PRESET_TOPICS` 是**硬编码 4 个专题 + 硬编码关键词**（`财会监督/会计监督/财务监督` 等），而后端代表案例走 `fiscal_tags.rule_expr_json.any`（`会计信息质量/会计师事务所/资产评估/财经纪律/财会监督专项行动`）。页面标题写着 A 组词，列表却是按 B 组词选出来的。另外库里实际有 **7 个**预设专题（多出财政科学管理、穿透式监管、监督协同），前端只画得出 4 个。
  - 后端 `/view/topics` 新增 `active`（当前生效专题的 id/name/keywords/logic），`detail.keywords` 同步返回同一份检索词；`resolveActiveTopic()` 统一解析三种写法（标签 id / 标签名 / 旧短码 acc-debt-fin-ai）。
  - **删掉静默回退**：此前 `topic=debt` 命中不了就 `base = topics[0]`，页面标题一个专题、数据另一个专题。现在命中不了返回 `active=null`、`detail=null`，前端出红条「未找到专题「xxx」…接口不会用其他专题的数据顶替」。
  - 前端 tabs 改为读接口返回的 7 个预设（接口为空时才回退本地兜底定义并明示），关键词 chips 读 `active.keywords` 全量展示，不再截前 4 个。
- **代表案例点进去是空的（根因）**：`CaseBriefLine` 用 `nav.href({view:"cases", q:title})`，但 `href` 会**保留全部现有参数**，于是把专题页的 `topic=acc` 一起带进案例视图；案例视图的专题下拉是中文名，`acc` 匹配不到任何一条 → 0 条。第二个坑：`/view/cases` 默认 `limit=100`，而代表案例那篇在 252 条里排第 248，标题检索只在前端过滤已加载的 100 条，照样空。
  - 卡片改为：**标题 + 「官网原文」直达官网**（原设计要求），另置「案例详情 →」进特色案例；跳转时显式 `topic:null, tag:null, category:null`。
  - `loadCases()` 增加 `CaseFilters.q`，`/view/cases` 透传 `q`，SQL 在 `title / content_text / background / core_practices / reference_value` 上 `ILIKE`（`escapeLike` 转义）。案例视图检索框 400ms 后把 `q` 同步回 URL 触发重新查询，本地过滤保留做即时反馈——两条路径条件相同，不再出现「只在前 100 条里找」。
  - `CasesView` 增加参数卫生：URL 的 `topic` 若不在本视图专题选项内一律丢弃（防其它视图的短码污染出空态）。
- 接口补字段：`detail.representativeCases[]` 与 `profile.selectedCases[]` 都加了 `originalUrl / category / topics`（`loadBureauProfile` 的 cases SQL 增选 `a.canonical_url`），卡片才有原文可跳。
- 验收（镜像 `aihot-staging:20261201-1515-topiccase3`）：`topic=acc/1` → 财会监督 5 词、35 局、6 案例；`topic=5` → 财政科学管理 4 词、36 局；`topic=8` → 监督协同 4 词、26 局；`topic=99` → `active=null` + 页面红条 + 两区块空态；`q=选查改育` 命中第 248 条（total 1）；专题页「案例详情」深链落到 1 条；检索框输入→URL 同步→清空后恢复 20 条首屏；六视图 page+api 全 200、写接口 401。

## 8. 已知限制（如实记录）

- 首版 90 天真实语料 **832 篇**已入库（36 个采集目标全成功、0 采集错误、305 篇转载合并保留全部来源，实际日期 2026-08-04 ~ 2026-11-30）。**832 篇已全部完成 WorkBuddy 标注**（有效业务 444 / 排除 388 / 案例候选 274），`pending=0`、`failed=0`。08:20 automation 继续按 100 篇/轮消化每日新采集文章。
- 本轮 200 篇并行标注中有 134 篇摘要略超 150 字，由 `auto-tag.mjs` 按句号边界**只删减不改写**地截断（记录在 `auto-tag-report.json`）；evidence 由脚本从原文逐字取句，199/199 通过子串校验。
- coverage 双口径：采集范围与 AI 分类范围分开显示，避免把「未标注」误读成「未采集」；当前窗口 90 天因 12-01 当日无新稿，`complete=false` 属真实状态。
- 规则前置只排除高置信党务噪声（≥3 强关键词且无 rescue），其余一律交 WorkBuddy 判定，避免误排。
- 采集失败的站点在 `fiscal_crawl_errors` 与健康矩阵显示具体 HTTP 状态/超时/解析异常，不用历史缓存补足。
- `.xlsx` 导出与部分管理动作（重采/重分类/备份）在 API 层若未实现会返回 501 + 明确说明，不伪造执行结果。
- 旧 staging 目录（2026-10-22 快照）与旧镜像保留作回滚锚点；当前运行目录为 `/vol2/1000/docker/fiscalhot-staging-20261201-121025`。
- 上一轮的「独立旁路原型」（`industry/bureaus/`、`scripts/fiscal/bureau-profile/`、`.data/fiscal-qa/bureau-profile/`）保留作历史样板，不参与正式模块运行；正式模块在 `industry/fiscal/` 与 `scripts/fiscal/fiscal-profile/`。
- 管理动作 `incremental` / `recollect` / `backup` 返回 501 + 明确说明（分别指向 08:20 automation 与运维手册），`retry-failed` / `reclassify` / `articles/:id/classify` 已用真实 SQL 实现。不伪造 `run_id` 或备份路径。
- 热力矩阵默认只展示 15 局 × 5 类重点主类，这是**展示聚焦**不是数据裁剪：`?heat=all` 与任务书 `/api/fiscal/overview` 仍可查全量 36×8。矩阵只统计已分类有效动态，未标注文章不进任何格子，因此零值不等于该局未开展该业务。
- 分类已清零：`profiledBureaus=35`，5 市对标为真实值（厦门 17 / 深圳 11 / 青岛 8 / 宁波 5 / 大连 12）。早期「33 局 / 宁波 0」是积压期的中间态，现已不复存在。
- **案例候选偏宽**：274 条 / 444 篇有效 = 62%，判读时 `is_case_candidate` 放得较松（凡有具体做法即记 true），且 `innovation_points` 全为空。展示层每局限 6 条、案例库分页浏览，因此页面可用；但作为「典型案例」池子偏大，后续宜收紧口径（例如要求正文出现机制性表述且 `innovation_points` 非空）后重判，而不是在展示层硬筛。
- 「整改问责」在词表 v1.1 中只作 `work_stage`，数据库标签已降为 `secondary`；历史 69 条 `fiscal_article_tags` 关联完整保留，仅不参与专题类统计。若未来重建库，0040 种子与 0041 都会得到同一结果。
- **标题里的 `&nbsp;` 未解码**：少数文章标题在源站就是 HTML 实体（如「守好“细、严、准、慎”四字诀&nbsp;确保国有资本收益足额收缴」），采集层原样入库，页面直接显示 `&nbsp;`。属数据清洗层问题，影响全站标题（案例卡片、动态列表都会出现），不宜在展示层逐处 `replace`；应在 import 时统一解码实体，待确认后作为独立一轮处理。
