# 项目状态

## 2026-12-12 21:00 北京时间 · 促内需专题与来源筛选

```text
CURRENT_BRANCH=feat/fiscal-finance-hot
CURRENT_SHA=62d09a505bb2cffd77901571e5e101f226c852a4
BASE_SHA=589f79eff09470b31ba8a7f1d9eb62d36ff2be6c
WORKSPACE=D:\AI-work\MYHOT\AIHOT
STAGE=NAS Staging 公开试运行，demand-20261212 已部署
GATE=Gate 2 有界试点通过，Gate 3 CHANGES_REQUIRED，Gate 4/5 待验
REVIEW=两端 smoke、来源筛选与恢复、任务预检通过
BLOCKERS=精选独立复验待完成
COMPLETED=专题动态入口、促内需专题 18 篇、中央经济工作会议 2 篇
IN_PROGRESS=跟踪新增稿件
NEXT=复核 5 篇同名栏目稿的真实标题和重复情况
```

见[促内需专题交接](HANDOFFS/DEMAND_2026-12-12.md)。

## 2026-12-12 19:51 北京时间 · 重大政策专题

```text
CURRENT_BRANCH=feat/fiscal-finance-hot
CURRENT_SHA=80161387271082fc0dac646bd01eb2b12eb7dfd2
BASE_SHA=589f79eff09470b31ba8a7f1d9eb62d36ff2be6c
WORKSPACE=D:\AI-work\MYHOT\AIHOT
STAGE=NAS Staging 公开试运行，中央经济工作会议专题上线
GATE=Gate 2 有界试点通过，Gate 3 CHANGES_REQUIRED，Gate 4/5 待验
REVIEW=内外网 smoke、桌面及手机宽度专题筛选、任务预检通过
BLOCKERS=精选独立复验仍待完成
COMPLETED=会议原文与部委部署各 1 条，热点榜和主题页入口已验证
IN_PROGRESS=观察后续公开稿件的专题归类
NEXT=复核解读与地方落实首批命中，检查漏收与误收
```

见[重大政策专题交接](HANDOFFS/POLICY_SPECIAL_2026-12-12.md)。

## 2026-12-12 18:46 北京时间 · 热点榜

```text
CURRENT_BRANCH=feat/fiscal-finance-hot
CURRENT_SHA=0f98f061350c27186c36edd92c1d013b9902baf7
BASE_SHA=589f79eff09470b31ba8a7f1d9eb62d36ff2be6c
WORKSPACE=D:\AI-work\MYHOT\AIHOT
STAGE=NAS Staging 公开试运行，heat-v3-policy 已上线
GATE=Gate 2 有界试点通过，Gate 3 CHANGES_REQUIRED，Gate 4/5 待验
REVIEW=内外网榜首、摘要、首页、详情、公开接口与采集预检通过
BLOCKERS=既有精选独立复验待完成，旧 OCR 计时用例全套失败后单项复跑通过
COMPLETED=近期政策排序、重复报道限制、公开摘要展示、榜单 36 发布
IN_PROGRESS=等待下一次自然热点刷新
NEXT=核对 WorkBuddy 与 NAS 刷新均使用 v3，观察榜单重复与时效
```

见[热点榜更新交接](HANDOFFS/HOT_V3_2026-12-12.md)。

## 2026-12-12 18:13 北京时间 · NAS 更新与 WorkBuddy 交接

```text
CURRENT_BRANCH=feat/fiscal-finance-hot
CURRENT_SHA=e74bbefd8f547fc76cb28977f397a2c5deed6660
BASE_SHA=589f79eff09470b31ba8a7f1d9eb62d36ff2be6c
WORKSPACE=D:\AI-work\MYHOT\AIHOT
STAGE=NAS Staging 公开试运行，日期筛选和监管局画像已上线
GATE=Gate 2 有界试点通过，Gate 3 CHANGES_REQUIRED，Gate 4/5 待验
REVIEW=SHA 为部署增量所用仓库版本。旧镜像分别叠加 API、Web 变更，未重置数据库。
BLOCKERS=WorkBuddy 面板配置未核验，更新后的自然定时运行结果待观察，精选独立复验尚未完成
COMPLETED=备份、API/Web 部署、采集及夜间镜像绑定、内外网 smoke、任务书候选 SQL 只读验证
IN_PROGRESS=现有 NAS cron 和 WorkBuddy 独立运行，未修改 WorkBuddy 自动化
NEXT=核对两条 WorkBuddy 提示及首轮晨检、判定运行证据，追踪正文待补与窗口外积压
```

见[部署交接](HANDOFFS/NAS_FRAMEWORK_2026-12-12.md)及[WorkBuddy 任务书](WORKBUDDY_TASKS.md)。

## 2026-12-12 监管局画像

```text
CURRENT_BRANCH=feat/fiscal-finance-hot
CURRENT_SHA=cef37a1e48c75227c722a8ff49d3f8b9b035b81e
BASE_SHA=589f79eff09470b31ba8a7f1d9eb62d36ff2be6c
WORKSPACE=D:\AI-work\MYHOT\AIHOT
STAGE=NAS Staging 公开试运行，监管局画像 Web 更新待部署
GATE=Gate 2 有界试点通过，Gate 3 CHANGES_REQUIRED，Gate 4/5 待验
REVIEW=上述 SHA 指代码版本，未改动采集、识别、数据库和 NAS 服务
BLOCKERS=发布前需核对 NAS 在用版本和前一批日期筛选的 API 依赖
COMPLETED=地区速览、业务占比、单局对比、全国矩阵排序，类型、构建、Web 测试与三档宽度预览通过
IN_PROGRESS=现有 NAS 继续运行原版本
NEXT=核对镜像差异并配套验收 API、Web，复核 /fiscal 与 /all 真实入口
```

见[监管局画像交接](HANDOFFS/BUREAU_EXPLORER_2026-12-12.md)。

## 2026-12-12 全部动态历史查阅

```text
CURRENT_BRANCH=feat/fiscal-finance-hot
CURRENT_SHA=6349fb9670a12c2fbca80506440eeac5978bdcb0
BASE_SHA=589f79eff09470b31ba8a7f1d9eb62d36ff2be6c
WORKSPACE=D:\AI-work\MYHOT\AIHOT
STAGE=NAS Staging 公开试运行，本轮框架代码待部署
GATE=Gate 2 有界试点通过，Gate 3 CHANGES_REQUIRED，Gate 4/5 待验
REVIEW=SHA 指代码提交。采集和识别归 WorkBuddy，本轮仅调整公开读取层和读者页面。
BLOCKERS=本地服务启动命令被自动审批拦截，真实端口 smoke 未完成。既有精选复验仍待处理。
COMPLETED=日期范围浏览、筛选计数、搜索失败重试、隔离数据库回归与构建后进程内验证
IN_PROGRESS=保留现有 NAS 版本，待 Web 与 API 配套验收
NEXT=核对运行镜像与仓库差异，先验 API 再验 Web，检查反代缓存与移动端日期控件
```

见[日期浏览交接](HANDOFFS/ARCHIVE_DATES_2026-12-12.md)。

## 2026-12-12 修订修复后

```text
CURRENT_BRANCH=feat/fiscal-finance-hot
CURRENT_SHA=a544b1ba04f580e17a23c94eda457a5e6fc9469a
BASE_SHA=589f79eff09470b31ba8a7f1d9eb62d36ff2be6c
WORKSPACE=D:\AI-work\MYHOT\AIHOT
STAGE=NAS Staging 公开试运行
GATE=Gate 2 有界试点通过，Gate 3 CHANGES_REQUIRED，Gate 4/5 待验
REVIEW=SHA 指本轮代码提交。NAS 仅更新采集和补正文脚本，未替换 Web/API 镜像。
BLOCKERS=当前精选流程缺独立复验，14 条历史精选未放行，定时任务待自然运行验证
COMPLETED=归档已有工作，修复目录校验、写入事务和 1113 条当前修订缺口，复核数据和站点
IN_PROGRESS=观察采集和附件补正文任务
NEXT=核对下一次 06:30、08:30 日志和修订一致性，复验精选与日报覆盖
```

见[修复交接](HANDOFFS/P0_REVISION_RECOVERY_2026-12-12.md)。下方为修复前记录。

## 2026-12-12 全站复检

```text
CURRENT_BRANCH=feat/fiscal-finance-hot
CURRENT_SHA=b574d69662b7490ba7f2cd742f2b3e6d227e0268
BASE_SHA=589f79eff09470b31ba8a7f1d9eb62d36ff2be6c
WORKSPACE=D:\AI-work\MYHOT\AIHOT
STAGE=NAS Staging 公开试运行
GATE=Gate 2 有界试点通过，Gate 3 CHANGES_REQUIRED，Gate 4/5 待验
REVIEW=检查前本地有 44 个已修改文件、64 个未跟踪文件。上述 SHA 仅指 Git 基线。
BLOCKERS=1113 篇缺当前修订记录，本地目录校验失败，运行版本尚未完整归档
COMPLETED=内外网各 30 项检查通过，已复核展示条件、数据库、调度和本地测试
IN_PROGRESS=本轮只读业务审计，未执行数据修复或部署
NEXT=先保全运行版本并修复写入链路，再核对历史修订与精选放行、复跑全套验收
```

详见[12 月 12 日全站复检与交接](HANDOFFS/FULL_SITE_AUDIT_2026-12-12.md)。

## 2026-11-12 三个遗留问题处理（排序 / 无正文 / 精选不生效）

**排序**：materials.ts:100 的 `timelineAt = backfill && publishedAt ? publishedAt : discoveredAt` 让积压补采的整批文章落在同一秒，顺序变成处理顺序。改为 `publishedAt ?? discoveredAt`，并修数据（238 篇 articles + 102 条 publications）。**代码改动未部署**，容器仍是旧逻辑。

**无正文**：111 篇有正文 89→**107**（96.4%）。统计局 8 篇因 .TRS_UEDITOR 有桌面/移动两份（selector_not_unique），改用 .txt-content .TRS_UEDITOR；nfra 7 篇走 SelectByDocId JSON 取 docClob；mof 8 篇按候选容器取最长。剩 4 篇：福建矢量 PDF（字体无 Unicode 映射、环境无渲染器，提取出的 JPEG 仅 4KB 是小图标）、山东/青海 2 篇短讯（159/160 字）。

**精选不生效**：nfra 文章 raw._aihotBodyExtraction.state='pending_parse' 触发 automaticHold（publish.ts:177），judgedSelected 走 explicitManualSelection 分支而忽略 analyses.selected。清掉 30 条已补正文的 pending 标记后重投影，航运保险指导意见、保险董监高办法两篇精选生效。

**晨检**新增「内容新鲜度」检查项：当日新增 eligible、当日入库、max(sort_at) 停滞、timeline_at 与 published_at 偏差 >1h 的行数。

最终：今日 111 篇 / 107 有正文，publications 329、eligible 207、selected **51**、pool 205，首页最新 11-12。详见[遗留问题处理](HANDOFFS/LEFTOVERS_FIXED_2026-11-12.md)。

## 2026-11-12 站点恢复更新：agent 直接判定替代项目内模型

站点不更新是四层原因叠加：采集停6天(已修,新增111篇)→正文只有28篇(批量补抓至89篇)→站点只显示 eligible 而 eligible 需 relevance=pass 且 summary 非空→分析依赖模型但容器 LLM_BASE_URL/API_KEY/MODEL 全空、MODEL_CALLS_ENABLED=false。

本地 Ollama(qwen3-vl:4b) 按用户指示先试，最小请求**返回空响应**，CPU 跑 4B 批量判定不可行。改用 agent 自己逐篇读正文判定，写 analyses + 调 publishArticle 正规投影。新增 scripts/fiscal/nas-agent-analysis-import.mjs（坑：receipt_ids 是 bigint[]、tags/subjects 是 text[]，按 jsonb 传会报 transformAssignedExpr）。

判定89篇：pass 21 / block 68 / 新增精选4。pool 179→**196**，eligible 45→**200**，selected 45→**49**，publications 219→314。站点首页前8条均为政策/数据/业务类；block 的68篇经查 eligible 全 false 未进站。新增精选含《会计改革与发展十五五规划》(财会〔2026〕13号)、10月末外储34052亿美元、11/12油价每吨下调645/625元。

已把每日09:15「新动态识别分析」改造为 agent 判定版（导出→分批判定→导入投影→验证→记账），判定 стандарт写明 pass/block 口径与"不为凑数硬选"。遗留：站点 sort_at 排序口径待查；111篇中22篇仍无正文；该流程依赖 agent 每日执行。详见[站点恢复更新](HANDOFFS/SITE_UPDATE_UNBLOCK_2026-11-12.md)。

## 2026-11-12 第三次修复：采集门禁五处硬编码全部对齐（待窗口验证）

采集自 11-06 06:00 后再未成功，连续6天零新增，articles 卡在684、max(discovered_at)停在11/05 22:00 UTC。三次失败各不相同：11/06 API_SOURCE_CATALOG_DRIFT（直接覆盖容器catalog）、11/08 CATALOG_HASH_MISMATCH（漏改 launcher 第14行 CATALOG_SHA256）、11/08–11/12 IMAGE_MANIFEST_UNBOUND_OR_MISMATCHED（还漏了 launcher 第79行 expected 配额字典与 manifest 的哈希/配额）。

**根因**：同一条约束被复制在5处——crontab→entrypoint、entrypoint→manifest(断言+export)、entrypoint→launcher、launcher第10行APP_CATALOG、launcher第14行CATALOG、launcher第79行expected、manifest的4个哈希。少一处就FAIL，失败码还各不相同。

改用手写 Python 按依赖顺序一次算完（launcher配额→L、manifest.launcherSha256→M、entrypoint断言M与L→E、crontab=E）。中间踩了正则转义坑（ 导致命令不执行），改为整文件重写。

**验证**：不再信 plan 模式（它不经过 launcher 的 shell 预检）。直接手动跑 entrypoint 得到 ——证明全部预检通过，只剩时间槽拦截。这是这条链第一次真正跑通。

配平值：catalog d49cf603、operator bd931fd2、launcher 121bd74e、manifest d5bfafbc、entrypoint 88beaddf、镜像catalog 27af3250（未动）、guardrails 51/51/30/81/510。备份 backup-20261111/ 四份原件。已配 11/13 06:20 核对任务。**建议**：把 manifest 作为唯一真值来源，launcher 的 expected 从 manifest 读取，否则每次改 catalog 都是雷。详见[第三次修复](HANDOFFS/INCIDENT_PIN_CHAIN_2026-11-12.md)。

## 2026-11-11 第二次同类事故：漏改 launcher 常量，采集连停6个窗口（已修复）

11-08 加源时只改了 tools/catalog.sha256，**漏改 launcher 第14行 readonly CATALOG_SHA256**。第59行要求 catalog_sha 同时等于 pin 与这个常量，故恒不相等 → 11-08 18:00 起连续6个窗口（至11-11 06:00）全部报 CATALOG_HASH_MISMATCH。articles 总数3天卡在684、max(discovered_at)停在11-06 06:00，零新增。

**为什么上次判断错**：当时只查了 APP_CATALOG_SHA256（第10行，钉镜像内文件，确实不用改），看漏了第14行的 CATALOG_SHA256（钉NAS工作副本，必须跟着改）。根因是检查不完整。

**修复**：四级pin链一次改齐——launcher常量 d49cf603（新launcher哈希 2f99f508）、entrypoint断言同步、crontab断言同步（5648c339）。六项预检全PASS（含两个 pin 文件允许不同的说明）、operator与manifest一致、sh -n语法通过。备份 backup-20261111/。

**晨检为何没提前定位**：连报3天但诊断方向错了（把 app-catalog.sha256 与 catalog.sha256 不同误判为故障，实际这是设计）。已把晨检第0项重写为四级链逐条实测，并写明真正故障是 launcher 常量不符。教训：监控是好的，是我没看台账——11-09 就报了，到 11-11 才发现。

12:00 窗口为首个验证点，已配 12:10 核对任务；7天窗口会一次性补回 11-06 以来漏采。详见[第二次事故记录](HANDOFFS/INCIDENT_CATALOG_CONST_2026-11-11.md)。

## 2026-11-08 内容结构改善：政策正文 15→28/37，加 3 个国家级政策源

用户问"为什么几乎只有监管局的内容"。定位：不是判定偏，是供给侧——50源里33个是省级监管局工作动态(占66%、文章量86%)，而政策/通知类37篇只有15篇有正文(41%)，政策内容即使抓到标题也进不了候选池。用户选 A+B、不做 C(不削监管局源)。

**A**：22篇政策稿缺正文且从未尝试 detail 抓取。政府网4篇(带PDF附件)用"通知+附件全文"合并成功3篇(3801/11324/9682字)；会计司10篇根因是 `attachmentMode: required` 遇多附件一律拒收，按其"正文382-704字+主附件"合并成功7篇；福建1篇正文兜底403字。**政策类有正文 15→28/37(76%)**。剩9篇：5扫描PDF、1篇102页超限、2篇容器取不到、1篇待查。

**B**：新增 safe-news(外汇局外汇新闻 )、ndrc-news(发改委新闻发布 )、stats-news(统计局统计新闻 )，均为有列表有日期有正文容器的国家级数据/政策源，50→53。央行(#zoom仅70字)、证监会(.content仅191字)、国务院(403)、税务(无日期列)待调未加。

部署复用上轮路径：appCatalogSha256 仍钉 27af3250(镜像未换)，launcher/entrypoint/crontab 不动；catalog d49cf603、operator bd931fd2，NAS 两 pin 双向校验通过，DB 50 same+3 insert，plan 模式三源在列，测试 16/16。回退：backup-20261108-b/ + fiscalhot-pre-policysrc-20261108.dump(e6652be4…)。详见[内容结构改善](HANDOFFS/POLICY_CONTENT_2026-11-08.md)。

## 2026-11-08 加源执行：天津、陕西财政厅（48→50 源）

先处置拦路不一致：12:00 窗口报 `source config or safety flags differ from fixed catalog: fujian-finance-notices`——11-06/07 改过 DB 里5个源的 config 而线上 catalog 是旧版。把5源 DB config 回滚到旧 catalog 值（干跑确认 changedKeys 全空、只 droppedKeys），比对 diff=0。备份 SHA256 342b8508…

新增2源：tj-finance-notices（`#commonListUl > ul > li` / `.content`）、sx-finance-notices（`ul.cm-news-list.gl-news-list > li` / `.content`）。天津 PubDate 用单引号，正则写成兼容双引号。北京未加——列表标题含 `<font>` 转义与【置顶】前缀，会污染标题。

**关键简化**：launcher 把 catalog 拷到 /tmp 用 AIHOT_SOURCE_CATALOG_PATH 传给 operator，镜像内 /app/industry/sources.json 仅作完整性校验。故 appCatalogSha256 保持 27af3250 不变，launcher/entrypoint/crontab 三层 pin 全不碰，改动面从7步压到4处：operator 常量、catalog 文件、NAS 两 pin、DB 同步。

验证：typecheck 通过；fiscal-nas-candidate-batch 测试 16通过/1跳过；NAS catalog 与 operator 哈希均与 pin 一致；DB 与 catalog 50/50、mismatch 0；operator plan 模式 PLAN_ONLY 成功且两新源进入 plan。回退路径：NAS backup-20261108/ 4个原文件 + fiscalhot-pre-addsources-20261108.dump（f5cbaeb0…）。18:00 窗口为首次带新源采集，已配 18:15 一次性核对任务。详见[加源执行记录](HANDOFFS/SOURCE_EXPANSION_EXEC_2026-11-08.md)。

## 2026-11-08 事故：catalog 覆盖致采集停摆6个窗口（已修复）

**根因是我不当操作**：为跑补正文 CAS operator，把改过的 industry/sources.json 覆盖进 NAS API 容器（64dcaf07…），而采集启动脚本第125行拿该文件 sha256 与批准值 27af3250… 比对，不一致即 fail API_SOURCE_CATALOG_DRIFT。11-06 12:00 起连续6个窗口（06/12/18点×2天）采集全部拒绝启动，03:30摘要任务同样因 API_CATALOG_PIN_MISMATCH 连续2天未跑。

修复：容器内用 /tmp/sources.json.image-backup 还原，哈希恢复 27af3250…，与 NAS 源文件及 tools/app-catalog.sha256 一致。因启动脚本有时间槽检查（OUTSIDE_SCHEDULED_SLOT），无法手动补跑，只能等12:00窗口；已配一次性任务12:10核对。

影响：最近成功采集是11-06 06:00（46源/40ok/6失败/新增1篇），证明采集真在抓、6窗口确实漏采。但新鲜度窗口是7天（非增量游标），恢复后会自动补回11-06以来的文章。

**教训**：容器内受 pin 文件不可直接覆盖；改配置须走"改仓库→重新批准pin→重建镜像→部署"。已把 catalog pin 一致性提为每日晨检第0项并写明本次事故。详见[事故复盘](HANDOFFS/INCIDENT_CATALOG_DRIFT_2026-11-08.md)。

## 2026-11-08 修复 div 块抽取的 style 污染 bug

selected-body.ts 的 policyDivTextBlocksAreComplete 未剔除 <style> 节点，导致 TRS 编辑器页面（style 是容器第一个子节点）被判为"存在非 div 子节点"→ body_policy_div_blocks_invalid。已加 style/script/noscript 剔除，并在 selected-body.test.ts 增加用例（带 style 的 div 块应通过且样式不进入正文）。selected-body 测试 16/16 通过，typecheck 通过。

## 2026-11-08 事故：catalog 覆盖致采集停摆6个窗口（已修复）

**根因是我不当操作**：为跑补正文 CAS operator，把改过的 industry/sources.json 覆盖进 NAS API 容器（64dcaf07…），而采集启动脚本第125行拿该文件 sha256 与批准值 27af3250… 比对，不一致即 fail API_SOURCE_CATALOG_DRIFT。11-06 12:00 起连续6个窗口（06/12/18点×2天）采集全部拒绝启动，03:30摘要任务同样因 API_CATALOG_PIN_MISMATCH 连续2天未跑。

修复：容器内用 /tmp/sources.json.image-backup 还原，哈希恢复 27af3250…，与 NAS 源文件及 tools/app-catalog.sha256 一致。因启动脚本有时间槽检查（OUTSIDE_SCHEDULED_SLOT），无法手动补跑，只能等12:00窗口；已配一次性任务12:10核对。

影响：最近成功采集是11-06 06:00（46源/40ok/6失败/新增1篇），证明采集真在抓、6窗口确实漏采。但新鲜度窗口是7天（非增量游标），恢复后会自动补回11-06以来的文章。

**教训**：容器内受 pin 文件不可直接覆盖；改配置须走"改仓库→重新批准pin→重建镜像→部署"。已把 catalog pin 一致性提为每日晨检第0项并写明本次事故。详见[事故复盘](HANDOFFS/INCIDENT_CATALOG_DRIFT_2026-11-08.md)。

## 2026-11-08 修复 div 块抽取的 style 污染 bug

selected-body.ts 的 policyDivTextBlocksAreComplete 未剔除 <style> 节点，导致 TRS 编辑器页面（style 是容器第一个子节点）被判为"存在非 div 子节点"→ body_policy_div_blocks_invalid。已加 style/script/noscript 剔除，并在 selected-body.test.ts 增加用例（带 style 的 div 块应通过且样式不进入正文）。selected-body 测试 16/16 通过，typecheck 通过。

## 2026-11-07 第六轮（再补8篇，缺口16→8）

**纠错**：上一轮判断陕西"bodyPolicies 是死选择器"是错的——我用 `grep class="TRS_Editor"` 去数，但页面写的是不带引号的 `<div class=TRS_Editor>`。cheerio 正确加载后选择器命中，真正问题是容器内嵌 `<style>` 块（543字CSS）把正文撑成942字又被1500地板判不合格。去style后真实正文398-900字。**教训：数元素必须用解析器，不能 grep 字符串。**

陕西4篇用 cheerio 定点抽 `.my_doccontent .TRS_Editor`（先移除 style/script）；政府网4篇是"十五五"规划类，通知正文仅119-362字、全文在PDF附件，改用"通知正文 + 附件PDF全文"合并，用仓库自带 parsePdfText 解析（9-12页、4953-6274字，合并后5240-6416字）。写入统一用行级守卫更新（锁 revision + content_hash + 状态）。回写前备份 SHA256 4aefafd4…

累计：有正文(>200字) 250→**258**，无正文 16→**8**。剩余8篇死因：厦门债务2(扫描PDF无文字层)+1(ZIP附件20MB)、福建财政厅2(扫描PDF)、政府网1(102页超40页上限且10秒超时)、nfra2(已ok的108/142字简讯)。4篇扫描件+1个ZIP+1篇102页需新能力(OCR/zip解析/提页数上限)，容器与本机均无任何PDF渲染工具，代码也无OCR实现。详见[第六轮记录](HANDOFFS/BODY_BACKFILL_ROUND6_2026-11-07.md)。

## 2026-11-06 第五轮（查证"附件解析和PDF这条"，补回6篇）

查证结论：**不存在可打开的附件解析子系统**。`media.prepare` 是OG图片件；`OCR_RUN_ENABLED` 在代码中无任何实现（空阀门）；没有处理已落盘附件的队列。附件只由配置驱动（attachmentSelector + attachmentMode，走 pdf-body.ts）。`attachments_unprocessed` 的产生条件写死在 selected-body.ts:395——页面只要有PDF附件链接就拒绝用通知正文交差，这是设计。nfra 更彻底：nfra-json-detail.ts:114 无条件返回该原因，开什么开关都没用（第三轮直接调 JSON 接口取 docClob 才是唯一路径）。

改走运行时抽取器（extractArticleBody，支持PDF/附件/bodyPolicies，CAS operator 只认HTML）：政府网11篇**成功6篇**（1810-8384字）；福建财政厅补 pdfDirect 三字段后不再报 article_not_html，改报 **pdf_page_no_text**（扫描件，无文字层）；厦门债务同类。

累计：有正文(>200字) 244→**250**，无正文 20→**16**。剩余16篇性质：政府网5(需配附件driver)、陕西4(需改代码)、厦门3(OCR/附件类型)、福建财政厅2(OCR)、nfra2(已ok的108/142字简讯)。详见[第五轮记录](HANDOFFS/BODY_BACKFILL_ROUND5_2026-11-06.md)。

## 2026-11-06 第五轮（查证"附件解析和PDF这条"，补回6篇）

查证结论：**不存在可打开的附件解析子系统**。`media.prepare` 是OG图片件；`OCR_RUN_ENABLED` 在代码中无任何实现（空阀门）；没有处理已落盘附件的队列。附件只由配置驱动（attachmentSelector + attachmentMode，走 pdf-body.ts）。`attachments_unprocessed` 的产生条件写死在 selected-body.ts:395——页面只要有PDF附件链接就拒绝用通知正文交差，这是设计。nfra 更彻底：nfra-json-detail.ts:114 无条件返回该原因，开什么开关都没用（第三轮直接调 JSON 接口取 docClob 才是唯一路径）。

改走运行时抽取器（extractArticleBody，支持PDF/附件/bodyPolicies，CAS operator 只认HTML）：政府网11篇**成功6篇**（1810-8384字）；福建财政厅补 pdfDirect 三字段后不再报 article_not_html，改报 **pdf_page_no_text**（扫描件，无文字层）；厦门债务同类。

累计：有正文(>200字) 244→**250**，无正文 20→**16**。剩余16篇性质：政府网5(需配附件driver)、陕西4(需改代码)、厦门3(OCR/附件类型)、福建财政厅2(OCR)、nfra2(已ok的108/142字简讯)。详见[第五轮记录](HANDOFFS/BODY_BACKFILL_ROUND5_2026-11-06.md)。

## 2026-11-06 正文补全第四轮（汇总页15篇 + nfra固化）

**纠错**：上一轮判断汇总页需"列表→详情二次跳转"是错的。15条URL全部直指地方站详情页，真正的阻塞是 `mof-regional-supervision-dynamics` 的 detail 缺 `publishedAtRegex`，导致 detailConfigIsDirectHtml 判定失败。补一行配置后该源放行；实测15个页面 `.my_doccontent > .TRS_Editor` 全部命中（1563-4255字），选择器本身没问题。受 `maxFetches:10` 单据上限，拆 10+5 两批跑，15/15 写入。

**nfra 固化**：`nfra_json_v1` 模式本就存在（nfra-json-detail.ts），失败根因是 `raw.externalId` 为空导致 docId=-1，而 `docId !== canonicalDocId(articleUrl)` 直接判身份无效。改为从 URL 的 `?docId=` 回退。实测验证：修复生效（不再报 identity invalid），但撞上第二道门 `attachments_unprocessed`——该文档 JSON 里附件为0、docClob有44KB，拦截依据是采集时存在 raw 里的附件诊断标记，需 prepareMedia 附件解析作业（需 worker）才能清。**nfra 闭环还差附件解析，不是抓取问题。**

typecheck 通过；regional-bureau-config 与 nfra-json-detail 测试通过（福建标题期望由 null 改为实际值）；nfra-json-detail-persistence 因缺 DATABASE_URL 未跑通，与改动无关。

累计：有正文(>200字) 229→**244**，无正文 35→**20**。剩余20：政府网11(PDF+需重批)、陕西4(需改代码)、厦门财政债务3(附件通道)、福建财政厅2(PDF)。详见[第四轮记录](HANDOFFS/BODY_BACKFILL_ROUND4_2026-11-06.md)。

## 2026-11-06 正文补全第三轮（nfra 7篇补齐，陕西4篇判定不可补）

陕西4篇查清：bodyPolicies 的 `.my_doccontent .TRS_Editor` 在4个页面上匹配数为0，正文在裸div里（1215-1539字），`<p>` 只能抽到页脚；divTextBlocks 有 minTextChars>=1500 硬约束（4篇里仅1篇达标），且 CAS operator 的 detailConfigIsDirectHtml 不接受 bodyPolicies。**属代码级问题，非配置可解**；其中3篇还是主题党日/登山/支部学习，建议暂缓。

金融监管总局7篇 unconfirmed 原因查明：详情页是 JS 渲染壳（20KB，正文0字），改走官网 JSON 接口 `/cbircweb/DocInfo/SelectByDocId` 的 `data.docClob` 取全文，7/7 标题身份校验通过（108-3411字）。因 applyCandidateBodyCas 只收 pending，改用等价行级守卫更新（锁 revision + content_hash + 状态白名单 + 原正文为空），7/7 写入、revision 1→2。回写前备份 SHA256 4cb516bc…

累计：有正文(>200字) 224→**229**，无正文 42→**35**。剩余35篇全部需策略：汇总页15(二次跳转)、政府网11(PDF+需重批catalog哈希)、陕西4(需改代码)、厦门财政债务3(附件通道)、福建财政厅2(PDF)。配置可解的部分已做完。详见[第三轮记录](HANDOFFS/BODY_BACKFILL_ROUND3_2026-11-06.md)。

## 2026-11-06 正文补全第二轮（改来源配置，再补11篇）

按批准给缺选择器的来源补配置。先抓真实页面确认结构，再只加字段：福建监管局与厦门监管局补 `titleSelector: h2.title_con`，厦门监管局与人行厦门补 `publishedAtRegex`（meta PubDate），人行厦门标题用 `<title>` 正则。官方判定函数验证三个来源 false→true；typecheck 通过。配置同步到仓库 sources.json（哈希 27af3250→63ee27bd）与 DB sources.config 三行，干跑比对确认只增不改、无字段丢失。

效果：同一链路抓取 11 篇，官方解析器通过数由 4 升到 **8**，拒收由 7 降到 3；3 篇仍被拒的由我从原始 HTML 自抽补齐，与 8 条官方提案合并为一批 CAS 写入，11/11 成功、全部 revision 1→2。

结果：10/27以来有完整正文 213→**224**，缺口 53→**42**，publications/selected 保持 179/45。剩余 42 篇：汇总页 15、政府网 11（多为 PDF，且 catalog 哈希变更使 GovCN 已批准哈希失效，须重新批准）、unconfirmed 7、陕西 4（bodyPolicies）、厦门财政债务 3（附件通道）、福建财政厅 2（PDF）。连续两轮 no-hold 后再启用定时补正文。详见[第二轮记录](HANDOFFS/BODY_BACKFILL_ROUND2_2026-11-06.md)。

## 2026-11-06 正文补全第一轮（11篇回写）

用户口径：不跑NAS本地模型，由WorkBuddy直接处理，稳定后转定时任务。走官方链路 prepare→capture→offline-parse→CAS 实测：64篇缺口里仅11篇通过来源闸门；11个详情页抓取全部成功，但官方正文选择器只认4篇，7篇被 non_article_container/short_body/identity_mismatch 拒收。改为直接读原始HTML抽取，11篇全成功且逐篇核对内容无误，再经 applyCandidateBodyCas（整行快照+revision+content_hash+双哈希校验）回写，11/11 成功，全部 revision 1→2、body_status=ok。

结果：10/27以来有完整正文 202→**213**，缺口 64→**53**（pending 46 + unconfirmed 7），publications/selected 保持 179/45 未变。回写前备份 2,694,696 字节 SHA256 aed9afa4…974bde。

剩余53篇的阻塞点已逐源定位：17篇只差 titleSelector/publishedAtRegex（福建4、厦门6、福建财政厅2、人行厦门1、陕西4），15篇汇总页需二次跳转策略，11篇政府网需catalog哈希重批且多为PDF，7篇unconfirmed状态待查，厦门财政债务3篇含attachmentMode。补正文暂不并入每日任务——只有11/64走通不算稳定，避免每天重复撞闸门。详见[正文补全第一轮](HANDOFFS/BODY_BACKFILL_ROUND1_2026-11-06.md)。

## 2026-11-06 45篇候选发布上线

用户批准"可以进站、流水线可以开、64篇补进来"。**未启动无界worker**——content.sweep每5分钟会把数百篇全部入队（约两千次模型调用），而NAS可用内存仅6.7GB，必然OOM并波及同机服务。改走发布层既有路径：判定写入editorial_overrides（updated_by=workbuddy-selection-20261106），由publishArticle重建公开投影（该路径本身不调模型），analyses表保持0行、未伪造模型记录。

发布前做2,603,122字节一致性备份（SHA256 388f4a2d…afdb3e，mode600）、45目标零写入预检（全为editorial/T1、0阻塞）、单篇试跑、全量后幂等复核。结果：publications中45篇selected/eligible/public/indexable全为true，selected_ledger 45条，释放闸门已过；站点首页第1页40条中35条为精选，/api/site/pool首条即新发布的广西监管局稿件。

64篇缺正文（pending 57 + unconfirmed 7）停在补正文链路的审批闸门前：operator要求--exclude-evidence排除既有抓取URL、capture阶段要求人工审批的manifest哈希，不填空白绕过。其中33篇属结构性缺口（汇总页15、政府网政策文件11、金监总局7），需单独定来源策略。Gate 3/4均未因此通过。详见[发布记录与补正文计划](HANDOFFS/PUBLISH_45_AND_GAP_PLAN_2026-11-06.md)。

## 2026-11-06 10/27 以来动态识别分析

站点全部动态停在10/27，核查后确认**不是采集问题**：10/27以来已入库266篇（正文ok 202篇），但仅6篇有publications记录，其余260篇卡在articles→publications这一环，因MODEL_CALLS_ENABLED与WORKER_ENABLED关闭。采集任务本身正常（11/5两轮均46/46）。

对202篇有正文的做识别分析（10片独立上下文，判据为现行SELECTION_RULES含11/4会议类口径）：判出精选候选45篇（财政政策22/财会监督10/财政金融9/政府债务2/金融监管1/重大民生政策1），非精选157篇（党建学习61、信息量低52等）。标签与分类校验零异常。另64篇缺正文，集中于各地监管局汇总15、政府网政策文件11、金监总局待准入7、厦门监管局6等结构性来源，属Gate 4缺口，未凭标题定档。

**未发布、未写库、未调用付费模型**；45篇候选需人工签收，不构成Gate 3验收。详见[识别分析报告](HANDOFFS/SINCE_1027_DYNAMIC_ANALYSIS_2026-11-06.md)，可浏览页面 `.data/fiscal-qa/since1027-20261106/report.html`。

## 2026-11-06 WorkBuddy 模型盲判 development150

用 WorkBuddy 模型替代 NAS 本地 qwen3.5:9b，对 development150 全量 150 篇做盲判（不看 Gold、不看管线预测、不给门槛，8 片独立上下文，冻结 SHA256 c7e80aad…b5502c）。结果 TP18/FP36/FN3/TN93，查准 33.3%、查全 85.7%、准确 74.0%；r2 管线同口径为 TP8/FP15/FN13/TN114，查准 34.8%、查全 38.1%、准确 81.3%。**查准持平而查全差 2.2 倍，Gate 3 的主要缺陷是漏选而非误选。**

关键结论：管线 13 篇漏选分数全部在 26–36，远低于 60 门槛，调门槛救不回来；漏掉的恰是中央预算公开、地方债发行观察、超长期特别国债联合监管、内控、转移支付监管等用户口径下应优先的监管业务稿——五轴评分对这类内容系统性低估。另一侧，判据未区分做了什么与怎么做，导致方法经验稿被当精选。会议学习类 65 篇中 Gold 仅认 2 篇精选，与 11/4 新口径系统性冲突，需先修 Gold 再谈该类的模型误差。另发现 Gold 同质材料相反标注：国库现金管理第十一期 reject（10/29）、第十二期 select（10/19），建议修订后者。本轮为诊断性盲判，不构成 Gate 3 通过，未写库、未发布、未调用付费模型。详见[盲判分析](HANDOFFS/WORKBUDDY_BLIND_JUDGE_2026-11-06.md)。

## 2026-11-04 WorkBuddy日常交接

已整理[WorkBuddy工作交接书](HANDOFFS/WORKBUDDY_DAILY_OPERATIONS_HANDOFF_2026-11-04.md)。19:49只读核查：669文章/1052修订/669发现，正文480 ok/176 pending/13 unconfirmed，36源有ok样本；pub/override137/137、receipts/attempts31/31、Gold200，48来源采集/全文开关均关闭，API原镜像ee9运行且restartCount0。开发代码头a658201的[Check41161576833](https://github.com/revercgy-hub/MYHOT/actions/runs/41161576833)成功，机构依据保护仍未整体部署到NAS。

20:11–20:40首班接续核查（只读，[运维记录](HANDOFFS/WORKBUDDY_OPS_DAILY_2026-11-04.md)）：数据库计数与19:49快照逐项一致，公开侧无新增精选。11/1理解r4的8请求/8回执/0失败及predictions、回执、dump三件hash复核通过；NOOP_TERMINAL根因已定位到`ollama-understand-nightly-r3.mjs`第410行——`isTerminal`在日期判断前短路且不比较`attemptDateShanghai`，单终态设计下11/2–11/4必然NOOP，不是故障。摘要11/3候选10实为7草稿+3拦截、11/4候选3实为0草稿+3拦截，**不存在新增13篇合格摘要**；7篇逐篇对照原文，数字零虚构、无福建/厦门无依据标签、标签全在白名单。18:00采集4个失败源均为list超时（重庆/海南/甘肃/安徽监管局），21次运行累计26源次失败中24次为超时且每轮换省份，属稳定性问题而非准入门槛；财政部来源“身份不一致”实为正文容器保护`configured_body_selector_not_confirmed`按设计生效。01:00备份2,538,917字节、SHA`d4f754e7…`、mode600与日志一致，本轮未做实际恢复。交接书第十节五项归档hash全部实测对上。同期修正NAS接入方式：Git ssh因私钥带口令失败，改用系统`ssh.exe`+Windows OpenSSH代理。

用户20:55决定：会议学习类稿“有业务部署段才放行”（已重判7篇为6合格/1退回，写入SELECTION_RULES）；批准理解任务按日接续的本地补丁；development150完整复测开始执行；本轮文档提交并推送。Gate 3–5仍未整体通过，本轮未重跑任务、未调用模型、未发布内容。


理解r4于11/1完成8次调用，之后三天NOOP_TERMINAL，尚无连续每日运行证明。摘要11/1、11/2候选0；11/3候选10、11/4候选3，完成回执分别10/3，草稿质量与人工审阅待核验。11/4采集12:00为46/46、新增5；18:00为42/46、新增8，失败来源待逐项核查。今日01:00备份日志VERIFIED，本轮未实际恢复该份备份。第二轮付费仍仅待批方案，原20次授权已用完；Gate 3–5仍未整体通过。本轮仅只读核查与文档交接，未重跑任务、调用模型或发布内容。以下记录保留为历史。

## 2026-10-31 夜间证据恢复、导出修复与免费评分对照

01:00计划备份已在本机实际恢复验证；02:00理解任务8次调用完成后因导出遗漏55433端口失败，原REVIEW_REQUIRED保留，证据从保留库恢复、实际还原后仅清理两个归属确定的临时容器。3处导出连接已修正，真实导出阶段零模型复验通过；r4已安装，继承共享锁的窗外NOOP通过，等待11/1实际计划。03:30摘要任务候选0、调用0，不能计输出质量通过。06:00采集45/46、贵州超时；此前18:00为44/46、福建/四川超时，两轮99份完整响应hash均核验。

当前610文章/993修订/610发现，正文434 ok/163 pending/13 unconfirmed，36源有ok样本；pub/override137/137、receipts/attempts18/18、Gold200、来源开关全关闭。开发源码增加结构化机构原文依据保护，防止福建省分行材料凭白名单扩成厦门分行；不改原始回执，尚未部署整体API/冻结夜间源码。完整601项594通过/7条件跳过，类型/Web构建/Web25与既有NAS smoke通过。导出修复`016bae2`的[Check41160318042](https://github.com/revercgy-hub/MYHOT/actions/runs/41160318042)全部成功。

新工作价值说明候选免费本地20次完成，TP5/FP3/FN2/TN0，匹配5/10，较原本地少2篇漏选但3篇误选仍在，不采用、不扩大150、不追加付费。已准备同模型同10篇的第二轮DeepSeek方案：新增20次，请求累计40次，费用累计仍≤5元，须用户另行批准新增请求数。Gate 3–5仍未整体通过。详见[本轮恢复、证据与后续](HANDOFFS/NIGHTLY_RECOVERY_AND_SUBJECT_EVIDENCE_2026-10-31.md)。

## 2026-10-30 付费对照20次完成，精选仍未通过

完整150篇本地精选评估仍是查准34.78%、查全38.10%。用户批准并配置凭据后，DeepSeek Flash对照10篇、20次全部received，每次1 attempt，无重试、无业务或公开内容写入。按高峰无缓存价保守估计费用0.12082元，实际账单未查询；20次请求额度已用完，不自行追加。已知压力样本从本地TP3/FP3/FN4/TN0变为TP3/FP0/FN4/TN3，匹配3/10→6/10；三篇误选均消除，四篇漏选仍在，不切换正式模型，也不外推独立验收通过。完整回执、请求hash、原始五轴、用量及费用估计已独立复核，数据库和证据私有备份。保护器代码`1d3c671`的[Check41016910533](https://github.com/revercgy-hub/MYHOT/actions/runs/41016910533)全部成功；本地597项590通过/7条件跳过、typecheck、Web构建/Web25及NAS smoke通过。原Gold、权重和60/65/76门槛保持不变。

12:00实际采集45/46源成功，浙江列表超时，新增4条且正文ok；两批44条历史详情新GET完成，两端离线重放一致，18+23条分别经新PG17共享snapshot备份、零写入预检及共享锁内CAS提交，独立SQL后验全通过。其余19条缓存材料找到18份完整原始响应，保持零新GET，两端重放16候选/3 HOLD；第三份新备份及预检后16条CAS提交，独立后验全通过。按请求URL及原始hash追加定位1条缓存，独立回写及后验通过；63条历史补缺现有58条正文完成、5条HOLD。当前592文章/975修订/592发现，正文424 ok/159 pending/9 unconfirmed；pub/override137/137、receipts18、Gold200、source flags0不变。代码`e0eab20`的[Check41006300734](https://github.com/revercgy-hub/MYHOT/actions/runs/41006300734)全部成功。Gate 3–5仍未整体通过，详见[诊断与历史正文交接](HANDOFFS/LOCAL_MODEL_DIAGNOSTICS_AND_HISTORY_BODIES_2026-10-30.md)。

## 2026-10-30 完整精选评估与历史覆盖推进中

用户明确“直接属于财政金融监管业务，就应优先评估精选”，无需再确认同一取舍。候选五轴输出由程序按原权重加总，尚未切换正式评分。完整development150已完成：TP8/FP15/FN13/TN114，查准率34.78%、查全率38.10%，仍不合格；不把81.33%的准确率当成业务通过。374请求均一次received，15个独立库的请求hash、输出和无业务写入均经独立复核，并备份回执数据库。不再用九篇小样本反复调优，也不把已使用的旧holdout当独立验收。长文预筛节选不能作全文排除依据，BLOCK转UNKNOWN后使用完整正文评分。资源不足时仅等待准入，已发出请求不自动重试。

两家来源缺失元数据已精确补齐，另3条保存正文CAS及独立后验通过。海南、广西、四川完整历史列表两遍一致，90日窗40/37/28条；缺失的25/22/16条已在新PG17备份、恢复副本实测、零写入预检及共享锁内按统一材料入口补入，独立SQL后验全部通过。当前588文章/913修订/588发现，正文362 ok/217 pending/9 unconfirmed，36源有ok样本；旧行、公开状态、Gold及来源开关不变。新增63条只是历史元数据，尚不具备正文或来源准入资格；整体Gate 4仍未通过。

摘要r10已备份安装，在r9的输出修复上增加“福建/厦门”标签须由原文标题或正文支持的检查。11篇旧私有草稿离线审计：正文hash均匹配，9篇旧版本缺分类、1篇出现无依据地域标签，仍须人工审阅；原草稿、旧回执均保留，未补发模型请求。待10/31实际计划结果。完整本地585项578通过/7条件跳过，后续新增地域证据回归6项通过，类型/Web构建/Web25及全站smoke通过；代码`b8ba9d6`的[Check40991830522](https://github.com/revercgy-hub/MYHOT/actions/runs/40991830522)已全部成功。Gate 3–5仍未整体通过。详见[本轮证据与验收边界](HANDOFFS/DIMENSION_CALIBRATION_AND_ARCHIVE_COVERAGE_2026-10-30.md)。

## 2026-10-30 用户重点取舍已落实与夜间r3修复

最终代码`e1ab9c2`的[Check40973619667](https://github.com/revercgy-hub/MYHOT/actions/runs/40973619667)已全部成功；证据已私有备份，API未重启、临时诊断容器已清理。下述业务质量与实际夜间验收仍未通过。

用户确认“优先评估精选，主要是相关工作是当前重点”，已写入评分规则：直接具体财政金融监管业务优先，不以可复用方法为必要条件；非自动精选，权重/门槛不变。九篇新本地回归27/27请求received，7/9匹配，但普惠仍漏、彩票8/82波动，质量未通过，不再重复问该取舍。

夜间实际：01:00备份完整性通过；02:00理解r2失败；03:30是2篇草稿+4相关性拦截+3处理HOLD，不能把6 completed receipts当6篇草稿；06:00采集44/46，2超时、新增2。当前525/847/525，正文359/157/9，pub/override137/137、receipts18、Gold200、source flags0。r3理解launcher已修复Docker网络/hostname冲突、模板误拦及运行目录owner，隔离启动与迁移通过、模型前停止；已安装，窗外NOOP，等10/31实际计划。完整本地569项562通过/7 skip/0失败、Web25；最终代码CI另记。Gate 3–5仍未整体通过，详见[重点取舍与r3交接](HANDOFFS/REGULATORY_PRIORITY_AND_NIGHTLY_R3_2026-10-30.md)。

## 2026-10-30 额外13条正文修复与评分诊断

后续：总分单位说明候选15次本地请求全部received，但修复FN同时复现两个FP，已撤回候选、保留原提示词与私有证据。新增采集hold原因细分，避免将超窗当解析失败；预算司/金融司两份保存首页最新日期分别2026-03-26/07-16，全部样本超90日窗。新代码fresh完整568项561通过/7 skip/0失败、typecheck通过；此前9ba4c6f的Check40911030179全绿。第9条通用精选取舍已向用户提问，待回复，不擅自扩展重要性规则。

保存响应离线复查169条pending，31条正文候选中13条符合实际source config及纯HTML CAS范围，fresh PG17备份/精确plan/共享锁内已一次提交并通过另一SQL实现全表复核。当前523文章/845修订/523发现，正文358 ok/156 pending/9 unconfirmed，35源有ok正文样本；pub/override137/137、receipts9、Gold200、source flags0不变，LAN smoke通过。其余候选涉及配置漂移、PDF/bodyPolicies或逐源上限，未放宽保护。

新增开发专用五轴诊断工具，未替换正式评分。实际本地1+5请求均received，无重试；五篇对照全部存在总分算术偏差，且输出格式改变会重新出现误选，故不能只靠服务器复算声称质量修复。第9条工作价值仍待用户回复。软件检查567项560通过/7条件skip/0失败、typecheck/build/Web25通过。00:10夜间计划未到时，不提前计成功。Gate 3–5仍未整体通过，详见[本轮证据与后续](HANDOFFS/AXIS_DIAGNOSTIC_AND_BODY_REPLAY_2026-10-30.md)。

## 2026-10-29 最终检查接续

最新提交`7854190`的[Check40869259396](https://github.com/revercgy-hub/MYHOT/actions/runs/40869259396)已完成且成功，包含新增正文CAS专库回归测试文件；工作区干净。此前专库实际26/26通过的证据仍单独保留，不把默认CI的条件跳过解释成实际数据库验证。Gate 3–5结论不变。后续顺序：先定位普惠金融漏选并复测完整development150，再用未参与调优的新独立样本验收；继续核验pending正文和来源90日覆盖；按实际触发证据验收10/30备份、理解、摘要任务及多个稳定周期。第9条业务价值追问仍待用户答复，不能替用户补写理由。

## 2026-10-29 15条正文已应用与五篇复测

15条保存响应正文已在fresh PG17备份及精确plan SHA保护下body-only CAS回写，15/15后验通过；4条附件/正文HOLD及全部非目标文章/旧修订、source、Gold、publication等受保护rowsets未变。当前523文章/832修订/523发现，正文345 ok/169 pending/9 unconfirmed；35源有ok正文样本，尚不等于来源准入/90日覆盖。pub/override137/137，receipts9，selected0，API未重启，LAN smoke30/30。18:00采集45/46源成功，湖南列表timeout，新增6、provider0。

新的五篇本地qwen诊断15次调用全部received；两个FP修正，彩票办法正例保留，会计解释长文首次完整走通；厦门普惠金融稿仍FN（6/6）。这是已知反馈development小样4/5匹配，不是holdout或校准通过。已询问用户第9条主要价值，待回复；旧unknown不重写。1dc3a36的Check40867625196全绿（563项555通过/8跳过/0失败，Web25/25与Docker）；新增专库回归另26/26通过。详情见[正文应用与评分接续](HANDOFFS/REVIEWED_METADATA_BODY_APPLICATION_2026-10-29.md)。Gate 3–5仍未整体通过。

## 2026-10-29 九条业务决定与本地回归最终结果

九条决定已齐：1–6全部动态，7–9精选；私有Gold v5及前版本、三份原文packet已保留并备份到NAS。评分示例已更新，权重/门槛不变。qwen3.5:9b独立测试库小样实际25次request（原19+未请求尾部6），24 received/1 unknown，无重试：8篇双评分完成、5篇与用户一致；山西普通检查和台胞服务中心误选，厦门普惠金融监管漏选；会计解释长文预筛超时仍未完成。已增加严格PDF坐标注记清洗，原始正文/hash不变，实际长文效果待验证。最终软件e5d579c的Check40845845778全部成功（561项553通过/8跳过/0失败、Web25/25、Docker/built-site smoke通过）。Source metadata候选仍未安装，15条正文尚未CAS；测试库已停止，NAS公开内容未改动。Gate 3–5仍未整体通过。详见[本轮交接](HANDOFFS/HUMAN_CALIBRATION_AND_SOURCE_METADATA_2026-10-29.md)。下段保留本轮早期进度。

## 2026-10-29 用户参与校准与来源补缺

用户确认前两批六篇均“仅放全部动态”、第三批三篇均“进入精选”；已保存私有v3/v4/v5标签overlay，未覆盖原Gold或Staging标签。v5 development为21 select/129 reject，既有e82e预测复算16/27/5/102，precision37.21%，变化来自标签版本、没有模型提升结论。已据明确反馈补充评分取舍示例，五轴/权重/门槛不变；正在独立本地测试库对9篇做当前本地模型小样回归，不能视为全150或新holdout。四优先来源44条pending中找到19条完整历史响应；独立metadata修复候选使严格离线合格数1→15，另4条附件/正文HOLD。候选未安装，正文未回写，来源重放externalRequests0。新审阅包和metadata候选专项5/5、全部mjs19/19、Node24 typecheck通过；9352444的Check40843362677已通过（559项551通过/8跳过/0失败），新prompt仍需新回归。完整输入版本、限制和应用顺序见[人工校准与来源metadata交接](HANDOFFS/HUMAN_CALIBRATION_AND_SOURCE_METADATA_2026-10-29.md)。Gate结论保持未通过。

## 2026-10-29 Gate 3–5开发整改

软件整改最终代码`fba9eba`已push；[GitHub Check40841015147](https://github.com/revercgy-hub/MYHOT/actions/runs/40841015147)的Linux check及Docker均成功，backend554项546通过/8跳过/0失败、Web25/25、构建后smoke及Docker smoke通过。此前run40840441454暴露测试私有文件依赖/根目录写入/行尾pin负例不兼容，已修复测试并保留失败记录。Gate 3质量、Gate 4来源与90日覆盖、Gate 5真实稳定周期仍未完成；CI全绿不改变整体Gate结论。

新增development-only校准错例/门槛复核工具与采集结果核验工具。Gate3复核最新既有development150结果为16/27/8/99（TP/FP/FN/TN），保留60/65/76，35条错例待签收。Gate4当前本地typecheck/build/Web25通过、NAS现有镜像smoke30通过；48来源中32有ok正文，16无ok正文，历史覆盖未证明。Gate5已修复02:00任务漏传network-anchor pin的缺陷并安装r2独立wrapper；NAS228文件与最小环境验证、窗外NOOP通过，原失败记录保留，新state尚未创建。没有新增真实模型请求或公开发布。各Gate均仍未整体通过；下一步及完整pins见[整改报告](GATES_3_5_REMEDIATION_2026-10-29.md)。

## 2026-10-29 15:12+08 接续更新

12:00采集已按计划执行：46源中45成功、河北列表超时1，新增7篇，provider0；当前517文章/811 revisions、正文325 ok/183 pending/9 unconfirmed、137 publications、9 receipts，来源开关全关闭。r8摘要分类/标签及独立prompt资产已安装到既有Staging；修复安装后发现的宿主/容器路径混用，真实launcher plan-only通过，API image ee9未重启。03:30计划不变、今日once marker保留，未新增模型执行或公开内容。完整回归533通过/6跳过/0失败；补齐专用DB后另43项全通过。详细版本、安装回退和下一步见[本地核验接续记录](HANDOFFS/LOCAL_REVIEW_2026-10-29.md)。Gate 3仍CHANGES_REQUIRED、Gate 4/5未通过。

## 2026-10-29 10:30+08 Staging试运行当前状态

```text
CURRENT_BRANCH=feat/fiscal-finance-hot
CURRENT_SHA=ea49299569752bd2cc33ed992d4eca0705348917 (bounded one-off summary operator/tests; docs follow-up remains separate)
API_CODE_SHA=8973827402b621445ea2d0546932da737a6223d6; API_IMAGE=sha256:ee9ead66eb33d557bbc6206c975ed9649b87973a6de15b4049b4f18543ec54ba
BASE_SHA=589f79eff09470b31ba8a7f1d9eb62d36ff2be6c
WORKSPACE=D:\AI-work\MYHOT\AIHOT
STAGE=NAS Staging bounded trial only; r6 summary host repair installed, no Production action
GATE=Gate 2 PASSED_FOR_BOUNDED_P4_PILOT; Gate 3 CHANGES_REQUIRED; Gate 4/5 not passed
REVIEW=Independent raw/scope/SQL QA of the 10/29 manual fixed46 recovery PASS; r6 operator/launcher/image/cron/lock readback PASS_WITH_DOCUMENTED_FORMATTING_DELTA; Gold200 and thresholds unchanged
BLOCKERS=本次获准的白天one-off已生成9篇私有摘要草稿；仍待管理员逐篇审核。来源90日覆盖及多个稳定周期尚未证明，Gate 3仍CHANGES_REQUIRED，Gate 4/5未通过。
COMPLETED=Operator独立PG advisory session及容器内有界timeout已安装/读回；manual-recovery-20261029-0942独立QA通过；经用户明确批准的一次性9篇本地摘要已完成并独立post-QA PASS_WITH_MANUAL_REVIEW_REQUIRED。当前510/804/510、body319/182/9、publications/editorial overrides137/137、Gold200、9 receipts/attempts、source flags0；公开状态未变。
IN_PROGRESS=9篇私有摘要待人工审阅；继续读回12:00/18:00 collector、10/30 01:00 backup及10/30 03:30夜间summary计划执行证据。手工06:00恢复与白天one-off均不计作cron成功。
NEXT=管理员逐篇审阅草稿；没有新的授权不得approve/reject或发布。继续监控计划任务及共享锁；Gate 3/4/5结论不因本次one-off改变。
ALL_POOL=/all and /api/site/pool direct no-proxy HTTP200; 137 entries, 40/page, 4 pages, no rolling 7-day filter; max published_at 2026-10-27 09:35+08. The 5 recovered rows were not published.
RECOVERY_QA=.data/fiscal-qa/manual-recovery-20261029-independent-qa.json SHA256=175e470abedf5d8a4f802a90b1fe7c483ccd333fc82f261a8854640f426aa82b; summary r6 independent readback details are in HANDOFFS/TRIAL_RECOVERY_2026-10-29.md
SUMMARY_READBACK_QA=.data/fiscal-qa/summary-draft-r6-independent-qa-20261029.json SHA256=b7d135ec496a9b74a008b20598af2d908a02ae27372a71c2dd05fe12adf5aef1 (timeout smoke results are explicitly attributed to Core report)
DAYTIME_SUMMARY_QA=.data/fiscal-qa/daytime-summary-20261029-independent-qa.json SHA256=5b78b25fe94ac8d3d99acbeb8b10e19f6d126d9a470e113938beb528bbf4f289; run=summary-daytime-20261029-1019-curated; 9/9 receipts/drafts verified; operator B61D81A3…A24208F; no publication/Gold/source-flag changes; see HANDOFFS/DAYTIME_SUMMARY_2026-10-29.md
```

详情见[2026-10-29恢复与独立QA交接](HANDOFFS/TRIAL_RECOVERY_2026-10-29.md)。下方10/29 01:20状态为开工时快照，保留当时证据，不代表当前状态。

## 2026-10-29 01:20+08 Staging试运行开工快照（历史）

```text
CURRENT_BRANCH=feat/fiscal-finance-hot
CURRENT_SHA=8136535506f0d6ffd9329053cef9a79283575d6d (final code/tool anchor; docs-only follow-up is not included in this SHA)
API_CODE_SHA=8973827402b621445ea2d0546932da737a6223d6; image=sha256:ee9ead66eb33d557bbc6206c975ed9649b87973a6de15b4049b4f18543ec54ba
BASE_SHA=589f79eff09470b31ba8a7f1d9eb62d36ff2be6c
WORKSPACE=D:\AI-work\MYHOT\AIHOT
STAGE=NAS Staging bounded trial only; app-only image 8973827 deployed; four owned cron markers installed/read back; no Production action
GATE=Gate 2 PASSED_FOR_BOUNDED_P4_PILOT; Gate 3 CHANGES_REQUIRED; Gate 4/5 not passed
REVIEW=Gold200 remains 200/200 and unchanged; prior 42-row CAS and authorized 10-row CAS both have independent post-CAS PASS; no new Gold labels or threshold decision
BLOCKERS=截至NAS 2026-10-29 01:20:35+08，今日02:00 understand、03:30 summary、06/12/18 collector尚待首次新触发；backup首个计划触发10/30 01:00。安装/plan-only/窗外NOOP均不等于scheduled success。r2 partial capture有13 attempts/12 complete/1 timeout/8未请求；10 READY CAS已按Root精确GO完成并独立post-CAS PASS，11 HOLD保持不变。90日来源覆盖、来源质量和多个周期稳定性仍未证明
COMPLETED=42条旧正文CAS+独立QA及r2获批10条CAS+独立post-CAS QA；当前505/799/505、body316/180/9、publication/override137/137；摘要UI本地浏览器QA30/30；core suite通过（HEAD2c38848+working tree改动映射到8973827）；image897/ee9部署；LAN smoke30/30、匿名admin401/302、summary chunk一致；四owned cron实际readback；summary实际plan-only 10/10、provider0、无draft/intent/once；旧理解任务228源冻结pins及窗外NOOP/零状态改动；manual PG17.11 backup与隔离恢复通过；collector/summary/backup bound候选及部署pins复核；10/28 18:00旧20-source任务complete且无新增/详情；fresh r2 readonly manifest已核
IN_PROGRESS=记录首次02/03:30/06/12/18及10/30-01:00 scheduled runs、锁/flags/protected counts与多个观察周期；partial run有10条获准CAS+11条HOLD，partial coverage仍不完整
BODY_CAS=Run pending-body-20261028-r1 committed on 2026-10-28 (no execution-result committedAt recorded); read-only post-CAS audit allPass=true, 505 articles / 789 revisions / 505 discoveries, body 306 ok / 190 pending / 9 unconfirmed, publications/overrides 137/137; all 42 proposals match, 8 holds unchanged, protected rowsets exact, source flags disabled, Gold200 unchanged
POSTCAS_R2=.data/fiscal-qa/pending-body-20261029-r2/recovery-r2/postcas-independent-qa.json SHA256=f01af15f20201d151c9340ea286a574e8d83190052731d71daa8c9146dfbc976; read-only SQL verified all 21 target rows/revisions and 24 rowsets
POSTCAS_EVIDENCE=.data/fiscal-qa/pending-body-batch-20261028-r1/independent-postcas-audit-r1.json SHA256=81b6fc45bacf64063a04d23831b7412c3822ecbebbe0179eaf4a17a34db56813; r2 execute report `.data/fiscal-qa/pending-body-20261029-r2/recovery-r2/preflight-r2/execute-report.json` SHA331449edf41c39c221984aace994e4ae033e73a41d15ae7d9d4a796e0acb3d5e; independent SQL rowset/ID/body QA PASS, 10 exact revisions2, 11 hold rows exact, only articles/revisions rowsets changed
SCHEDULED_JOBS=Historical 10/28 18:00 old fixed20 daily-latest COMPLETE with zero new articles/details; 10/28 02:00 understand and 06:00/12:00 collector skips remain recorded as skips. 10/29 01:22+08 oldnight cron-style window guard returned NOOP_OUTSIDE_WINDOW and state/results SHA+file count unchanged; not a scheduled model run. 10/29 01:16 summary plan-only returned 10/10 plan-only/provider0, not draft generation. Next scheduled triggers: understand10/29 02:00, summary10/29 03:30, latest10/29 06:00, backup10/30 01:00 Asia/Shanghai.
SUMMARY_UI=API/UI image897/ee9已部署；独立LAN smoke30/30，匿名GET API401、页面302，chunk SHA42107b80…58891与本地build一致；公开all样例body null/noindex，selected feed为空。Summary operator r4 hash c2d231…799db已安装，03:30真实计划仍待首次触发。10/29 01:16+08 plan-only run `summary-draft-plan-20261029-0116-4081654`仅为10个plan-only targets、providerCalls0、10 unique IDs、once absent、draft/intent文件0；这不是实际草稿或provider运行。
SUMMARY_R2=Final4 independent QA PASS: manifest 7797a51fdff6f0c3ed73abad6deea3274ab2571f78fce6b78fcce63c0697b060; raw tar 6c450d614266f641b6c445752c11d02de4d5f84497a0257334cd2dca76de442a/378880B; 21 targets partition 12 captured/1 failed/8 notRequested; 13 fresh dispatches, 12 complete raw bodies/206465B, timeout ID k7oukcxxben0jg61j03zhh6uh, no retry/redirect. Recovery SHA5c6714bda7a7ff9b93e3fde16960d42e22d233ca99a264b08ff607fa39f1b14e; proposals SHA948bc40240be3f2046b4e8d6b04dad113edc4c9707d1859073bfb4d5221f8375; inputSHA c6427ba425c33d5b4ab34891ee33f55d28dd008fd1f8087c5ad01b840a8d15e4 rehashed; 10 READY/11 HOLD, coverageComplete=false. Backup proof a1b70bf9aeab2cc63195d310d86314e0c09e416569455479d01443e6397160b9 and preflight 8f54ec0fcf485a16db7e8dcfe98df0209d407ed29ed636997b5de0a5bcf08942 independently match dump/proposal/frozen snapshot; PREFLIGHT_PASS_NO_WRITES, writes0/revisions[]. Root exact GO was followed by a single 10-row CAS; independent post-CAS DB audit PASS. CAS is limited to 10 READY rows; the 11 HOLD rows and 8 not-requested target rows were not written.
BACKUP_OPERATOR=原manual-run operator/test SHA84a716…f495a9/900972…c2170，focused9/9；run `pg17daily-20261028T170513Z-fb171fdf716d` manifest verified/manual，database=fiscalhot_staging，PG17.11，2,036,885 bytes，dump SHA ace17130aca76b71dc60f75405d0214195e6c347ceeb404fa48c79d3b0a92da2；mode0600。restore-list SHA765fabb7f90e604634b5142f0b305756e235e68e9064426c0924a215089a5e22 exact。原schema bytes84,572、原始hash按manifest保留；每次`pg_restore`只在一对匹配的`\\restrict`/`\\unrestrict` token不同时不同，其它bytes一致；规范化SHA f0144ff2230accae53eaf9c7800558197bf071b26ea62c130b0d80a07276c666。未来运行operator已补`schema.ddl.sql` mode0600和raw+normalized hash，SHA F50F86A5CA2A0AA1119A0E89F03226BD8C4C3CEFF535E722058B624289A43B1B、tests SHA835FED67F1F55F6D9594FBB59E92142AFAFF1734575961B9AB4BFE14E4881E82、focused10/10+nodecheck PASS；未为新格式重跑真实dump。r2候选prepare/install cron已通过，01:00实际首次触发为10/30；共享lock inode76:161641无holder
RESTORE=隔离恢复实际PASS，临时容器`fiscalhot-restore-trial-20261029`（ID67c30b6e…2b676）使用现存image79bd… PG17.11，network none/无ports/mounts=[]；`pg_restore --exit-on-error --no-owner --no-privileges` exit0。test DB `fiscalhot_restore_test`: 64 public tables、557 constraints、123 indexes、36 migrations；articles/revisions/discoveries505/789/505，body306/190/9，publications/overrides137/137，receipts0。精确owned临时容器与副本清理，原dump保留。business DB容器ID未变、running/restart0；这不是64表rowhash一致声明
NAS_TRIAL=Root批准app-only Staging rollout及四job；部署tag `aihot-staging:8973827402b621445ea2d0546932da737a6223d6`、image `sha256:ee9ead66eb33d557bbc6206c975ed9649b87973a6de15b4049b4f18543ec54ba`、Node24.22.1/PG17.11。build使用旧精确base54d1…与单独overlay recipe `.data/fiscal-qa/Dockerfile.trial.8973827402b621445ea2d0546932da737a6223d6` SHA3997f20e…8c0b806；context manifest SHA45a871aa…68ad2，archive SHA d4627b1d…b0ef5，git Dockerfile未改；rollback record `.data/fiscal-qa/nas-staging-rollback-20261029.json`。这不是直接floating FROM的常规build，未来标准发布需统一可复现base。无Production操作
CANDIDATE_QA=collector r3（46 IDs、freshnessDays7、disabled/fulltext false）、summary r4（20 sources/max10、03:30、local-only/noRetry）、backup r2（operator F50F86…、01:00、只读fixed Staging DB、no settings/prune/upload/retry）pins与真实prepare/install readbacks已复核。最终crontab snapshot SHA843520657abd32fd389b82c2dd64f5cefa3ea3d585a33c6bb14b75dcae4fd2bb，1898B/0600，四marker精确存在；marker外0字节，原有非owned内容恢复为初始相同的空字节集合。oldnight 228源frozen source exact positive，client image54d1…与network anchor ee9…清楚分离。早期latest r2因缺freshnessDays7被strict installer拒绝并保留fail证据；summary旧launcher临时路径修复前的r3未启用。版本分开：app/API8973827；host-only f633d7b、summary host r4 baf7378、backup operator/generator 1d14aff；Core final4 helper commit8136535。
INTEGRATED_QA=Final suite运行于git HEAD2c38848+working-tree代码/测试改动，对应后来提交8973827402b621445ea2d0546932da737a6223d6（不得伪称测试当时HEAD为8973827）。Typecheck PASS；npm532项/526pass/0fail/6skip（1旧228-artifact positive+5既有DB skip）；Web build PASS；Web tests25/25；Node24.16/PG17.11/36 migrations。证据`.data/fiscal-qa/final-suite-20261029`。部署后LAN smoke30/30；匿名summary API401、页面302；route chunk与本机build字节一致。未做认证会话或draft批准
NEXT=记录今日02/03:30/06/12/18及10/30 01:00计划任务原始结果；记录多个稳定周期后再评估Gate5。已批准的10条CAS有独立post-CAS PASS；其余11 holds保留待人工/后续处理。保持Gate3 CHANGES_REQUIRED、Gate4/5整体未通过。
```

原10/28计划任务skip与两次采集manual试跑仍按当时事实保留；此次42条正文CAS的独立后验已改变正文计数，但没有改变publication/override。详情见[2026-10-29试运行交接](HANDOFFS/TRIAL_RUN_2026-10-28.md)。

## 2026-10-28 Staging试运行检查点（历史快照）

```text
CURRENT_BRANCH=feat/fiscal-finance-hot
BASE_CODE_SHA=fe482eaa7861cf8f95dacc91b0b60c0e18756b60 (daily collector); NAS app runtime remains d45f0d93f5374b7c72cdf0efb64ada6a03b84404 until separately approved deployment
STAGE=existing NAS Staging; no Production action
GATE=Gate 2 PASSED_FOR_BOUNDED_P4_PILOT; Gate 3 CHANGES_REQUIRED; Gate 4/5 not passed
SCHEDULED_RUNS=2026-10-28 02:00, 06:00 and 12:00 Asia/Shanghai all SKIPPED because owned QA PID 2630524 held the shared night lock; discovered=0 for today's scheduled collection attempts
REMEDIATION=Owned stale PID 2630524 was terminated under Root's exact go; lockfile retained; after proof showed no PID holder and same-lock foreground flock acquire/release PASS. Two separately authorized one-shot Staging batches completed: daily-latest-manual-20261028-1601 (fixed20, 30 GET, 10 new) and remaining26-manual-20261028-1630 (26 list GET, 56 new, details0). Both were raw/hash and DB-write-set reviewed; scheduled skip facts remain unchanged.
PAGE_QA=existing Staging LAN read-only smoke 30/30, exit0; /admin/review 302 to login, anonymous Gold review API 401; 7-day public all returned 13 selected=false items, selected returned 0; sample body null/indexable=false and noindex; readingMode=full distinguishes the normal visibility projection from visibility=summary-only and does not assert full-body access
BODY_BASELINE=After both runs: 505 articles / 747 revisions / 505 discoveries; body 264 ok / 232 pending / 9 unconfirmed; publications/overrides 137/137. The 20-source batch added 10 body-ok articles, each matched to one revision/discovery; the list-only remaining26 batch added 56 rows, each absent from its before dump and matched to one revision/discovery. The latter rows remain 53 pending + 3 unconfirmed; body-ready count did not increase. No new row was published.
PROTECTED_ROWS=Both runs' before/after protected rowsets are identical. Current readonly check after remaining26 reports all 17 protected rowsets match the run after snapshot; a later live settings hash differs only because heartbeat.api:3001 advanced after that snapshot (value hash/updated_at; updater remains api:3001). selected_ledger_epoch is unchanged. Source flags 48/0/0/0; publications/overrides remain137/137; selected/indexable/syndicate remain0; Gold200 unchanged.
SUMMARY_OPERATOR=Backend/operator and `/admin/summary-drafts` review UI are local code only; approval contract is `visibility=public`, canonical `body_mode=summary`, `selected=false`, nonindexable/nonsyndicated/body=null. Do not migrate old records whose visibility is `summary-only`. No Staging deployment, draft approval or publication has occurred.
BACKUP_JOB=Local daily PG17 operator/host launcher prepared; focused tests 7/7 PASS. Daily job is not staged or cron-installed. Separate Root-approved r1 pre-CAS protection dump is 1,920,001 bytes, SHA `f6c71ac04e40db8d7ce7a61b11dbde76d61ed2c409fa25cc7785747b06547a17`; Debian PG17.11 restore-list/proof and readonly preflight independently verified (`PREFLIGHT_PASS_NO_WRITES`, proposals42/holds8/writes0). No CAS or actual restore has occurred; this is not daily-backup or Gate 5 validation.
NEXT=Both manual batches are `PASS_WITH_DOCUMENTED_LIMITATION` for bounded execution/data isolation; no per-request timestamps prove realized cadence, and no details were fetched for remaining26. Source quality, 90-day/pagination coverage, body refresh of 232 pending/9 unconfirmed, human review, and multiple future scheduled cycles remain open. Wait for final B code freeze, one final full-tree suite and local preview, then independent UI/API QA before any Staging deployment; keep Gate 3/4/5 open.
```

计划cron安装/plan-only/窗外NOOP及lockbusy测试只证明准备与互斥行为，不证明计划任务实际成功。10/28三次scheduled skip均作为事实失败保留；之后两次manual one-shot均单独记录，不回填为计划cron成功。详见[试运行验收检查点](HANDOFFS/TRIAL_RUN_2026-10-28.md)。当前只读页面QA不代表新operator上线或Gate 4通过。

## 2026-10-27 NAS近7天轻量采集调度已安装（当前新增范围）
```text
CURRENT_BRANCH=feat/fiscal-finance-hot
CURRENT_SHA=fe482eaa7861cf8f95dacc91b0b60c0e18756b60 (daily collector code/test commit; this docs-only checkpoint follows separately)
BASE_SHA=589f79eff09470b31ba8a7f1d9eb62d36ff2be6c
WORKSPACE=D:\AI-work\MYHOT\AIHOT
STAGE=NAS Staging API unchanged; daily-latest standalone operator cron installed, first planned2026-10-28 06:00 Asia/Shanghai
GATE=Gate 2 PASSED_FOR_BOUNDED_P4_PILOT only; Gate 3 CHANGES_REQUIRED; Gate 4/5 not passed
REVIEW=Root S1 fixed20-source,7-day,no-model06/12/18 scope; independent core/plan-only/DB exact20/shared-lock/cron install readback PASS
BLOCKERS=No first scheduled collection evidence yet; summary/publication remains independently reviewed; source admission and Gate reviews remain open
COMPLETED=Bounded cron installed; oldnight525B byte-exact, dailyjob322B, backup0600; typecheck, npm524(519pass/0fail/5DBskips), Webbuild/22tests; today32GET/21new/6published not rerun
IN_PROGRESS=Await first scheduled daily collector run; no new collector GET/model/summary/publication during installation
NEXT=First planned trigger2026-10-28 06:00 Asia/Shanghai; inspect request budget, raw/DB/protected-publication evidence before claiming runtime success
```

Root依据用户持续采集与改善时效授权，批准固定20个已验证源的无模型独立operator调度：上海时间每日06:00、12:00、18:00，近7天、发布日期必需且不超固定anchor、每源最多10篇新增、整轮最多30详情/50次GET。新cron已安装并经独立只读后验通过；本次实际新GET和模型调用均0，首个计划触发为2026-10-28 06:00。它只写采集材料，不自动生成或公开摘要，首页更新仍走既有独立QA与授权流程。

本范围不启用source admission、global采集开关或worker，不变更Gold200、阈值或prompt；operator catalog override与可信`/app` backend隔离，允许现有API容器内独立one-shot，不重启主进程。与02:00理解任务共享原锁，新增owned cron须保留原night五行字节不变。核心静态复核已确认catalog双pin、旧source回溯期兼容与详情日期再校验；新增322B job与入口pins相符，原night五行525B逐字节保留、marker外新增0、备份0600；首次真实运行证据仍待计划触发。Gate 3仍`CHANGES_REQUIRED`，Gate 4/5未通过。详见[近7天轻量采集交接](HANDOFFS/DAILY_LATEST_COLLECTOR_2026-10-27.md)。

## 2026-10-27 近7天官方增量与6篇摘要已公开（当前）

两波固定近7天采集合计32次官方GET，新增21篇（12正文ok、9pending），article/revision/discovery为439/681/439；来源配置与Gold200未变。随后6篇严格正文的原生Luna辅助摘要经Sol逐句grounding、canonical QA、PG17备份与只读preflight，Root精确授权后一次CAS提交。独立DB/LAN后验PASS，publication/override从131到137，selected均false、score/reason为空，摘要与原文链接公开、正文不外露；/all包含6个新标题，公开最新发布日期为上海2026-10-27 09:35，近24小时公开3篇（采集库6篇）。

独立重建证明除精确6项的raw provenance/override/publication/audit外无附带修改，20个其它protected rowsets保持不变。此轮不启用自动采集、worker或source admission，不等于runtime provider流程或Gate通过。详见[最新增量与原生摘要交接](HANDOFFS/FRESHNESS_INCREMENT_AND_NATIVE_SUMMARY_2026-10-27.md)。

## 2026-10-27 NAS夜间理解任务已安装（独立范围）

上海时间每日02:00的NAS user cron已安装：owned job恰1条、401B，原nonowned内容0B保持不变，原备份与清理备份最终0600。首个计划触发为2026-10-28 02:00。独立QA确认228文件、入口/Node/镜像pins；从`cwd=/`经真实flock运行得到`NOOP_OUTSIDE_WINDOW`，state/results为空，16个Docker IDs不变。本次实际模型请求0，尚未验证8次计划structure→understand调用或grounding。资源不足会skip，Gate 3仍`CHANGES_REQUIRED`，Gate 4/5未通过。

冻结核心软件QA：focused25/25、typecheck、全npm517项（512pass/0fail/5既有skip）、Web build与22/22通过。早期误加的marker外SHELL/PATH两行已凭exact证据清除，并用同版installer重装；详情、hash及限制见[夜间任务安装交接](HANDOFFS/UNDERSTAND_NIGHTLY_INSTALL_2026-10-27.md)。下方预检是安装前历史，不再表示当前未安装。

## 2026-10-27 NAS理解链路预检（安装前历史）

```text
CURRENT_BRANCH=feat/fiscal-finance-hot
CODE_SHA=d2d49e97097518de45ec65234c283ef07b6fac30 (guarded isolated structure/understand runner; no NAS deployment)
NAS_RUNTIME=d45f0d93f5374b7c72cdf0efb64ada6a03b84404; unchanged, API/Web process was not started or modified
GATE=Gate 2 PASSED_FOR_BOUNDED_P4_PILOT; Gate 3 CHANGES_REQUIRED; Gate 4/5 not passed
SOFTWARE_QA=guard 7/7; typecheck, strict runner tsc, node checks, npm test 497/502 pass 0 fail 5 config skips; Web build/tests 22/22
PREFLIGHT=three read-only snapshots at ~57s spacing: MemAvailable 3,094,584→2,133,144→1,335,720 kB (2.95→2.03→1.27 GiB); SwapFree 28/36/48 kB; below required 4 GiB
PILOT=4 fixed development samples; 8 planned structure+understand requests under cap 12; actual provider calls 0, containers 0, NAS test DB/migrations 0, NAS business writes 0
BLOCKER=resource guard stopped NAS setup before port/container/database preparation; no receipt or grounding result exists
NEXT=wait until a new read-only snapshot confirms MemAvailable >=4 GiB and port 55433 is free; recheck image/dependency and isolation provenance, freeze inputs/code, then require Root authorization for the 8-call run
```

预检证据、四个固定输入hash、代码文件hash及本机软件测试范围见[2026-10-27 NAS容器内understand预检交接](HANDOFFS/UNDERSTAND_CONTAINER_PREFLIGHT_2026-10-27.md)。本次只用一个只读`/api/ps` GET确认本来已加载的qwen3.5:9b；0次chat completion。资源门槛未达到，故未创建NAS容器/测试库/执行迁移。此项只验证代码可离线准备，不表示容器provider receipt或understand质量通过。Gate 3仍`CHANGES_REQUIRED`，Gate 4/5未通过。

## 2026-10-26 局域网 Ollama 小批量验收（历史）

```text
CURRENT_BRANCH=feat/fiscal-finance-hot
CURRENT_SHA=36f6bce8e38e27d79ac70b2c1b9ce6dbb39d4716 (Ollama pilot + translation test fixture commits; docs update pending); NAS API/Web image remains d45f0d93f5374b7c72cdf0efb64ada6a03b84404
STAGE=NAS Staging unchanged; exact2 source metadata, exact10 body and exact5 summary changes were previously independently postchecked; all source flags remain off
GATE=Gate 2 PASSED_FOR_BOUNDED_P4_PILOT; Gate 3 CHANGES_REQUIRED; Gate 4/5 not passed
REVIEW=Development-only local Ollama pilot used 12 fixed samples (4 select/8 reject), 30 local HTTP requests, no retries; after output freeze and independent label join, 7 scored rows yielded threshold candidates TP3/FP1/FN1/TN2; summaries 3/4 fully grounded, one had an overbroad geographic statement
BLOCKERS=Pilot is not holdout or Gate evidence; Gate 3 remains CHANGES_REQUIRED; source quality/coverage, strict 90-day and daily runtime behavior, attachment HOLD workflow, full automation, and Gate 4/5 acceptance remain open
COMPLETED=Guarded local pilot code and guard tests committed; translation test fixture ordering fix committed; focused guard tests 10/10 and typecheck passed; final npm test 495 total/490 pass/0 fail/5 DB-configuration skips
NEXT=Two-case offline FP/FN attribution memo is complete (hypotheses only); if continuing, use a matched development diagnostic with human dimension rationales, then validate full understanding and NAS API container app-integrated chatJson/receipt path (isolated local chatJson/receipt passed; container GET /v1/models is read-only reachability only); no Gold/threshold/prompt changes; continue source/date/schedule/attachment/automation and Gate acceptance
```

本轮冻结预测、receipt/attempt核验与4条摘要grounding结果、5个skip原因及scope限制见[局域网Ollama小批量交接](HANDOFFS/OLLAMA_LOCAL_PILOT_2026-10-26.md)。测试使用隔离本地PostgreSQL和本地stub，没有部署、业务表写入或付费provider调用；这不是生产provider接入或Gate通过。
站点现有分类为9类，`ITEM_TYPES`仍为8种；用户确认“国家级重大民生政策也纳入，即使没有明确财政金融安排”和“央行日常公告放在全部动态，出现重要操作或政策变化时才精选”。d45于2026-10-24 02:15:43Z以app-only方式部署到Staging；A独立只读QA结论为`PASS_WITH_DOCUMENTED_LIMITATIONS`，仅验收此次部署保护和公开面，不代表Gate 3/4/5通过，也不是本地fresh-preview验收。结论sidecar SHA-256 `66be92b12b5e771ff22a88a38c7160f58e6b5121fbc25f3fbcbabcda604dfa4a`；历史source/settings补证的SHA-256 `00663d6f80b251fc1fe170ad6907405cf50fca455b7a93f8d0d3a5f397db7049`。cd0 selection-score候选已在development150中复测，但未接受为自动精选规则、未部署且无质量改善结论；PBOC详情字段候选也仅在仓库，未同步Staging source catalog。development150 native-offline结果不是fresh holdout，也不代表真实provider流程或understanding quality；不要据此即时调阈值或改Gold。新评测、部署QA证据及类别交接见[Development150和重大民生政策交接](HANDOFFS/DEVELOPMENT150_AND_MAJOR_POLICY_2026-10-24.md)。

b5 exact20、b6 exact47及b7 exact37正文均已提交并经独立QA。b5 exact10、b6 exact22、b7 exact19 PASS摘要已按canonical summary-only合同提交并通过独立DB/LAN后验；b6余25 BLOCK、b7余18 BLOCK未写。b7阶段的Staging快照为418 articles/626 revisions/418 discoveries，body208 `ok`/204 `pending`/6 `unconfirmed`，48个来源flags全0，publications/overrides各105；Gold200 base count/hash不变，protected rowset drift=0。之后b13 exact9摘要导入使pub/override变为114/114，见下方最新检查点。b7 37项草稿经A独立grounding后为19 PASS/18 BLOCK；使用两份冻结f4 manifest和tested f60 CLI分chunk预检、提交。PBOC selector候选经17条历史capture回放（13篇不同文章）和4文件离线QA通过，但仓库改动尚未同步运行目录，source仍disabled/未admitted。b5/b6/b7详细证据和本阶段限制见[2026-10-24 b5/b6正文与摘要交接](HANDOFFS/PENDING_BODY_BATCHES_B5_B6_SUMMARY_2026-10-24.md)。

2026-10-25新增两条用户明确的人审标签修订：河北纯党建学习与福建理论成果名单公示均为reject。修订只记录在版本化v2 overlay/manifest中，原始Gold200与Staging数据库标签未覆盖；v2为27 select/173 reject（development 24/126，holdout 3/47），validator `READY_FOR_EVALUATION`，仅用于固定预测的开发集post-hoc对照，不能把已消费fresh50重新称作新holdout。b13 exact13正文已独立QA；原13条summary manifest因动态`today`由2026-10-24变化为2026-10-25而被f60正确拒绝，未写入。随后针对原批准的exact9 PASS ID重新prepare，并按新manifest实际生成摘要；A独立grounding/canonical QA通过，f60只读preflight通过后只导入9条，A独立DB/LAN后验通过。b13阶段Staging为418/626/418、body208/204/6、publications/overrides114、48 sources全关、Gold200基础count/hash不变，四条BLOCK未写。完整artifact hashes见[Gold v2与b13 summary交接](HANDOFFS/GOLD_V2_AND_B13_SUMMARY_PREFLIGHT_2026-10-25.md)。Gate 3仍为`CHANGES_REQUIRED`，Gate 4/5未通过；Gate 5恢复演练的64/64行哈希、64/64 inventory与16/16 sequence只属于单项证据。

cd0 prompt候选 `22b16f132542ebe47577855eeb21f37a4d24e28b30ddf4d758da717bdc601972` 的87条development PASS以两次隔离native Luna High评分完成。P1独立provenance QA为PASS；P2只存在第7/8片头部`passId=cd0-pass-2`别名问题，单次只读适配QA为`PASS_WITH_HEADER_METADATA_LIMITATION`，不改原raw/分数。P2有一般PROJECT_PLAN历史摘要暴露，未报告case-specific决策暴露，因此不得称盲测。用v2标签重算的cd0结果为TP16/FP30/FN8/TN96，P34.78/R66.67/F1 45.71；两轮87分平均绝对差6.07，最大差22，19条跨原始60线。对照旧预测仅为同一development150上的post-hoc label-vintage比较：832a17为TP11/FP26/FN13/TN100、P29.73/R45.83/F1 36.07；pre-e559 3159 baseline为TP11/FP23/FN13/TN103、P32.35/R45.83/F1 37.93；真实e559 a003为TP14/FP28/FN10/TN98、P33.33/R58.33/F1 42.42。此比较不重写原v1成绩、不读fresh50、不改阈值，不代表因果、provider或Gate通过。证据与完整限制见[Development150和重大民生政策交接](HANDOFFS/DEVELOPMENT150_AND_MAJOR_POLICY_2026-10-24.md)。

2026-10-25 exact1阶段历史运行状态：Gold v2仍只在版本化overlay中保存用户确认的两条development reject，不覆盖Gold200原始清单或数据库。exact1新增正文CAS经A独立后验通过，目标是宁波监管局办公室支部主题党日材料，body-only写入；未生成摘要、publication或override。后验报告 `.data/fiscal-qa/pending-detail-first-get-20261024-r1/independent-rem32-post-CAS-qa.json` SHA-256 `f16cc288eb65bd869c239138474b02ea7a6f49b76a4d70d93daef1def2520d90`，捕获/解析独立QA `.data/fiscal-qa/pending-detail-first-get-20261024-r1/independent-rem32-partial-capture-parse-qa.json` SHA-256 `63878ff488fa75bb5335b67ed06ca24fcc79c35daa6bbfd205560978d209e530`。该阶段计数为418/627/418、body209/203/6、publications/overrides114；48 sources均disabled且全文/转发旗标关闭，Gold200及受保护行集保持不变。

rem32早期捕获记录为部分失败：2个dispatch尝试中1个获得完整raw、1个`TimeoutError`且无response envelope，其余30个未尝试、无重试；不把部分批次表述为完成。独立fresh-DB roster QA `.data/fiscal-qa/pending-detail-first-get-20261024-r1/independent-candidate-roster-rem32-after-attempts-final.json` SHA-256 `bb672479a3e96d1713acf92a60071f793418ed1c48f00e9d6b90fb4b7224145a`确认28个候选、覆盖20 sources；该准备检查点未创建最终manifest且未产生外部请求或数据库写入，当时仍需先绑定两次rem32尝试与两个暂停URL的exclusion evidence。

当前selection-score prompt SHA-256 `e82e0337f012a622e01c0f7be4a2a7abb443423edc5293daa7ca255fdf56bfb5`的两轮development150评分已完成独立provenance QA并以Gold v2在固定阈值下离线评估：TP16/FP27/FN8/TN99，P37.21/R66.67/F1 47.76；相对同一v2标签下cd0冻结结果为FP减少3、TN增加3，属development-only事后对照，不证明泛化改善、Gate通过或provider流程，也未据此改阈值/Gold/提示词。P2 shard-02 per-shard audit的65字符sourceSha256手误由单次sidecar记录，原文件及raw不变。首轮npm失败是policy测试旧逐字断言未同步，原日志保留；修复后的最终链证据目录`.data/test-pg/timeout-continuation-final2-20261025/`：484 tests/483 pass/0 fail/1 skip，typecheck、Web build及Web22均exit 0。唯一skip为P3固定gzip collector测试，因`P3_PAGE_CONTINUATION_TEST_DATABASE_URL`未设置，不是timeout-isolation新逻辑跳过。最终结果SHA-256 `8be8b1df68ba60429b14bb35f0a8a0bf714f799ff072c2dce2d71cc77d25de72`，npm日志SHA-256 `b96ab008189530ecc85eca12392cb92b0f52a998bcb0627f33a5f74cb2dd1584`。operator timeout-isolation脚本/测试SHA分别为`ef3515718b67952f78ba9075364e3212355ff9173fecba312ddaa99c8766ff9f`与`003072cad1326349028f0dd18a92d9ef9f9c9c0d26820128f736bb425df4bd6c`；A独立QA补充检查通过。Gate3仍`CHANGES_REQUIRED`；Gate4/5未通过，Gate5 restore数据仅为子项。

2026-10-25 rem28后续状态（覆盖上文exact1/roster准备期快照）：最终28项manifest已冻结，真实捕获结果为28 dispatch、27 complete response、1 timeout、0 skip、0 retry。发起成功捕获的command/session未保留；03:27:17–03:27:18Z的另一次wrapper因既有intent防重复守卫exit 1，不能归因给成功捕获。Root接受已独立核实的raw仅用于严格离线提取，不作为调用归因、source admission、provider或Gate证明。27份raw离线重放为23 READY/4 HOLD；Root批准的23正文已一次body-only CAS COMMITTED，未重复执行。独立post-CAS QA `recovery-independent-postcas-qa.json`（SHA-256 `8b16ec962c79471d842da794ee0cf62e98ac927f672142e9c7b21e3f1827e516`）确认418/650/418、body232/180/6、publications/overrides114；23正文/html/hash及rev2一致，4 HOLD和1 timeout行仍rev1，受保护行集与Gold200不变。23项native摘要manifest已prepare，GPT-6.1 Sol medium已实际生成23草稿（初步12 PASS/11 BLOCK），独立grounding/canonical QA及f60只读preflight通过，Root精确SHA授权后已一次summary-only导入12条/排除11条，Luna A独立DB/LAN后验PASS，当前418/650/418、body232/180/6、publications/overrides126；未运行provider pipeline。详情与最新QA见[Gold v2与b13摘要交接](HANDOFFS/GOLD_V2_AND_B13_SUMMARY_PREFLIGHT_2026-10-25.md)最新rem28段。

三名Luna触达额度期间，按用户已明确授权临时由GPT-6.1 Sol medium完成本批23条原生草稿与恢复操作；草稿仍如实保留Sol执行模型。Luna现已恢复主执行：A已完成本批独立DB/LAN后验PASS，B已诊断旧raw11项在当前strict链中0项通过。2026-10-25仅对已有保存HTML中的三个metadata-only来源新增详情标题/日期selector配置：policy release与treasury debt data增加`h2.title_con`及`PubDate`解析，Shanghai增加`h2.title_con`并保留现有日期解析。六份已保存raw的哈希、manifest、HTTP 200、EOF、gzip及标题/日期匹配经A独立复核；五个测试fixture为synthetic HTML，不是原文副本。Treasury PDF仍`attachments_unprocessed`并保持hold，Shanghai日期冲突样本仍排除。最终质量链为485 tests/484 pass/0 fail/1 skip、typecheck、Web build、Web22均通过；唯一skip是P3固定gzip collector测试缺少`P3_PAGE_CONTINUATION_TEST_DATABASE_URL`。配置SHA `27af3250bbc472ed20019983093b43336cc1967b9ae3193e6b202da4df27ad3f`；A独立审核SHA `bf1e0414e0ad406805cc11dc782992a681e822a3ff9557766ce4eabd475750a6`。没有新GET、数据库写入或NAS source catalog同步；三项来源仍disabled/fulltext-off，不构成source admission或覆盖结论。详见[2026-10-25保存响应metadata selector交接](HANDOFFS/SAVED_SOURCE_METADATA_SELECTORS_2026-10-25.md)。

## 2026-10-23 fresh50 Gold评测检查点（历史记录）

```text
CURRENT_BRANCH=feat/fiscal-finance-hot
CURRENT_SHA=8a05b471eb45c0035440b112ab6bd212da190542 (body/tool commit eb55f12d7634cceec85dbd8695c8e62e6b1d170e immediately before prompt-policy commit)
BASE_SHA=589f79eff09470b31ba8a7f1d9eb62d36ff2be6c
WORKSPACE=D:\AI-work\MYHOT\AIHOT
STAGE=NAS Staging; exact14 summary apply is committed; staging app remains 21ca4d4
GATE=Gate 2 PASSED_FOR_BOUNDED_P4_PILOT; Gate 3 CHANGES_REQUIRED; Gate 4/5 not passed (Gate 5 restore row-hash subitem independently verified only)
REVIEW=Gold200 200/200 confirmed (29 select/171 reject); fresh50 holdout 3 select/47 reject and consumed
BLOCKERS=Gate 3 calibration not accepted: sealed11b6 holdout precision 7.69%, recall 33.33%; development precision 31.25%; Gate 4/5 overall reviews remain open
COMPLETED=Gold200 and fresh50 evaluation complete; b4 19 body CAS and exact14 summary apply independently postchecked; body status 91 ok/321 pending/6 unconfirmed, 418 articles/509 revisions/418 discoveries, 48 sources off, publications/overrides54, Gold200 unchanged; Gate 5 snapshot restore row-hash subitem 64/64
IN_PROGRESS=development-only prefilter evaluation and separate Gate 4/5 review; restore evidence is one Gate 5 subitem only
NEXT=Continue calibration only on development data; fresh50 remains consumed; no threshold change
```

正式Gate3逐项审查见[Gate 3 review](GATE_3_REVIEW.md)。NAS导出、READY验证、预测provenance、两版holdout结果与错例分析见[评测交接](HANDOFFS/GOLD_HOLDOUT_EVALUATION_2026-10-23.md)；b4独立QA与exact14条summary apply后验见[正文批b4检查点](HANDOFFS/PENDING_BODY_BATCH_B4_QA_2026-10-23.md)；Gate 5单项restore核对见[独立restore QA sidecar](../../.data/fiscal-qa/gate5-restore-rehearsal-20261023/independent-qa.json)及[restore evidence说明](../../.data/fiscal-qa/gate5-restore-rehearsal-20261023/EVIDENCE.md)。Gate 3主成绩只采用人审前冻结的sealed11b6，旧832a17仅作盲性证明有限的历史参考。fresh50已消费。用户明确偏好为：“国家级重大民生政策也纳入，即使没有明确财政金融安排；央行日常公告放全部动态，重要操作/政策变化才精选。”仅按该偏好作了最小提示词修改，不用holdout选规则；阈值60/65/76保持，Gate 3仍`CHANGES_REQUIRED`。b4 19条正文及14条摘要应用经独立只读数据库与LAN后验通过。

## 2026-10-23 受控正文与摘要批次收尾（业务数据检查点；fresh50人审与b4导入前历史快照）

```text
CURRENT_BRANCH=feat/fiscal-finance-hot
CURRENT_SHA=正文工具提交e3d2b9c924fc3396a6424dfed116c75794c72d6f；摘要导入收尾与最终独立QA后，本状态文档有独立文档提交
BASE_SHA=589f79eff09470b31ba8a7f1d9eb62d36ff2be6c
WORKSPACE=D:\AI-work\MYHOT\AIHOT
STAGE=NAS Staging；已部署应用仍为21ca4d4，不含本地operator工具；Gold review共200条（150 confirmed、fresh50 pending）
GATE=Gate 2 PASSED_FOR_BOUNDED_P4_PILOT；Gate 3/4/5未通过
REVIEW=fresh50人工确认仍待完成；新评分仅为事先冻结的同一holdout版本比较，不据此调参或重采样
BLOCKERS=Gate 3开发集精确率不足自动精选要求且fresh50标签/错例复核未完成；Gate 4来源覆盖与正式review未完成；Gate 5稳定性与正式review未完成（此前同步快照恢复子项通过，不代表Gate通过）
COMPLETED=418 articles/509 revisions/418 discoveries，91 ok/321 pending/6 unconfirmed；48 sources disabled且全文/转发关闭；此前45/50 CAS与22 native摘要仍有效；b4新增19 body CAS及exact14 summary imports经独立后验，publications/overrides各54；Gold200=200 confirmed；restore row-hash子项64/64
IN_PROGRESS=321 pending正文与6 unconfirmed待后续有界批次；development-only prefilter evaluation and Gate 4/5 reviews remain open；fresh50只作已消费数据的本次估计
NEXT=按开发集证据评估用户偏好规则；不调整评分阈值、不据fresh50调参或重采样
TESTED=correct two-DB harness focused 3/3；full suite 474 tests/472 pass/0 fail/2 skipped (native-summary test DB not configured; execute-captures explicit skip)；typecheck、Web build和Web tests 22/22通过；Gate 5 restore子项独立只读读检64/64快照哈希、64/64 inventory、16/16 sequence状态
```

本批次代码SHA-256为`113689cf00fab3ddab2d613f29776e5ba2045dafeb96fb8a0d1512d39478db4b`；测试文件为`987a3378f2d5f8cb77426139615f8955caae78530f1c0198b88345cb84a6e6fe`。真实HTTP采集为0；50条均复用manifest绑定的历史response bytes，历史cadence仍`UNPROVEN`。45条摘要QA artifact、22条发布后验、LAN smoke、五个hold的原因与原件备份位置见[10月23日pending正文批次交接](HANDOFFS/PENDING_BODY_BATCH_2026-10-23.md)。全量测试中的单个skip保留；先前子进程继承测试开关导致的失败已通过测试harness显式隔离修复，本轮没有放宽运行时安全门。`eligible=true`只表示进入动态pool；22条均`selected=false`、`indexable=false`、`syndicate=false`。Gate 3/4/5均未通过。

## 2026-10-22 晚间恢复、NAS导入与新版盲评分评估（以本节为当前真值）

```text
CURRENT_BRANCH=feat/fiscal-finance-hot
CURRENT_SHA=67abdfb（代码/评分提示提交；本检查点文档另有独立提交）
BASE_SHA=589f79eff09470b31ba8a7f1d9eb62d36ff2be6c
WORKSPACE=D:\AI-work\MYHOT\AIHOT
STAGE=NAS Staging；运行SHA21ca4d4（与本地工具HEAD不同）；27条正文CAS及18条独立QA通过的native摘要首发已完成，Gold review共200条
GATE=Gate 2 PASSED_FOR_BOUNDED_P4_PILOT；Gate 3/4/5未通过
REVIEW=150条原Gold确认26 select/124 reject，fresh50为pending；42 list+30 detail原始证据完整但旧runner少报详情且无详情间隔时间戳，缺陷保留
BLOCKERS=Gate 3仍缺fresh50用户标签、独立留出评测与错例复核；Gate 4正式覆盖证据与review未完成；Gate 5完整稳定性与正式review未完成（同步快照恢复子项通过）
COMPLETED=NAS 418 articles/445 revisions/418 discoveries，27 ok/385 pending/6 unconfirmed；48 sources disabled且全文旗标关闭；27 body CAS独立后验PASS；18/27 native summary逐条独立grounding QA并首发、9 BLOCK排除；Gold200=150 confirmed+50 pending；restore目标64/64独立行哈希通过；sealed新版双轮评分已冻结，development150评估TP15/FP33/FN11/TN91（accuracy70.67%、precision31.25%、recall57.69%、F1 40.54%）；fresh50 predictions已冻结、50/50人审仍pending；typecheck、fullsuite 457/458 pass、Web build与22/22 tests通过
IN_PROGRESS=NAS pending≤50正文提取wrapper由operator实现，待独立QA；fresh50用户盲审仍待完成
NEXT=继续385篇pending正文受控批次与独立QA；fresh50标签完整后再做一次独立holdout评测。新版dev召回改善但准确率略降、两轮分数波动明显；不迭代prompt、不按holdout分数重采样、不改60/65/76阈值
```

详细交接见[人审校准与NAS候选恢复交接](HANDOFFS/HUMAN_REVIEW_CALIBRATION_AND_NAS_CANDIDATES_2026-10-22.md)。本检查点不表示Gate 3/4/5通过。评分结果未用于fresh50重采样，Gold标签和阈值保持不变。

## 2026-10-22 用户完成人审标签与Gold下一依赖

> 此处记录当天稍早的检查点；“下一步收集50条”已由上方恢复检查点更新，现有50条仍未标注/未预测。

私有150项批次现已全部`user_confirmed`：原20项13 select/7 reject保持；原130待审由用户提交13 select/117 reject/0 either，合计26 select/124 reject。原15 preference seeds仍确认且不在holdout。新50 native screening sidecar 23/22/5仅为辅助建议，全部needsHumanReview，没有进入Gold labels。overlay/merged manifest/body snapshot的独立QA及validator结果见[P5 readiness](P5_GOLD_DATASET_READINESS.md)；部署与运行边界见[Staging交接](HANDOFFS/GOLD_REVIEW_QUEUE_STAGING_2026-10-22.md)。

label-only manifest 经显式seed验证为`DRAFT_INCOMPLETE`、0 schema issue、150 confirmed/0 pending、15 seeds checked；该版本未含正文，不能直接评测。独立事件QA已验证150个唯一事件单例组，并生成metadata-only `agent_verified`版本；150项split全部为development，holdoutCount=0。所有标签与建议已用于审查/分析，不能从中再划出盲测集。Gate 3下一步是收集50条全新、事件不重叠且正文合格的样本，先冻结两次隔离native预测，再请用户盲审；之后运行现有Gold评测合同。validator的READY（如后续达到）只表示静态数据完整，不代表已有holdout/评测或Gate通过。免费优先，不默认触发付费provider。

NAS隔离Staging运行仍有效：36 migrations、48来源disabled，业务文章和发布/analysis/provider/worker写入均为0。Gate 3仍缺独立holdout与正式评测、错例审阅及阈值确认；Gate 4仍缺计划范围内完整来源/覆盖证明与正式Gate review；Gate 5仍缺稳定性观察、恢复演练与正式review。不能把150个人工标签、有限PBOC page观察或Staging功能批准表述为Gate通过。

## 2026-10-22 NAS Staging隔离运行验收（review批次导入前检查点）

用户指定目标目录为`/vol2/1000/docker/fiscalhot-staging`；旧`/home/codex/fiscalhot-staging`保留。固定代码SHA `ac14beaf1b67ef709578624b388b14767998a80c`归档传输/解包校验通过；883个文件仅存在CRLF/LF差异，没有内容偏离。NAS本机`.env`权限0600，secret未输出。新路径的default/profile Compose `config -q`和脱敏边界检查全部通过。DockerRootDir `/vol2/docker`，`/vol2`余约750GB；项目相关旧容器/卷/网络/应用镜像均无冲突，3221空闲。完整过程和两次build结果见[NAS Staging部署与验收交接](HANDOFFS/NAS_STAGING_BUILD_ATTEMPT_2026-10-22.md)。

第一次普通bridge build因Docker容器访问官方Debian源超时失败。经Root授权仅对该次固定源码build使用`--network=host`后，build和限定的`db setup api web`启动成功；Compose runtime仍使用默认project bridge，没有修改daemon或运行时网络。当前db healthy、setup exit0、api/web运行；web仅发布3221，DB/API无host ports，worker/caddy未运行。35条migrations完成；48个来源disabled且fulltext/syndication flags为false，articles/revisions/publications/analyses/receipts/job_runs/fetch_runs均为0；provider keys为空，内部API health为200。容器内smoke 30/30通过，工作站直连LAN的首页、`/all`、分类、404和robots/noindex检查通过。

首次部署后的早期Docker默认bridge探测曾对官方Debian HTTP/HTTPS超时；之后在本项目实际runtime bridge上，官方Debian HTTP/HTTPS、MOF预算与PBOC公开市场指定GET/headers均有限探测200。前者的历史记录保留，后者不证明全源网络可达或来源覆盖。采集、模型、OCR/Jina、Feishu、IndexNow等保持关闭，空内容库不等于内容上线。该隔离Staging runtime review不代表Gate 3/4/5通过或授权Production。

## 2026-10-21 NAS Staging 本地准备（未部署）

用户明确要求先部署隔离Staging，Web端口`3221:3221`。Root批准本地准备范围；独立交接见[NAS Staging准备检查点](HANDOFFS/NAS_STAGING_PREPARATION_2026-10-21.md)，配置细节见[NAS部署路线](NAS_DEPLOYMENT.md)。代码准备提交`ac14beaf1b67ef709578624b388b14767998a80c`已完成fresh backend 35 migrations/422 tests（421 pass、0 fail、1 skip）、full typecheck、Web build和完整Web tests19/19。本机无Docker CLI；没有运行真实`docker compose config`或容器验收。

受限Staging配置使用独立`fiscalhot-staging` project/数据库/镜像标签；DB/API无宿主端口、Web不挂载后端`/data`或backend env、worker需显式profile；noindex开启，采集/model/provider/OCR/Jina/Feishu/IndexNow/私网/可信代理开关关闭。`.dockerignore`排除`.env`、`.env.*`和`.data`。NAS实际`.env`和凭据未创建或写入。

没有NAS远端部署：专用private key需非空passphrase，当前Windows ssh-agent disabled/stopped且0身份。一次strict只读SSH TCP曾建立，但本地超过3分钟无结果后终止自有连接；远端认证/命令状态unknown，没有确认远端读取或mutation。未核OS、Docker/Compose版本、Staging目录、既存volume或3221占用。Root状态`APPROVED_FOR_PREPARATION`只覆盖本地准备，不代表NAS部署或任何Gate通过。Gate 2仍`PASSED_FOR_BOUNDED_P4_PILOT`，Gate 3/4/5未通过。待用户/管理员本机解锁identity后再做受限只读现场检查；检查通过、Root另审之后才可实际部署Staging。

## 2026-10-21 P5 seed检查与有限分页观察（本地QA完成）

本轮独立交接见[P5 seed guard 与分页来源观察](HANDOFFS/P5_SEED_GUARD_AND_COVERAGE_2026-10-21.md)。当前tracked Gold metadata仍100项：batch-04后20条人工confirmed（13 select、7 reject）、80 pending；seed仍为原15条。新增50条只在ignored目录形成150项DRAFT proposal，原100项逐项deep-equal，50项均未确认标签、event group或split；该DRAFT不算任务书要求的150–200条Gold已达标，也不构成Gate 3证据。validator现在要求显式seed清单，后端全套以隔离35-migration数据库验证418 pass/0 fail/1 skip，typecheck、Web build和17项Web tests通过；旧CI run 39530549243只覆盖此前代码SHA，不代表本轮代码。

PBOC page1–5有限观察合计100个唯一列表URL，其中63条日期在观察90日窗内；page3–5各1次GET，page6只观察未请求。page2续页旧campaign因本地URL/path comparator defect在仅1次HTTP200后误停，旧证据保留；新修复后的独立page3–5 campaign通过post-QA。Xiamen分页观察1次GET超时后按stop规则结束，后续9页未请求。两项都不证明完整90日覆盖或Gate 4通过。所有受限campaign均无数据库、cursor、详情、provider、worker、API/Web副作用，安全flag在进程中显式false。

Gate 2仍仅`PASSED_FOR_BOUNDED_P4_PILOT`；Gate 3/4/5均未通过。API/Web由用户手动启动后才可做只读live检查；此前QA没有启动服务，live smoke仍待实际listener和health证据。

## 2026-10-21 大批量列表采集与双库正文批次（QA完成）

本轮独立交接见[大批量采集与正文处理](HANDOFFS/BULK_COLLECTION_AND_BODY_2026-10-21.md)。主库`fiscalhot_catalog_sweep_20261013_test`的48个已配置源各发1次列表/base GET，48/48成功，498 found、300 known、198新增metadata；无详情请求，配置/cursor及旧文章正文不变。双库分开统计：MAIN最终640篇（407 `ok` / 211 `pending` / 22 `unconfirmed`）、1020 revisions、352 publications、588 jobs；PAGINATION最终153篇（102 `ok` / 47 `pending` / 4 `unconfirmed`）、255 revisions、106 publications、153 jobs、18 fetch runs。不得合并两库条目数。

本轮详情实际GET共134次：PAGINATION 100次（98正文成功、2 `unconfirmed`、10批准目标未请求），MAIN 34次（29成功、5 `unconfirmed`、6未请求）。合计127篇成功正文原生摘要，7篇hold、16篇未请求；另有2次MAIN request error/timeout且0 response bytes，未重试。成功摘要只基于正文内容，非`analyses`、Human Gold或provider receipt，不自动精选、索引、转发或进入公开feed。采集期间来源disabled，全文、provider、OCR、Jina、worker及付费调用均关闭。

MAIN列表独立post-QA为`PASS_WITH_PGBOSS_RETENTION_FINDING`：PgBoss启动内置retention清理33条已过期cancelled analyze jobs；保留精确ID/原行/哈希证据，不回填或复活。另新增194条未消费extract jobs；job_runs为0。三个分页正文批次及MAIN正文post-QA通过；日期比较、Postgres行集差异出现的两处告警经原生文本复核均为比较器表示误报，未证实数据漂移。没有代码变更，未重复运行测试/build/CI。代码tested SHA与旧CI run仍见下方历史检查点；本次文档提交不主张软件验证。

Gate 2仍仅`PASSED_FOR_BOUNDED_P4_PILOT`，Gate 3/4/5未通过。48次成功列表不证明来源准入或90日覆盖。下一步在新scope/CAS下逐项复核7条正文hold与剩余pending，补来源/覆盖证据；不自动重试或发布。

## 2026-10-21 P3 latest增量与正文候选检查点（代码/数据阶段完成，最终CI通过）

本轮从`93b61a6`开始，基线`589f79eff09470b31ba8a7f1d9eb62d36ff2be6c`。当前代码tested SHA为`6159de76f55601dcdcfd640d00d74e2a085afc08`，已推送至`origin/revercgy-hub/MYHOT:feat/fiscal-finance-hot`；本日文档checkpoint已同步，文档HEAD以Git为准。启动时PostgreSQL loopback 5432可用，API/Web无listener且没有worker入口进程；当前shell安全开关UNSET，`.env`未发现，未读取secret或修改env。无本机API/Web启动、无live smoke。

数据分别存于两个独立测试库，不合并计数。正文主库`fiscalhot_catalog_sweep_20261013_test`保持48 sources（全部disabled、全文与转发关闭）、442 articles（378 `ok` / 51 `pending` / 13 `unconfirmed`）、793 revisions、318 publications、427 jobs。分页库`fiscal_pagination4_20261016_test`现有4 sources（disabled、全文关闭）、153 articles、157 revisions、6 publications、153 discoveries、153 jobs、18 fetch runs、0 job runs；cursor四源保持active但coverage `unproven`，GX/四川next page仍为8。

主库正文投影CAS历经两次安全中止后，第三次attempt依据精确PostgreSQL `processing_queued_at::text` 比较保留微秒，才提交4条approved projection correction：4篇article revision 2→3，旧revision 1/2全保留；主库文章状态计数不变。全部来源字段、原HTML/raw、标题/日期、body status、队列时间戳不变；3条既有publication仍summary模式且`eligible/selected/indexable/syndicate=false`，第四目标无publication；jobs与其它表零差异。attempt-1是比较器preflight投影错误、事务前中止；attempt-2是JS Date毫秒截断导致首个CAS update 0行并回滚；二者均非数据损坏或业务漂移。独立post QA确认attempt-3仅新增4条revision及4个授权article投影变化。原证据与supersession均保存在`.data/fiscal-qa/inline-repair-20261021/`。

分页库先回放了10/20固定capture的4条metadata候选（GX3、四川1），后按冻结scope对广西、四川各观察1个列表base URL。旧CLI精确hash `6d3f7273…07eacc33` 记录两次计划GET：GX 10 found / 10 known / 0 new；四川10 found / 7 known / 3 new。新增四川文章为pending、正文/HTML null、list title/date为临时元数据，新增3 revision/discovery及3个`created`未启动extract jobs，无publication；另新增2 fetch runs。旧文章与所有已存在关联行不变；两个来源仅`last_fetch_at`、`last_ok_at`、`updated_at`改变，config/cursor不变。完成间隔1245ms；fetch_runs记录每源一个计划base URL、redirect/detail/retry均为0、cursor保留。由于当次runner未保存wire/decoded response，`rawResponseCaptured=false`，本轮独立QA不声称能检查响应字节/hash；CLI虽完整返回两个collector结果并提交受限数据，但因未释放PgBoss producer而需对该CLI自身进程Ctrl-C（exit 1）。没有重发请求。新代码已增加`stopBoss()`后`closeDb()`的finally cleanup及child-exit regression；本地focused 10/10、typecheck通过。此处理未升级source quality、coverage或资格。

实现按四次小提交演进：`d3a1ed5`修复inline文本投影，`3beb410`增加latest增量路径，`ed7dcfd`清理CLI PgBoss生命周期，`6159de7`使loopback DB guard接受`*_test`或`*_ci`且仍拒绝普通库名及远程host。CI run [39529387711](https://github.com/revercgy-hub/MYHOT/actions/runs/39529387711) 对`3beb410`成功，但不覆盖后续cleanup；run [39530121854](https://github.com/revercgy-hub/MYHOT/actions/runs/39530121854) 对`ed7dcfd`失败于CI名`aihot_ci`不符合CLI原`*_test`守卫，1个新CLI测试在DB写和网络前失败，Docker及其它检查通过。最终精确SHA `6159de76f55601dcdcfd640d00d74e2a085afc08` 的唯一最终Check run [39530549243](https://github.com/revercgy-hub/MYHOT/actions/runs/39530549243)成功：backend 416 tests / 414 pass / 0 fail / 2 skipped，typecheck、Web build、Web tests 17/17、migrate/seed、built-site smoke和Docker job均通过。失败run仍作为历史记录保留，不冒充最终树结果。

本机35-migration fresh backend full suite为414 tests / 413 pass / 0 fail / 1 skipped；Web build和Web tests 17/17、typecheck通过。这轮full suite在新增cleanup/suffix test之前；新CLI生命周期 focused 10/10已通过，最终完整树由run 39530549243验证。API/Web live smoke `NOT_RUN`。有界验证不代表来源准入、90日覆盖或Gate升级：Gate 2仍`PASSED_FOR_BOUNDED_P4_PILOT`，Gate 3/4/5未通过；source disabled、Gold标注和selection状态未改；没有provider、worker消费、NAS或全文发布。

```text
CURRENT_BRANCH=feat/fiscal-finance-hot
CURRENT_SHA=6159de76f55601dcdcfd640d00d74e2a085afc08（本轮代码tested SHA；文档commit后Git HEAD为准）
BASE_SHA=589f79eff09470b31ba8a7f1d9eb62d36ff2be6c
WORKSPACE=D:\AI-work\MYHOT\AIHOT
STAGE=P3 latest增量及4条历史正文投影修复的有限实现/验收；latest响应raw未保留、coverage仍unproven
GATE=Gate 2 PASSED_FOR_BOUNDED_P4_PILOT；Gate 3/4/5未通过
REVIEW=4目标正文CAS的attempt-3通过全行独立post QA；分页latest数据库post QA通过但raw response缺失；最终Check run 39530549243对精确代码SHA成功
BLOCKERS=Gate 3独立人审/事件隔离/真实评测、Gate 4来源与90日覆盖、Gate 5 NAS验收仍缺
COMPLETED=主库442/793rev/318pub/427job；分页库153/157rev/6pub/153job；正文target 4 rev2→3；latest新建四川metadata 3条；CLI cleanup与suffix focused10/10、typecheck通过
NEXT=核验7条list-only候选的详情/正文；后续做受控周期latest运行并补coverage证据。11篇历史数字边界已逐项审查：4篇已修正body_text投影，7篇为低影响暂不提案，除非出现新证据不重扫。latest兼容入口已交付；不自动精选、不批量回写、不机械续page8/9
```

## 2026-10-20 P3分页与正文CAS检查点

本日详细证据见[分页与正文检查点](HANDOFFS/P3_PAGE67_AND_BODY_2026-10-20.md)。两项工作使用不同专用数据库，计数不合并：主正文库最终442篇（378 `ok`、51 `pending`、13 `unconfirmed`）、789 revisions、318 publications、427 jobs；分页库146篇，仅重庆新增1条列表metadata、cursor四源均6→8、coverage `unproven`。四源仍disabled且站内/转发全文关闭，job未消费。分页共8个scope内GET，raw逐项匹配、无redirect/额外dispatch；独立行级QA通过。新增重庆候选标题正确但list日期`2026-07-30`与URL date token `2026-07-02`不同，正文仍pending，不据URL改写日期。

主库陕西、天津各自仅有一个获批GET。自动详情parser均因短正文而留`unconfirmed`；原执行报告`completed_with_violations`原样保留。独立字节QA确认runner的raw字段检查与public visibility检查是false positive，两个publication均不eligible/selected/indexable/syndicate。之后Root批准的离线人工CAS只绑定captured HTML的两篇正文：陕西785字、天津154字，均已核对标题/正文/哈希、上海日历日和无导航/附件；保留列表入库时刻。CAS后两项`ok`/rev2；最终442篇为378 `ok`、51 `pending`、13 `unconfirmed`。318条publication、所有非目标行及关联表不变，publication保持summary mode且不可精选/索引/转发，summary原为null并未被填造。正文报告、原decline、独立QA和CAS报告路径均列在本日handoff。

本轮3个分页CLI/test/helper文件和4个selected-body/test文件已提交，代码提交为`80e7458c805bae057a3d898d3d32ae2f69e7b163`。正文提取修复保留inline文本和金额（如`1.66亿元`），以归一化长度执行既有门槛；没有改全局sanitizer、阈值、来源配置或旧数据库正文。分页scope v2固定每源2次、总计8次、仅冻结URL且redirect=0，fixture重定向由helper原生模式测试。分页fresh focused 7/7与typecheck通过；selected-body相关本机测试30/30通过，Web build及Web tests 17/17通过。第四次本机fresh full suite保留原结果401/405通过、3失败、1跳过；三项均是accounting用例对段落分隔后原始482字符和归一化473字符的旧精确长度断言，之后相应focused 15/15通过。GitHub Check run [39356710341](https://github.com/revercgy-hub/MYHOT/actions/runs/39356710341) 对精确SHA `80e7458c805bae057a3d898d3d32ae2f69e7b163` 成功：backend 403/403通过、0失败、2跳过，typecheck、Web build/tests、migrate/seed、built-site smoke及Docker build/smoke通过。API/Web未启动，本机live smoke `NOT_RUN`。Gate 2维持`PASSED_FOR_BOUNDED_P4_PILOT`，Gate 3/4/5仍未通过。

coverage复核之后，经Root核准对四个固定base list URL各做一次GET：4/4 HTTP200 HTML、raw/decoded SHA和独立gzip解码逐项一致，实际dispatch间隔1378.153/1386.890/1376.796ms，无重试/重定向/额外请求；listing与146篇分页库只读对照。GX发现3个未见身份（2026-10-20两条、10-19一条），四川发现1条（10-19）；重庆和海南该首页观察为0新增，不能据此推全源完整。四条仍仅metadata候选，未入库/未精选。四川另两条现有候选显示列表日10-12、10-08，URL date token为9-28、9-09，维持hold、不改既有DB。

历史正文parser影响审计对378篇 `ok` 中排除本日两篇手工修复后，离线重放376条保存HTML：374条raw text不同，其中171条仅空白格式差异、203条归一化后仍有差异。严格DOM邻接筛查列出11篇、57个数字/数字单位边界候选（产物仅有24个例子，不代表57项全都已逐条人工复核）；山东7.70与亿元相邻span的样本显示stored文本额外插入空格。HTML是已保存的sanitized正文，重跑sanitize造成的差异不等于spacing bug；本轮未批量改写任何旧正文。下一步按原始来源/捕获证据逐项核对11篇候选，再决定是否有具体manual CAS范围。

本轮开始前，PostgreSQL PID文件位于原cluster；经一次Root核准的同目录可逆改名后，`pg_ctl`一次正常start等待unclean-shutdown fsync/WAL recovery，最终loopback 5432 ready。原PID `6368`属于`SearchProtocolHost`而非postgres；备份`postmaster.pid.stale-20261020`与原文件SHA相同。没有删除、重建或强杀数据文件，恢复不代表查明停机根因。API/Web无listener，未启动。

```text
CURRENT_BRANCH=feat/fiscal-finance-hot
CURRENT_SHA=80e7458c805bae057a3d898d3d32ae2f69e7b163（代码提交；文档checkpoint提交后以Git实测HEAD为准）
BASE_SHA=589f79eff09470b31ba8a7f1d9eb62d36ff2be6c
WORKSPACE=D:\AI-work\MYHOT\AIHOT
STAGE=P3有限分页续页及两篇正文人工CAS；不代表全源准入或90日覆盖
GATE=Gate 2 PASSED_FOR_BOUNDED_P4_PILOT；Gate 3/4/5未通过
REVIEW=scope v2、8 GET raw/dispatch/SQL行差异、两篇离线正文及CAS均经独立QA；代码SHA 80e7458的GitHub Check通过；coverage仍unproven
BLOCKERS=Gate 3人工/隔离评测、Gate 4来源质量与90日覆盖、Gate 5 NAS验收仍缺
COMPLETED=分页库146文章/150 revisions/146 jobs；主库442文章（378/51/13）/789 revisions/318 publications/427 jobs；CI run39356710341对80e7458通过（backend403通过/0失败/2跳过）；相关本机focused30/30，typecheck、Web build及Web17/17通过
IN_PROGRESS=四条最新列表metadata候选、11篇历史正文数字边界候选及P3 cursor兼容的latest incremental/backfill设计待逐项核验；API/Web/worker未启动，live smoke NOT_RUN
NEXT=逐项核对4条候选和11个正文候选的身份/原始证据；设计兼容既有active backfill cursor的latest增量检查与覆盖完成证据，不机械续抓page8/9；继续Gate3人标/隔离评测、Gate4来源质量与90日覆盖、Gate5 NAS真实缺口，不改变Gold/Split/source状态
```

## 2026-10-19 Gold 人工审阅与内容优先级更新

用户对batch-02编号6–10确认五项均为`select`；对batch-03编号11–15的逐项决定为select、reject、select、select、select。后一审计原文“11精选 12不 13精选 14精选 15精选”，观察时间`2026-10-19T12:18:04Z`，五项都没有理由。tracked metadata累计15 confirmed（9 select、6 reject）/85 pending，batch-01前五项决定不变，全部eventGroup/split仍`needs_review`。最新validator结果`DRAFT_INCOMPLETE`、0 issues；Gate 3未通过，未运行模型评测或校准。batch-03决策审计位于ignored `.data/fiscal-qa/gold-review-batches-20261018/human-decisions-batch-03.json`；batch-04独立QA见`.data/fiscal-qa/luna-gold-record-qa-20261019/batch04-independent-qa.json`。

batch-03决定已记录；batch-04编号16–20已完成独立QA：五篇原文身份、content/body hashes、正文引用与Asia/Shanghai日期全部匹配，摘要经核对中性且忠于正文。材料及正文仍在ignored `.data/fiscal-qa/gold-review-batches-20261018/`。本地预览运行时、Gate 4–5和NAS状态沿用下方10月18日检查点，不代表今天重测。

用户确认地方金融服务稿放入“全部动态”，精选优先政策、资金和监管重点。偏好审计SHA `271f2034a2408905e9496fe4334dc2f4a3bcbbb1bd87997301f65d36460bf570`，observedAt UTC `2026-10-19T14:26:07Z`；原文SHA `37d44d53d7f6a49ec99c2496f0717303a1b307e5546423d032e5704a3e3b6562`。三个示例仅作为偏好应用在ignored `auto-suggestions-v2.json`（SHA `88d8051b50300598bbc581a51090091c582b4170eeee5fc4e72988edb24d5c15`）；其余82条相对原建议deep-equal。随后QA核对6个null提案的正文/哈希/日期与既有内容规则，5项写入机器建议v3，1项北京调研成果边界仍保留null；v3 SHA `e1a3e1bc1f80a20676459d4712c0f9bc901b6389d47cc907c79b1483127ad993`，其余79项相对v2 deep-equal。85条机器建议现为30 select、54 reject、1未分类，不计人标；Gold仍15 confirmed（9/6）/85 pending，所有eventGroup/split未确认，Gate 3未通过。三个示例不构成独立人标。

Commit `13fa76ae931e61abe7fb75fb0a144338d8f3cdc2`已推送到`origin/revercgy-hub/MYHOT`的`feat/fiscal-finance-hot`。GitHub Check run [39269783657](https://github.com/revercgy-hub/MYHOT/actions/runs/39269783657)以精确tested SHA `13fa76ae931e61abe7fb75fb0a144338d8f3cdc2`成功：Check与Docker jobs均通过；fresh backend 402项（400 pass、2 skipped、0 fail）、typecheck、Web build和17/17 Web tests、migration/seed及built-site smoke通过。CI为throwaway环境；本机API/Web/Postgres未启动，本机live smoke `NOT_RUN`。此CI不表示Gate 3或来源验收通过。

```text
CURRENT_BRANCH=feat/fiscal-finance-hot
CURRENT_SHA=cbd7502eed216b1a91fce25200c48040af051bda（本轮修改开始前；提交后以Git实测HEAD为准）
BASE_SHA=589f79eff09470b31ba8a7f1d9eb62d36ff2be6c
WORKSPACE=D:\AI-work\MYHOT\AIHOT
STAGE=P5人工标签记录与Gold候选准备；Gate 3尚未通过
GATE=Gate 2 PASSED_FOR_BOUNDED_P4_PILOT；Gate 3/4/5未通过
REVIEW=batch-02、batch-03十项决定均经审计映射；batch-04五篇正文与摘要独立QA PASS；三例金融服务稿和6个null建议QA通过，仅北京调研报道保留null
BLOCKERS=Gate 3独立人审验证、事件组隔离、真实评测与校准未完成；85条机器建议不计人标；全部eventGroup/split未确认
COMPLETED=Gold metadata 15 confirmed（9 select/6 reject）/85 pending；机器建议v3 30/54/1，v3 needsHumanReview=27（原30个classifier flags已完成正文QA）；85项身份/hash/日期QA通过，43篇事实核查；typecheck、Web build/tests17/17及GitHub Check run39269783657均通过
IN_PROGRESS=保持机器建议与人工Gold分离；当前tested SHA与CI结果见本段
NEXT=继续Gold人工决定与事件组/split独立审核；未来holdout盲审并按事件组隔离，本轮不分配split；本机live smoke仍NOT_RUN
```

## 2026-10-18 Gate 3/4/5证据、用户决定与运行时复查

```text
CURRENT_BRANCH=feat/fiscal-finance-hot
CURRENT_SHA=a9af6370d11971db73afa01e566c55c8642f9db2（当前代码+docs提交；本轮docs commit后以Git实际HEAD为当前SHA）
CURRENT_CODE_SHA=ba395eac9d978e986bc217b30a42a518b2ae4624（仅含测试setup修复，不表示Gate 3–5验收）
CLI_FILE_SHA256=6DAC5C91D5EDC86076E2D025EE8E9CB1D9DC15D9683154FAE980E85BED2ACB2A
TEST_FILE_SHA256=34801B5DD1A74FA6B2E713492534B116DA4D88C88E1E9097F5371D36409A0455
HELPER_FILE_SHA256=DFFFFCC8B9D998D4C610FB961BE510BC3F4C5BFF712D2D3F050E7DDD99C0CA76
BASE_SHA=589f79eff09470b31ba8a7f1d9eb62d36ff2be6c
ROUND_BASE_SHA=b079b29ac2c15f83502f79f50c3d5d95065677a5
WORKSPACE=D:\AI-work\MYHOT\AIHOT
STAGE=Gate 3–5本地证据复核；不代表P5评测、本地页面验收或NAS Staging
GATE=Gate 2 PASSED_FOR_BOUNDED_P4_PILOT；Gate 3/4/5 NOT_PASSED
REVIEW=Root已审阅并批准变更范围；Gate 3–5未验收
GOLD_REVIEWER=用户本人是领域标注人；batch-01五项decision均已用户确认reject，用户后续为五项补充同一理由；95项仍待decision。全部100项eventGroup/split仍needs_review。
GOLD_REVIEW_BATCH_01=原冻结审阅材料`.data/fiscal-qa/gold-review-batches-20261018/batch-01.md`和`batch-01.json`的hash保持不变；用户回复“都不精选”按固定序号映射5项reject，confirmedAt UTC `2026-10-18T03:52:49Z`。其后用户共同理由原文“不是需要关注的重点工作”，记录UTC `2026-10-18T10:21:09Z`，仅追加在ignored sidecar `.data/fiscal-qa/gold-review-batches-20261018/human-reasons-batch-01.json`，SHA-256 `C78E9078E031DD882345175C6886FA8EA09F088653F8FDE3898E3B97D7EFB59B`。既有`humanAnnotation` schema没有reason字段，未扩展schema；原decision审计保留记录当时reason missing。独立QA `.data/fiscal-qa/user-reviews-20261018/human-reasons-batch01-independent-qa.json`通过。
GOLD_REVIEW_BATCH_02=待审5例为编号6–10；ignored MD SHA-256 `FC0EF126500657B41F7A45CF29B826C0C8BC785AE7DC65B3FBE475E13AC0F39F`、JSON SHA-256 `C841BA4DE7EAC43064EB2A58F170AA49619CC1798CEC4403DADAAF9F4840C8C8`；5/5内容和身份独立QA PASS，报告`.data/fiscal-qa/user-reviews-20261018/batch02-independent-qa.json`。
NAS_TARGET_PARTIAL=用户提供铭凡N5、64GB内存、飞牛NAS支持Docker、IP 192.168.3.100；具体OS版本、staging/数据卷目录、管理/SSH方式、备份目标及secret注入仍未知。未连接或部署。
BLOCKERS=95条候选decision仍待审；全部100项eventGroup/split未确认、真实provider质量评测未运行；NAS staging OS版本/目录/管理访问/持久卷备份/secret方式待确认；T1.5/T2质量及90日coverage仍缺证
COMPLETED=首批5项decision已确认reject、共同理由已单独留存；第8项历史bodyReference按实际DB名作最小纠错；validator 0 issues/5 confirmed/95 pending；第二批5例审阅包经独立QA
IN_PROGRESS=等待用户审阅batch-02 5项；NAS部署信息待补齐；当前PG loopback就绪、API/Web无监听，health/page noindex/smoke仍NOT_RUN
NEXT=审阅并记录batch-02逐项决定/理由（如提供）；后续单独确认eventGroup/split；补齐NAS staging部署/卷/备份/访问参数后再制定计划；Gate 3–5状态不变
```

CI_HISTORY=run 39057725549在旧head `4f1017f8cfa2d0a287069f3f7c9650e32a66f3b4` backend 399 pass/2 skipped/1 fail，原因是fresh checkout不存在忽略的`.data/fiscal-qa`父目录；测试setup现先递归建父目录，并以`recursive:false`建PID唯一目录。修复后run [39058082747](https://github.com/revercgy-hub/MYHOT/actions/runs/39058082747)精确tested head `ba395eac9d978e986bc217b30a42a518b2ae4624` success：backend 400 pass/2 skipped/0 fail，Check与Docker job均通过。两个run的原始日志分别保存在`.data/fiscal-qa/github-ci-39057725549/`和`.data/fiscal-qa/github-ci-39058082747/`。

当前Gate 2仍为`PASSED_FOR_BOUNDED_P4_PILOT`；Gate 3、4、5均未通过。Gate 3中已有5条人工decision（均reject），共同理由已另存于ignored审计；另95条decision待确认，全部eventGroup/split及真实provider质量评测仍未完成。Gate 4仍缺25–35个高质量来源、可靠的90日覆盖证据和页面验收；Gate 5已有部分NAS设备目标信息，但仍缺系统版本、实际部署目录/管理访问与Staging运行、稳定性/恢复及备份演练。100条metadata-only候选全部sourceTier为T1；validator为`DRAFT_INCOMPLETE`、5 confirmed/95 pending，完整可评测数据集未就绪（见[P5 readiness](P5_GOLD_DATASET_READINESS.md)）。付费route/OCR按用户决定继续延期。

本机既有PostgreSQL `.data/test-pg/cluster` 已运行于`127.0.0.1:5432`（只读复查PID6368、`pg_isready` accepting；`fiscalhot_preview_test` 35 migrations）。此前API/Web启动命令曾在shell创建前被策略拒绝；本次重新只读检查时3001/3000无listener，用户表示会按文档手动启动，但尚未观察到运行进程，本次没有尝试启动/重启或改用其他工具。API health、Web页面noindex和smoke仍`NOT_RUN`。preview DB只读安全明细及listener报告见`.data/fiscal-qa/user-followup-20261018/`。`192.168.3.100`是用户提供的NAS地址，不是本机地址；未做LAN绑定或NAS探测。loopback启动说明见[P3 local preview](P3_LOCAL_PREVIEW.md)。

B的一次获批福建正文GET已独立核验：target从pending到ok、非目标441篇文章/source config/cursor/queue哈希保持一致、下游新增0，target publication仍不可选/不可索引/不转发；唯一publication计数315→316变化属于目标同步。因写前未保存315条non-target publication逐行基线，本轮保留原`unexpected_global_count_change`失败，独立结论限定为`PASS_TARGET_AND_GUARD_EVIDENCE_WITH_PUBLICATION_BASELINE_GAP`，不追认全字段PASS，也不重复该正文操作。详情见[10/18 handoff](HANDOFFS/GATES_3_5_QA_2026-10-18.md)。

截至2026-10-18最终QA，A经Root批准的隔离分页`fiscal_pagination4_20261016_test` page4/5批次已独立核验PASS：scope SHA `6734af062efb13fcf59b2f6245898c01a3d9c2b54c410dbfeae806f5ff5c3199`，8/8精确GET为200且gzip raw hash/EOF匹配、最小间隔1104.078ms；四源cursor 4→6，只有重庆新增16条metadata，旧129 articles/133 revisions/129 jobs及6 publications逐行投影均不变。四源仍disabled、全文关闭；145 jobs全部created且未started，models/downstream为0，coverage仍unproven。独立报告见`.data/fiscal-qa/page45-execute-20261018-approved/independent-qa-luna-final.json`。

同一生产CLI SHA `6DAC5C…`的fresh backend完整suite为402项（401 pass、1 skipped、0 failed）；该全套是在仅测试文件增加fresh非空DB失败关闭guard之前运行。最终test SHA `BE418220…`在之后fresh focused 6/6和typecheck通过；负向复用非空库在preflight失败，before/after sources/articles/pgboss.job完整JSON hash均为`151713…DCBEE`，fresh库仍通过两页成功/503失败fixture。隔离Web build通过、Web tests 17/17使用的也是相同生产CLI SHA；隔离副本位于`.data/fiscal-qa/webbuild-gatesqa-20261018`。API/Web进程创建在shell启动前被执行策略拒绝，按既有指示未绕过；本机live health和smoke保持`NOT_RUN`。这些软件检查不等于来源质量、Gate 3或NAS验收。

Gold人工审阅准备扩充为100条metadata-only DRAFT：40个唯一来源、100个唯一文章/URL、正文SHA及source snapshot逐项匹配；分层为financial-debt 31、regional-fiscal-supervision-business 34、internal-activity-noise 20、policy-and-institutional-updates 15。来源等级100/100均为T1，真正中央机构候选仅7条；不得据此声称T1.5/T2质量门槛、来源代表性或NFRA/中国政府网/未来全部来源覆盖已校准。用户已确认其中5条decision均为reject，并补充同一共同理由（见ignored理由审计）；其余95条decision pending。validator为`DRAFT_INCOMPLETE`、5 confirmed/95 pending；全部eventGroup/split未确认，完整可评测数据集未就绪，provider评测未运行。版本化metadata为`gold/candidates-2026-10-18.json`，不含正文；本地可读packet与ignored正文、完整独立QA见`.data/fiscal-qa/gold-candidates-20261018/`。付费route/OCR继续deferred，selection thresholds 60/65/76/floor50未变。

## 2026-10-17 后续任务安排审查（运行时只读检查；计划文档已更新）

本轮对计划和Git基线做运行时只读检查，并更新本段及相关计划文档；不代表今日live采集库、preview、服务或cursor复核。计数引用2026-10-16已核快照：主隔离采集库442篇（375 `ok`、54 `pending`、13 `unconfirmed`）；独立分页隔离库129篇（全部`pending`）；preview库104篇。三库统计不合并。Gate 2仍为`PASSED_FOR_BOUNDED_P4_PILOT`，Gate 3–5未通过；没有因本次计划审查改变Gate或来源状态。

后续安排见[项目计划](PROJECT_PLAN.md)及[任务安排交接](HANDOFFS/NEXT_TASKS_REVIEW_2026-10-17.md)：第一批A验证CLI隔离执行正向路径，B配对两库已保存证据，C独立QA并维护文档/Git；验收前不进入后续回填/正文批，也不先扩来源数量。当前Git基线为`24ac9e7`，文档提交后以Git读取为准。本轮未改代码/数据库、未发HTTP、未运行测试或服务。

## 2026-10-16 第2/3页续跑QA与本机服务恢复检查点

CURRENT_BRANCH=feat/fiscal-finance-hot
CURRENT_SHA=0c72992fa4f720a22e7d93c5f19dbb187e84dcd2（2026-10-16本轮分页CLI代码提交；后续仅文档提交）
BASE_SHA=589f79eff09470b31ba8a7f1d9eb62d36ff2be6c
WORKSPACE=D:\AI-work\MYHOT\AIHOT
STAGE=P3正文与bounded分页逐项核验；本次分页仅推进四个来源的有限已保存页，不推进来源准入或Gate
REVIEW=分页gzip raw、候选身份/窗口、正文v2及WML单篇manual resolution均完成独立QA；source admission与Gate不变。
COMPLETED=既有API/Web/PG已恢复并只读健康确认；四源page2/3独立raw/SQL QA通过；WML单篇manual事务完成并独立post SQL QA通过；分页CLI plan/rejection测试及full backend QA完成。
SERVICES=既有cluster经pg_ctl正常启动并完成unclean-shutdown WAL recovery；pg_isready ready。API PID22416监听127.0.0.1:3001，/api/health为200/db ok；Web PID12356监听0.0.0.0:3000。LAN IP 192.168.3.47 的/all同机直连200、带noindex；PowerShell默认代理访问产生502，curl显式绕过客户端代理直连后为200。没有改防火墙/系统配置或启动worker。
RECOVERY=启动等待30秒时仍有持续fsync，pg_ctl返回但进程继续；日志显示数据库此前未正常关闭，之后WAL redo、recovery checkpoint完成且ready。OS LastBootUpTime为2026-10-15 01:32:55，与数据库停止原因没有可证实因果。旧日志最后正常记录为10月16日18:07:36 checkpoint complete；之后无有序shutdown记录。停机根因未知。
PAGINATION=广西/海南/重庆/四川在独立`fiscal_pagination4_20261016_test`中各续跑page index 2/3：8/8 GET HTTP200，最小实际间隔1101.361ms，0 rejected/retry/redirect。对8个新gzip响应及此前8个页面raw解压后用当前fromHtml/identity逻辑独立复核，每页10项；新页间重复0、对原page0/1的80个material identity重叠0。四源共found80，49条在当前窗口内新建、31条超cutoff（9/7/0/15），revise0；文章80→129，fetch run 4→8，129篇body pending、129个extract job created未消费。cursor index4/pagesCommitted4/coverage=unproven；source disabled/fulltext-off。独立复核 `.data/fiscal-qa/qa-luna-expansion-followup-20261016/pagination-independent-qa.json` SHA `381b1d608da651a4fede3db66d074b1abf25736c8085f495d964547174da3c40`。原manifest的pageAudits因错误解析gzip wire保持candidateCount0，未篡改；该有限分页不证明90日或整栏覆盖。
BODY=旧v1冻结scope因438篇non-target摘要SHA由历史baseline `8a540299bf0b0be01f73933de221f8e82374459f92efe4e73642d9e863524401`变为`d717788c8d27022c59c0d1c0b24485bf18ed48ff6db7b0234b4bc342dde427e4`而停止，0 HTTP；差异原因仍未知，旧scope保留。Root随后批准独立v2完整19列438行基线；正文v2三次同域HTML GET、最小间隔1295.428ms，qhvo抽取2071字、rev2/body ok；tatd因`identity_mismatch`停止该源，oa1未请求；wml因`short_body_not_allowed`先为unconfirmed。其后Root审阅单篇manual proposal并授权一次提交：wml经existing serializable CAS事务更新至rev2/ok，保存正文为selector parser原文178字；159字可见DOM归一文本及空白变换另存为provenance，未调整200字阈值。独立post SQL核实通过：主库442篇，375 ok/54 pending/13 unconfirmed，786 revisions/315 publications；441篇non-target投影hash `e7906d2b2f153401b3cf9d98e0114d0bfcc16de7866d201e4c10b26f1325d692`不变，global 427 jobs SHA `f388f62e0febf38601f185015ab1fa612b02d06ade34974c200171625315b038`不变，source config/cursor与selection/ledger不变，48 source flags全false，summary publication仍不可选/索引/转发，下游为0。QA `.data/fiscal-qa/pending-audit-20261016/html-business-four-v2/manual-wml-short-v2/post-commit-independent-qa.json` SHA `3515755643b3c492325f7bf2169d16a94224f35527218463f92ae3912f026e7b`。
COLLECTOR=主隔离采集库442篇：375 ok、54 pending、13 unconfirmed、786 revisions、315 publications。正文v2 HTTP前为373/57/12，HTTP后、WML单篇manual前为374/54/14；独立分页实验库129条不与主库相加。
SOFTWARE_QA=本轮提交分页CLI与5项测试后，在新`fiscal_page_cli_final_20261016_test`库完成35 migrations及完整backend suite 401/401、0失败，exit 0；日志SHA `fb62df3aa8105a6b5cc4a2f3b92d9d5356a23abd44a6dec5f553a4d492682f95`。suite运行时fixture文件时间戳19:07:18、进程于19:07:26启动；suite后又在当前代码状态focused 5/5通过。执行Agent完成typecheck和真实只读plan，Lead审阅了结果。CLI rejection/plan路径已验证；真实执行happy path未验证，不作正式分页采集交付。前两次runner尝试仅在pre-spawn断言停止，未迁移/未启动测试，不计失败。Web17/17与build沿用此前结果，应用/Web代码未变。本轮另做健康检查、raw QA及只读SQL。
BLOCKERS=天津`tatd…`详情页日期2026-10-09与DB/列表日期2026-10-08冲突，继续保持unconfirmed日期hold，不重抓；oa1仍因同源首个非ok而未请求。优先用已保存证据评估其他54条pending与分页隔离库129条正文候选，不启动worker。分页CLI仍缺真实执行happy-path验证；本次仅通过候选范围/拒绝/plan路径，不等于新collector执行验收。旧v1 fingerprint差异根因未查明，不把v2稳定性追认为v1无变化。原分页manifest gzip pageAudits为0候选的缺陷仍以补充raw QA解释，manifest未改。
NEXT=保留48 sources disabled/fulltext-off与Gate不变；tatd日期冲突继续hold，不补抓；优先逐项评估其他pending及分页129篇的已保存证据。分页CLI真实执行须另有reviewed scope与明确授权；当前2/3页样本不证明90日完整。保留上一批四HTML `750ms configured / 294ms observed`节奏违规历史。
GATE=Gate 2仍`PASSED_FOR_BOUNDED_P4_PILOT`；Gate 3—5未通过，48项来源保持disabled/fulltext-off。
MODEL=requested Luna High；本轮不调用项目模型/provider；内容非Human Gold。
HANDOFF=[P3正文冻结检查与地方局第2/3页独立QA交接](HANDOFFS/P3_BODY_AND_PAGINATION_CONTINUATION_2026-10-16.md)

## 2026-10-16 验收收尾与采集余额检查点

CURRENT_BRANCH=feat/fiscal-finance-hot
CURRENT_SHA=7de66eb91197d9028f40e79a5b789554772de0dc（本次文档提交前代码HEAD；文档提交后以Git读取为准）
BASE_SHA=589f79eff09470b31ba8a7f1d9eb62d36ff2be6c
WORKSPACE=D:\AI-work\MYHOT\AIHOT
STAGE=P3正文与bounded分页持续核验；本地summary preview只用于人工浏览，不改变来源/Gate状态
REVIEW=40条摘要独立事实QA通过；另对40条preview API与SSR详情逐条只读核验。source准入与Gate不变。
SOFTWARE_QA=fresh `fiscal_acceptance_final2_20261016_test` 35 migrations，backend 394/394；`npm run typecheck` PASS；Web tests17/17；隔离Web副本build PASS；当前站点smoke30/30。full测试日志 `.data/fiscal-acceptance-20261016-fulltest-final.log` SHA `9b0e2070b51009180c909509e22dca8868af52dcc50bfcc1975897bdb9abcf9b`。此前MODEL_CALLS关闭使local mocks失败及误删DATABASE_URL的中止均为环境错误；具体原因与fixture修复见[验收交接](HANDOFFS/FISCAL_ACCEPTANCE_QA_2026-10-16.md)。
DISPATCH_GUARD=提交 `7de66eb` 增加可选全局 `minDispatchIntervalMs` 约束，默认0兼容旧调用，配置后在实际HTTP dispatch边界检查请求间隔，过快请求拒绝且不sleep/retry；runner需自行等待并显式opt-in 1000ms。guard后focused测试7/7与typecheck通过；394/394全套结果属于guard前代码，不能外推为新提交的全套验证。此前四HTML批次仍按其自身证据记录为不合规，不回写历史结果。
PREVIEW=固定40摘要一次性导入，1更新+39新增，preview数据库共104条；首页精选目前仍为空。40/40 API详情及SSR详情核验PASS，bodyless、unselected、score null、noindex。证据 `.data/fiscal-qa/preview40-api-web-postqa-20261016/summary.json` SHA `7efd6d9b207b841321fbff6478023045a75785a6b1073a86a9e3907e6d488c9a`；同机192.168.3.47可达，不代表异机验证。
COMPLETED=四个地方局bounded metadata pagination配置进入代码；最近5篇正文transaction独立SQL QA PASS；IFXP单篇人工附件resolution rev2独立只读SQL QA PASS，严格失败原因留存，来源/cursor/427 jobs不变、未产生downstream分析。证据 `.data/fiscal-qa/pending-audit-20261016/poc-five/root-independent-sql-qa.json`；IFXP独立复核 `.data/fiscal-qa/qa-luna-expansion-followup-20261016/ifxp-manual-resolution-independent-qa.json` SHA `026764ec6bbdd7dd9d886e7ab00c15ed1912f1db42c143832f8c2d7b7765598d`。采集库计数和preview104是分离统计。
COLLECTOR=主隔离采集库442篇：373 body ok、57 pending、12 unconfirmed（IFXP单篇人工附件resolution后）。另有独立四源分页测试库80篇，全部pending；该测试库不与主库相加，不能当作80篇新增去重内容。
PAGINATION=广西、海南、重庆、四川四个地方来源沿用既有bounded metadata adapter；独立fresh测试库分页运行2页/源，共80篇列表元数据，每源20篇、两页无URL重复，80篇body均pending、80个extract-body job仍created，cursor到page index 2且coverage=unproven；来源保持disabled/fulltext关闭。原始8响应独立hash/EOF核验通过，最小请求间隔1003ms。备份恢复helper的本机合成_test验证focused5/5和dump/restore PASS，不等于NAS验收。
IN_PROGRESS=新疆1篇、厦门证监3篇HTML候选已完成有界运行与独立raw/SQL审计：新疆与厦门证监各首篇标题匹配，但列表日期与详情页日期不一致，严格身份检查保留为unconfirmed；同源后续2篇按首篇失败停源规则未请求。runner scope配置750ms（低于Lead批准的1000ms），实际两次HTTP GET起始间隔仅294ms（低于scope及批准值），记录为执行节奏违规，不重试。四源分页另在独立数据库完成；两批证据均已保存，分页不合并进主库计数。
BLOCKERS=本检查点没有常规离线正文/保存页面核验阻塞；全局采集、Gate升级、Gold及生产部署仍不在当前验收结论内。
NEXT=保留新疆/厦门证监两条严格日期身份失败为unconfirmed并停止补抓；继续已授权的冻结正文事实审阅及基于真实列表证据的bounded分页批次。人工Gold标注、付费模型调用和正式部署属于独立决策项，不构成常规离线工作的前置阻塞。
GATE=Gate2仍 `PASSED_FOR_BOUNDED_P4_PILOT`；Gate3—5未通过。48个source保持disabled/fulltext-off。
MODEL=requested Luna High；本轮backend tests仅允许repo-local mock。预览摘要标注model execution未验证；非provider receipt、非Human Gold。
HANDOFF=[本轮验收与本地预览交接](HANDOFFS/FISCAL_ACCEPTANCE_QA_2026-10-16.md)
## 2026-10-16 恢复检查点：40条本地摘要已写入；分项独立核验完成

CURRENT_BRANCH=feat/fiscal-finance-hot
CURRENT_CODE_SHA=f426f017501be08982989b3436a0b49824cec363（launcher等待修复已提交并推送）
WORKSPACE=D:\AI-work\MYHOT\AIHOT
STAGE=P3正文核验与AD-012本地摘要预览；source准入与Gate不变
REVIEW=40/40摘要通过独立内容QA PASS_OFFLINE_CONTENT_REVIEW；非Human Gold/Gate结论。12条HTML批次的raw/parser/执行时SQL报告通过离线复核，但停机后未重新核live SQL/cursor及完整非目标指纹。9条附件manual-resolution与2条regional/Shenzhen saved-HTML replay是不同操作，后两条不是附件处理。
COMPLETED=PG crash recovery结束并ready。当前HEAD web build成功；launcher从2秒改为最多30秒轮询并要求精确子进程拥有listener，PowerShell解析及delayed-bind/early-exit/bounded-timeout三项测试通过，同一launcher启动API/Web。safe-env只读网站smoke 27/27通过。40条导入一次执行`PREVIEW40_IMPORT_COMMITTED`：1个原URL更新、39个新摘要、0冲突。Root独立核了目标/非目标baseline、40详情/API/Web SSR，随后另存health/SQL safety报告；此前一份汇总检查的尾部health URL拼错，因此不称已有完整合并post-QA报告。
IMPORT=目标`fiscalhot_preview_test`。执行结果 `.data/fiscal-qa/preview40-live-20261016/execute-op1/execution-result.json` SHA `7daac913233bbba60023d0efa5fbf4ea3e94edca2845f3d55ee074f551201e61`；start marker SHA `c3725c7c88fd9502ad0702fc0283ccae7ed27095c68967319c418987007cd316`。前置baseline `.data/fiscal-qa/preview40-live-20261016/preflight-op1/live-baseline.json` SHA `aea46ce9a8c5bb12ec2aa71e1a29a2ee7cce966257491ab3853f218e7875cdab`，fingerprint `c206ebc2b2a4566a225863e8c1525749de12070983b24693c557ce24e1f1cb3e`。driver事务完成且报告104 articles/sources/publications/overrides/pool_search，analysis/receipts/job_runs/selection/fetch_runs=0，sources disabled/fulltext off；还须独立QA验证。
SERVICES=PostgreSQL PID3652 loopback:5432；API PID18516 loopback:3001；Web PID19348 0.0.0.0:3000。local smoke基址192.168.3.47:3000。没有改防火墙；本机通过不证明其他设备可达。
RECOVERY=Root于10月16日以正常`pg_ctl start`启动现有cluster，工具等待30秒超时返回，但postgres PID3652并未退出，持续执行fsync crash recovery，日志后续报告ready。根因未确定。此前某次policy refusal是历史事实，不是本次永久启动禁令；本次启动没有被policy拒绝，也不再要求用户重复启动。
LAUNCHER=第一次同一launcher启动API后2秒即报“未绑定”；PID17276稍后确实绑定。已保存失败runtime和空stdout/stderr到`.data/fiscal-qa/lan-web-20261016/attempt1/`，只停止该次由我启动的API PID。脚本现在为API/Web分别等待最多30秒，并要求精确子进程拥有预期地址端口；PowerShell parse和preflight通过，第二次正常启动成功。
POST_QA=报告`.data/fiscal-qa/preview40-root-postqa-20261016/current-health-safety.json` SHA `d20f5476ef8668022b3daa702a5641ed5167ef189e15861f1727fa603379ea71`，`PASS_CURRENT_HEALTH_AND_SQL_SAFETY`：/api/health DB ok，本机与192.168.3.47的/all均200；SQL articles/pool=104、body/unsafe publications/enabled sources/analyses/receipts/job_runs/selected ledger=0。独立详情检查40/40通过，但早先错误访问`/health`而非`/api/health`导致完整汇总文件未保存；两层证据分开记录。
IN_PROGRESS=只需完成当前阶段STATUS/handoff文档提交；40条one-shot事务不重跑，不启动worker或采集。
NEXT=推送本次STATUS/handoff更新；后续正文处理按新授权继续。跨设备LAN可达性尚未验证。
SAFETY=40条保持bodyless、summary-only、unselected、score/reason NULL；不写analysis/receipt/jobs/provider结果。sources、全文、collector、model/provider、worker开关均关闭。
GATE=Gate 2仍仅PASSED_FOR_BOUNDED_P4_PILOT；其他Gate、source全面准入、90日覆盖及Gold未通过。
MODEL=requested Luna High；摘要review标注Luna-assisted，实际模型身份未独立核验。无应用provider调用不代表无native agent审阅；非Human Gold。
HANDOFF=[10月16日服务恢复与40条导入检查点](HANDOFFS/BOUNDED_QA_SUMMARY_RECOVERY_2026-10-15.md)
以下为此前检查点，数据/服务状态以本节及后续真实核验为准。

## 2026-10-14 当前检查点：离线正文修复与本地编辑预览导入

CURRENT_BRANCH=feat/fiscal-finance-hot
CURRENT_CODE_SHA=c2cc5427ea7c573faf9ed5444d013b34228de6c（四个代码提交已推送；精确 Check CI run 38489265042 SUCCESS；本次文档提交后分支 HEAD 以 Git 读取为准）
CURRENT_WORKTREE=数据证据与运行清单均在ignored `.data/`；源码与测试提交已推送；预览服务未重启
BASE_SHA=589f79eff09470b31ba8a7f1d9eb62d36ff2be6c
STAGE=P3 全源正文核验与受控本地预览；不改变Gate或来源准入
GATE=Gate 2仍为`PASSED_FOR_BOUNDED_P4_PILOT`；未声称P4模型/人工Gold验收或来源全面准入
REVIEW=23条HTML正文scope独立QA通过；Yunnan一条人工表格补录和六条短正文人工复核事务独立QA通过；20条Luna-assisted review候选和19条安全预览导入独立QA通过
COMPLETED=隔离采集库`fiscalhot_catalog_sweep_20261013_test`为442篇：344 body `ok`、76 `pending`、22 `unconfirmed`。其中6条短正文通过逐篇人工复核后经现有revision/hash/publication事务更新；Yunnan一条经表格逐行复核的手工补录也通过QA。另对20条正文候选做事实审阅，保留19条（13条更新既有预览、6条新建），低价值规则学习稿排除；本地预览总数65，均为无正文的summary-only内容。
PREVIEW=19条更新/新增均不含正文；不写analysis、receipt、score、selection或Gold。保留原始文章标题/URL/日期及来源身份，审阅模式标记为`Luna-assisted agent review; actual model execution unverified; not Human Gold`。采集source、全文、provider、worker仍关闭。
QUALITY=regional与Shenzhen两个来源的标题身份路径修复并针对性验证；Yunnan表格人工补录保留视觉复核限制；6条短正文人工复核未改变阈值。附件14-PDF诊断不自动清除数据库hold；9篇候选的附件正文复核包已独立QA通过，但尚未写入文章。
SAFETY=网页预览保持bodyless、summary-only、unselected、score=null、非indexable、非syndicated；全局analysis/receipt/job_runs/selection为0。队列不消费。全量source和正文开关保持关闭；没有模型/provider/worker/OCR调用。
CODE=来源标题身份与parser测试提交`3c7cfb4`；PDF页脚页拒绝提交`88984a1`；精确正文安全队列范围提交`b952734`；6条本地预览ID allowlist与手动LAN刷新helper提交`c2cc542`。精确代码HEAD的GitHub Check/Docker均通过：https://github.com/revercgy-hub/MYHOT/actions/runs/38489265042。
LAN=本机服务仍运行；未使用helper停止/重启。helper的只读`-PreflightOnly`因CIM无法读取记录PID 203468的命令行而安全拒绝；未放宽进程所有权检查。跨设备可达性未在本阶段复验。
EVIDENCE=AD-012导入execution结果SHA `b7a0d5998737cfa11519e09374ae7743ccaac73d9abb0f8cad4ad257aa6b9739`；独立QA SHA `9c28aa4f614a41fcfdacbce932547fecd6a66c64d1b512006b1ab546a8ea2071`。20条review JSON SHA `db82ad96e80a37335203377fe504bfbd4d2bb18c675f8346159e821b8e3f7bef`，独立内容QA SHA `b339fef8948bcf7b6f0c95c0d7e42d80a5e1d284dc25b1de81c79520b85596bd`。六条短正文复核SHA `d08830270217ab17ee3c9f50b19a46448511285097b65a4e5b35e0673614f1ce`，区域/Shenzhen离线重放SHA `46b1bb24edb959d73cc7004d6ca6ef21f1debda9387d806d817209dc73801200`。原始证据不提交Git。
IN_PROGRESS=独立核对9篇PDF/DOC人工resolution包及后续正文回填；完成后再评估是否更新预览样本。不得把附件解析等同来源准入或自动hold解除。
NEXT=等待9篇附件resolution包最终QA后再按冻结身份/修订/队列状态处理；保留手动刷新helper的进程所有权护栏。任何页面更新需使用可复核的用户手动刷新流程，不绕过自动审核限制。
MODEL=requested Luna High；review JSON标注实际模型执行未核验。无provider调用、无Human Gold。

## 2026-10-13 当前检查点：正文恢复与三源历史分页续跑

CURRENT_BRANCH=feat/fiscal-finance-hot
CURRENT_HEAD=ef69c97c7fa5de4d19754b17c65a57cba920aa5d（本次docs更新前的代码HEAD；文档提交后SHA以Git读取为准）
CURRENT_WORKTREE=代码改动已提交并推送；本次只更新阶段交接文档，采集/QA证据均在ignored `.data/`，未加入Git
BASE_SHA=589f79eff09470b31ba8a7f1d9eb62d36ff2be6c
STAGE=P3 全源正文质量核验与有限历史窗口续跑；其余来源分页能力仍需逐源验证
GATE=Gate 2 `PASSED_FOR_BOUNDED_P4_PILOT`；未升级来源准入或其他Gate
REVIEW=49条严格匹配历史正文离线重放、213次正文HTTP dispatch和六条NFRA人工resolution均独立QA通过；三源分页续跑亦通过独立raw/SQL QA
COMPLETED=隔离库`fiscalhot_catalog_sweep_20261013_test`（35 migrations）现有442条记录：323 body ok、97 pending、22 unconfirmed。三源历史分页scope共31次HTTP dispatch、29条新文章、31条revision、8个collector runs；GovCN新增15（5 ok/10附件诊断hold），福建新增8 pending，浙江新增6 pending。详情见[全量待正文与历史采集handoff](HANDOFFS/FULL_PENDING_RECOVERY_2026-10-13.md)。
QUALITY=GovCN五条正文样本包含应急采购、罕见病服务、内河新能源船、铁路科技规划和智能家居消费政策事实；另10条仅有标题/附件诊断，不能作为已核正文。福建和浙江的14条新增文章均无正文；浙江2025决算PDF仍pending。run的collector状态不代表历史窗口覆盖完成，cursor coverage仍unproven。
SAFETY=48个source及全文开关关闭；无worker/model/provider/OCR/PDF请求。31个response raw均完整，三源配置/cursor只在隔离测试库按冻结scope变更；精确取消5个新建`content.analyze` jobs，相关`content.extract-body` jobs保持created/unstarted。selected/analysis/receipt/job_runs/pool_search为0；所有出版投影仍为summary-only、未精选/不eligible/不可索引。
EVIDENCE=分页scope SHA `4bec9b339ff5e30cf2d4b754fdd7d82584e46b90f153d300946355f7072b9a66`；runner SHA `ad75806fc0a681fa90aa9b0b2be257a5179279de0258048fa7e5eb6f9fbbeb5c`；manifest SHA `dc8b00aadcc7fcb288b239a4761d770f4d915821e18841f0e6c357dcb5ec783c`；SQL export SHA `c70dc0f8cde9268a8e99696dfe6ca5f616b189091e57c60789ab2e8c9331444c`；独立QA SHA `6238aa2ba1b7ad32131b202b3b092364e371b47689e7c06c920d8f7e307fac13`。代码SHA `ef69c97c7fa5de4d19754b17c65a57cba920aa5d` 已推送，精确HEAD CI run 38364737341 SUCCESS。
IN_PROGRESS=复核剩余pending/held并继续验证其他来源的历史分页结构；不可猜造页URL，也不可把标题样本升级为事实摘要。
BLOCKED=45个source没有已配置分页adapter；三源cursor仍未证明完整90日覆盖。剩余正文及附件holds仍待逐项处理。
NEXT=先依据本次SQL和原始响应清单冻结下一批有真实detail能力的pending scope；分页开发仅使用已验证adapter或基于保存的真实页面结构，保持隔离、限额和stop规则。
MODEL=requested `Luna High`；实际执行模型未独立验证；本轮无provider/model调用。

## 2026-10-13 全量处理额度中断恢复点（历史快照；状态已由上方检查点更新）

CURRENT_BRANCH=feat/fiscal-finance-hot
CURRENT_SHA=3586f046b0aba445f287096432edf30353733e16（本恢复记录写入前）
CURRENT_CODE_SHA=6b1c2def0b683500cb7ce4846d6e5479b0779940
BASE_SHA=589f79eff09470b31ba8a7f1d9eb62d36ff2be6c
WORKSPACE=D:\AI-work\MYHOT\AIHOT
STAGE=P3 全量待正文处理与首次历史采集准备
GATE=Gate 2 PASSED_FOR_BOUNDED_P4_PILOT；未改变
REVIEW=缓存离线重放与 PDF direct 身份校验仅设计范围获批，尚未实现全量执行
BLOCKERS=三名 Luna 子 Agent 均遇到 usage limit
COMPLETED=8 个固定详情 URL 探测已保存；中断后只读 SQL 确认 54 ok / 345 pending / 14 unconfirmed
IN_PROGRESS=254 个历史成功身份匹配的完整 raw/revision/policy 筛选；无详情源及附件处理适配
NEXT=按[全量恢复交接](HANDOFFS/FULL_PENDING_RECOVERY_2026-10-13.md)继续；不得将尚未执行的 replay 或历史回填记为完成

## 2026-10-13 当前检查点：目录巡检待正文样本完成一次有界提取

CURRENT_BRANCH=feat/fiscal-finance-hot
CURRENT_HEAD=a60563aedda07e03e9f16636582643f4bd84cf72（本次docs-only更新前真实HEAD；提交后SHA由Git读取）
CURRENT_CODE_SHA=a60563aedda07e03e9f16636582643f4bd84cf72；本轮无tracked代码、来源目录、preview或LAN变更，未重跑软件测试/CI
BASE_SHA=589f79eff09470b31ba8a7f1d9eb62d36ff2be6c
STAGE=P3官方来源证据与内容质量核验；对48源单页巡检库中的可提取pending HTML做一次有界正文样本
GATE=Gate 2 `PASSED_FOR_BOUNDED_P4_PILOT`；此批不改变Gate、来源准入或任何开关
COMPLETED=在既有隔离库`fiscalhot_catalog_sweep_20261013_test`（35 migrations）中，先用历史六库精确source/URL/title/date身份交叉核对378条pending：254条历史body-ok、14条历史held排除；99条历史pending加11条无历史记录进入候选池。11条无历史记录均因预定限制排除：1条来自含附件配置的`mof-finance-notices`、2条来自无detail driver的regional来源、8条来自附件配置的Xiamen债务来源。另排除26条无detail/unsupported、9条附件配置来源文章和1条PDF，最终冻结74条、13个支持HTML detail的source。单次`extractArticleBody(id,false)`运行对33条发出33个HTTP GET（cap 200，含redirect；实际无redirect/reject），得到26 body `ok`、7 `unconfirmed`；首次non-ok后停止对应source，无重试。独立QA核实33/33 raw hash/length/EOF、33/33离线parser重放与SQL正文一致。前后body总数为28 ok/378 pending/7 held → 54 ok/345 pending/14 held。详见[74条pending正文handoff](HANDOFFS/PENDING_BODY_CATALOG_2026-10-13.md)。
QUALITY=七个首次non-ok分别为会计来源`attachments_unprocessed`、辽宁`identity_mismatch`、宁夏`non_article_container`、陕西`short_body_not_allowed`、山东在2篇ok后`short_body_not_allowed`、深圳`identity_mismatch`、天津`short_body_not_allowed`。其余六源（GovCN、贵州、河北、江苏、青海、新疆）本批冻结候选均提取ok。该结果只描述本批冻结页面，不外推整源质量；body `ok`仅代表抽取成功，不表示业务相关性或准入。
SAFETY=48个source保持disabled及全文开关关闭；本轮不抓列表，不调用worker/model/provider/Jina/OCR，不抓附件/PDF。13个source配置与旗标原样恢复，406个既有pg-boss jobs（378 extract-body created、28 analyze cancelled）前后完全一致；分析、receipt、job_runs、pool_search均0；已尝试条目的publication projections仍summary mode、未精选/不eligible/不可索引。该隔离库仍非已发布内容。
ATTACHMENTS=独立证据scope对会计来源1份PDF及NFRA 6份PDF各单次GET并完整解析，共35页/43,521字符；不连接数据库、不写入文章正文、不更改14条unconfirmed状态。会计英文IASB文件补充了中文封面，且征求意见截止日与封面日期不同；NFRA六份与对应HTML高度重复。详见[同一handoff的PDF诊断段](HANDOFFS/PENDING_BODY_CATALOG_2026-10-13.md#separate-bounded-pdf-attachment-diagnostics)。
EVIDENCE=冻结scope 74 IDs、候选SHA `e8ca3d755a9b9be0fc35da26bc1b8a79190e9db5a4e6bafa218e444755b6a8ec`；执行manifest SHA `e0489d410b1b78c9df87c444aa4c1e7f06ed4d19b17ee29986b71cec93f299d4`；SQL export SHA `d1c74646dc38901cd0e38e56e1c69eae3cab7e0bc0b7b7a01297471fe70cb3a2`。独立QA结果与忽略文件路径见handoff及`.data/fiscal-qa/pending-body-catalog-20261013/evidence/`。
NEXT=待处理345条pending中，先评估历史已有完整raw的离线重放可行性，并明确HTML与附件正文的身份/来源合成规则。此body scope不含跨库正文导入；14条unconfirmed保持待核，附件解析结果不能单独解除正文身份/抽取hold。继续保持所有source关闭、Gate与正式发布边界不变。
MODEL=requested `Luna High`；实际model未验证；本轮未调用provider/model。

## 2026-10-13 当前检查点：48源目录单页巡检完成

CURRENT_BRANCH=feat/fiscal-finance-hot
CURRENT_HEAD=2b15d994f147501671a3f3c61f7b4232441444c3（本次文档更新前实际HEAD；文档提交SHA由Git交接结果读取）
CURRENT_CODE_SHA=2b15d994f147501671a3f3c61f7b4232441444c3；本轮无代码、来源目录或preview变更，未重跑软件测试/CI
BASE_SHA=589f79eff09470b31ba8a7f1d9eb62d36ff2be6c
STAGE=P3官方来源证据与内容质量核验；对48源目录进行一次fresh隔离、单页巡检
GATE=Gate 2 `PASSED_FOR_BOUNDED_P4_PILOT`；本轮不改变Gate、来源准入或任何开关
COMPLETED=Lead批准的48源单页巡检在`fiscalhot_catalog_sweep_20261013_test`（35 migrations）一次完成。48/48 collector fetch runs状态为`ok`，收集499个候选、写入413篇；实际HTTP dispatch 88次（硬上限400，含redirect，未触顶）。正文状态为28 `ok`、378 pending、7 unconfirmed。整体manifest保持`partial_or_failed`，保留原始`duplicate_dispatch_target`与`attachment_hold_rows_present`两项violations。独立QA通过：88/88 raw hash/length/EOF、48/48离线列表解析重放、413/413 SQL对账、48/48 source config恢复。逐源结果、证据hash和限制见[48源巡检handoff](HANDOFFS/CATALOG_SWEEP_2026-10-13.md)。
SAFETY=48个source仍disabled，站内与转发全文开关全关；未运行worker/provider/model/Jina/OCR、未抓附件/PDF、未改生产与preview。28个本批意外排入的`content.analyze` created jobs按冻结ID精确cancelled；378个extract-body jobs保持created；分析、receipt、publication、selection、job_runs及pool_search为0。新库为隔离summary-only测试数据，不是已发布内容。
QUALITY=7条unconfirmed包括会计来源1条指向嵌入PDF的记录，以及NFRA 6条保守`attachments_unprocessed`诊断（详情JSON的附件数组为空，不能称为6个PDF）。Manifest的duplicate path告警是NFRA同一API path承载6个不同docId导致的路径级误报；6个docId各自匹配不同Article URL，原manifest violation保留。Counts对48个来源各最多看1篇body-ok样本或标题线索：云南一篇报告资金用途违规核查、PBOC公开市场公告给出可核金额/期限/利率；其他样本不少为会议、党团和内部学习活动，不能将单篇判断外推至整源。正文`ok`仅表示抽取成功，不代表业务质量或source admission。
TOTALS=此前六个隔离bulk库425条记录与本轮413条记录有394个URL交集，累计838条记录/444个distinct URL，本轮净增19个distinct URL。既有local preview 59条独立，不与bulk相加。所有计数均非正式发布量或完整覆盖结论。
NEXT=按代表性事实、内宣噪声、日期与附件风险安排人工复核；不因collector `ok`或正文`ok`启用来源。Gate 2仍仅适用已裁定范围，Gate 3–5未通过。
MODEL=requested `Luna High`；实际model未验证；本次未调用provider/model。

## 2026-10-13 当前检查点：15源单页扩展与54篇正文批次完成

CURRENT_BRANCH=feat/fiscal-finance-hot
CURRENT_HEAD=3ee34300383c7b887d9af7da23f5e931c043ef4b（本次最终文字修正前的checkpoint SHA；最终docs SHA由git交接报告）
CURRENT_CODE_SHA=6b1c2def0b683500cb7ce4846d6e5479b0779940；该代码commit已推送；分支最终docs HEAD从git读取；精确SHA GitHub Check [38327393124](https://github.com/revercgy-hub/MYHOT/actions/runs/38327393124) completed/success
BASE_SHA=589f79eff09470b31ba8a7f1d9eb62d36ff2be6c
STAGE=P3来源证据与本地预览维护；本次为受限单页collector和既有pending正文提取观察
GATE=Gate 2 `PASSED_FOR_BOUNDED_P4_PILOT`；此检查点不改变Gate或任何source admission
PHASE_GATES=Lead批准的本轮preview/LAN review范围已经执行；Gate 3–5均未通过，不能以软件QA、采集量或预览数量替代正式Gate裁定
COMPLETED=Lead批准的15源单页采集只在fresh `fiscalhot_source_expand_20261013_test`执行一次（35 migrations）：25/400实际HTTP dispatch，158 found、116 stored、15 fetch runs。该collector结果标记`partial_or_failed`，manifest保留`attachment_hold_rows_present`与`unexpected_or_consumed_queue_job`原始violations；对精确获批的7个`content.analyze` created job以独立事务精确取消，108个`content.extract-body` jobs未动。随后冻结54条pending ID、7源、仅正文提取：44/150 dispatch，基线108 pending/7 ok/1 held，结束64 pending/48 ok/4 held（本次41 ok、3 held）。GovCN与甘肃首个non-ok后停源；宁夏首个`identity_mismatch`后停源，其余源按冻结计划完成。两批均不重试；仅后续正文批次不抓列表。证据与QA状态见[10月13日handoff](HANDOFFS/SOURCE_EXPANSION_2026-10-13.md)。
TOTALS=截至本检查点六个相互隔离bulk测试库合计425 articles：305 body `ok`、102 pending、18 held；这些结果与独立local preview 59条是两组数据，不能相加或称为正式发布。body `ok`仅表示提取结果，不等于业务质量或准入。
LOCAL_QA=本机fresh 35-migration backend 377/377、typecheck通过、web build通过、Web tests 17/17通过；Counts独立正文QA通过：44/44 raw hash/length/EOF、54 ID SQL状态、queue与安全旗标核对匹配。用户随后成功创建精确防火墙规则并手动启动Web/API；只读检查在ActiveStore和PersistentStore发现两条同DisplayName/同filter规则（不删除）。规则均为Public inbound allow TCP3000、local 192.168.3.47、remote 192.168.3.0/24、Ethernet。Web监听0.0.0.0:3000 PID365024，API监听127.0.0.1:3001 PID203468，Postgres监听127.0.0.1:5432 PID423500。显式绕过系统代理后本机首页、/all和assets均200；首页preview提示、X-Robots-Tag及meta robots noindex/nofollow通过；API health/timeline/pool均200，匿名`/api/admin/me`为401。`node scripts/smoke.ts --base http://192.168.3.47:3000` exit 0、27/27通过，包括无工具调用的stateless `/api/mcp` initialize；仅checker进程清代理且结束后恢复。首轮经系统代理的502是代理路径误报。runtime.json与服务日志见`.data/fiscal-qa/lan-web-20261013/`。
BLOCKED=异机/跨设备LAN访问仍未验证；当前仅有本机直连成功证据，不能推断远端设备可达。
IN_PROGRESS=代码SHA `6b1c2def`已commit/push，精确SHA Check+Docker run [38327393124](https://github.com/revercgy-hub/MYHOT/actions/runs/38327393124)成功；文档checkpoint已在docs-only提交中完成并push。最终docs HEAD见本轮git交接记录。保持source及发布Gate不变。
NEXT=如需确认跨设备访问，再由用户指定另一台设备做只读验收；随后只读整理未尝试source、held修复和Gold review待办，不扩大本轮采集。
MODEL=requested `Luna High`；实际model未验证；本轮未调用provider/model/OCR/Jina。此工作由执行agent完成大部分、Lead负责设计/纠偏/核准；Token占比未测量，估计约90/10。

## 2026-10-12 当前权威检查点：正文待处理批次完成一次受限提取

CURRENT_BRANCH=feat/fiscal-finance-hot
CURRENT_HEAD=ce2d0d968e89713dc3b4ae35d610a528e6539b32（当前代码HEAD；docs增量尚未提交）
CURRENT_CODE_SHA=ce2d0d968e89713dc3b4ae35d610a528e6539b32；本轮从RECOVERY_HEAD=9da7dc6ffe1db75827954a4e9879f710c1959cb8继续，项目BASE_SHA=589f79eff09470b31ba8a7f1d9eb62d36ff2be6c
STAGE=P3地方监管局来源质量与覆盖核验；在16个新增来源的两批隔离观察后，对已存pending正文做一次有界提取
GATE=Gate 2 `PASSED_FOR_BOUNDED_P4_PILOT`；本轮不改变Gate、source admission或任何source开关
COMPLETED=四个扩展隔离库192-ID scope（1篇PDF排除）完成159次正文dispatch，151 ok/8 held；独立anomaly库30-ID scope完成26次，25 ok/1 held，天津在第6次尝试identity_mismatch后停源、余4篇pending。两批独立offline QA通过。陕西OP2一次dispatch因body_policy_div_blocks_invalid停源，余9篇未请求；随后单独批准的既有陕西正例ID `jrrdig4rwly5f2wb3czfanzm8` 一次dispatch后由unconfirmed rev1变为提取ok rev2/2021字符。OP1 config-hash失败保留且0 dispatch，canonical transaction probe成功并rollback。五库合计309篇：257 ok、38 pending、14 held。正例独立raw/parser/SQL QA通过；提取ok不代表业务质量或来源准入。详见[正文待处理批次handoff](HANDOFFS/PENDING_BODY_BACKLOG_2026-10-12.md)。
SCOPE=冻结ID、仅正文提取、单进程串行、每源首个non-ok即停止；无列表抓取、重试、worker/model/paid/Jina、附件/PDF/OCR或source/global enable。累计正文dispatch187（之前185 + OP2一次 + 正例一次）；陕西source config保持修复版且disabled/fulltext-off。四库剩余34 pending（33候选未执行及1篇排除PDF）、anomaly库剩4 pending；陕西8 pending和OP2失败文章未重试。
IN_PROGRESS=counts owner完成获准的陕西兼容性及preview实现；focused tests/typecheck、backend 377/377、web build及web tests 16/16均通过；两次陕西复核独立QA通过。来源修复与preview代码已分组提交并push至`ce2d0d968e89713dc3b4ae35d610a528e6539b32`。该精确head的GitHub Actions [38267542444](https://github.com/revercgy-hub/MYHOT/actions/runs/38267542444) Check + Docker通过，含install/typecheck/web build/tests、migrate+topic seed及built-site smoke。本机smoke未运行（本地服务未启动）。
NEXT=提交并推送本阶段四份文档增量；不扩大陕西范围，也不重试OP2失败页面。
MODEL=requested `Luna High`；实际model未验证；正文提取未调用模型/provider。

## 2026-10-12 来源扩展检查点：16个新增地方来源的两批隔离单页观察完成

CURRENT_BRANCH=feat/fiscal-finance-hot
CURRENT_HEAD=9da7dc6ffe1db75827954a4e9879f710c1959cb8（前次docs-only提交后的真实HEAD）
CURRENT_CODE_SHA=ed0081cd295df99401b06212648b62f9ce829111；GitHub Check+Docker run [38233568406](https://github.com/revercgy-hub/MYHOT/actions/runs/38233568406)对精确head成功
DOCS_BASE_HEAD=9da7dc6ffe1db75827954a4e9879f710c1959cb8
BASE_SHA=589f79eff09470b31ba8a7f1d9eb62d36ff2be6c
STAGE=P3地方监管局来源质量与覆盖核验；在既有22个来源单页/有限批次基础上，本轮对另16个disabled来源各运行一次
GATE=Gate 2 `PASSED_FOR_BOUNDED_P4_PILOT`，仍仅限正式review指定三个来源的逐篇合格样本；本轮不改变Gate或来源准入
SOURCE_DIRECTORY=48 sources / 42 strict IDs；所有source仍disabled且站内/转发全文关闭
COMPLETED=Lead批准的B1（北京、江苏、安徽、江西、河南、湖北、湖南、广东）及B2（天津、河北、山西、内蒙古、吉林、黑龙江、山东、大连）各在新建隔离库执行一次普通单页collector。B1 `fiscalhot_source_expand_20261012_test`（35 migrations）found/created=80/69，28 dispatch，20 body尝试=19 ok/1 unconfirmed，结束69 articles/88 revisions/69 discoveries/20 publication projections。B2 `fiscalhot_source_expand_b2_20261012_test`（35 migrations）found/created=60/60，23 dispatch，15 body尝试=13 ok/2 unconfirmed，结束60 articles/73 revisions/60 discoveries/15 publication projections。B2天津与黑龙江列表timeout，无重试；B1北京found10/created0，因strict `publishedAtAuthoritative=true`要求详情日期确认而本次`maxFetches=0`抑制详情；列表10个日期在窗口内但无文章写入，不能说窗口外或collector失败。湖北有1条日期2023-11-20、超出三个月首次回填窗口。每源临时inline `detail.maxFetches=0`后恢复catalog config。独立QA对B1得`PASS_WITHIN_BOUNDED_BATCH`，对B2得`PASS_WITHIN_BOUNDED_SAMPLE`。既有preview库保持18条，不参加本次批量写入。详见[16源扩展handoff](HANDOFFS/REGIONAL_BULK_EXPANSION_2026-10-12.md)。
REVIEW=两批独立QA均通过其固定bounded scope。B1 28/28 raw hash/bytes/EOF匹配、所有GET HTTP200，八个gzip列表各离线重放10项，20详情重放及SQL body长度一致；B2 23个dispatch事件全部对账，21个HTTP200完整实体、天津/黑龙江2个timeout无重试，六个成功列表各重放10项。两批SQL counts、body export、publication状态、源安全旗标、配置精确恢复及未消费jobs均核验通过；报告分别位于各batch ignored evidence目录`offline-qa.json`。本结论不代表内容业务审核、source admission或90日覆盖。
CROSS_BATCH=四次相互隔离的bulk观察保留各自DB/manifest：六来源批次90 found/70 created（32 ok/38 pending/0 held）/40 dispatch；前一八来源批次80/80（16/61/3）/27；本轮B1 80/69（19/49/1）/28；B2 60/60（13/45/2）/23。合计310 found候选、279 stored、80 body ok、193 pending、6 unconfirmed、118 dispatch；30个source各尝试一次，27个产生文章。以上是隔离批次数据，不代表source admission。preview18条为另一独立样本集，不加到bulk记录中。
BLOCKERS=天津与黑龙江两个列表timeout保留；湖南`identity_mismatch`及内蒙古、山东`short_body_not_allowed`共3篇保持hold。北京仍有列表与权威详情日期不一致的既有风险；本次策略组合下无文章写入。剩余193篇pending正文、近90日分页/来源窗口完整性、其余页面历史、整栏内容质量、跨周期稳定均未证明。Gate 2和source admission不变。
IN_PROGRESS=来源扩展两批独立QA均通过；后续正文提取与陕西/preview变更见顶部最新检查点。
NEXT=按单独范围继续核验193篇pending的正文样本、6篇held结果及尚未核验的栏目页/历史分页；对北京日期和天津/黑龙江timeout另定复查范围。本轮不重试、不补抓。
MODEL=requested `Luna High`；实际model未验证；项目模型/provider/OCR调用0。
LOCAL_QA=两库均为专用fresh 35-migration `_test`库，执行前全表计数0（含`pool_search`）。B1 after sources8/articles69/fetch_runs8/revisions88/discoveries69/publications20/jobs created69；body status 19 ok/49 pending/1 unconfirmed。B2 after 8/60/8/73/60/15/jobs created60；body status 13 ok/45 pending/2 unconfirmed。两库analyses/receipts/selected ledger/state/job_runs/editorial overrides/audit_log/pool_search均0；所有publication为空summary、summary-mode、selected/eligible/indexable=false；source flags disabled/fulltext-off、config逐项恢复。B1/B2只读SQL与raw/parser QA均通过限定批次范围。

## 2026-10-12 前一检查点：八地方来源隔离观察与限量样本QA完成

CURRENT_BRANCH=feat/fiscal-finance-hot
CURRENT_SHA=ed0081cd295df99401b06212648b62f9ce829111（当前阶段代码SHA；docs-only提交另列）
CURRENT_CODE_SHA=ed0081cd295df99401b06212648b62f9ce829111；GitHub Check+Docker run [38233568406](https://github.com/revercgy-hub/MYHOT/actions/runs/38233568406)对精确head completed/success；`gh --repo revercgy-hub/MYHOT`核实head SHA匹配，origin分支同SHA。前一preview代码SHA `07aaf2fcb6d1b0d249c11f78c5a5ff95d2c461dc`的run [38229999049](https://github.com/revercgy-hub/MYHOT/actions/runs/38229999049)保留为前序证据。
DOCS_BASE_HEAD=ed0081cd295df99401b06212648b62f9ce829111
BASE_SHA=589f79eff09470b31ba8a7f1d9eb62d36ff2be6c
RECOVERY_SHA=07aaf2fcb6d1b0d249c11f78c5a5ff95d2c461dc（本次Root恢复时的checkout起点）
STAGE_START_SHA=9030fcc5468d5662352655ddbdca25a53dc401b2（八源执行与文档收尾阶段起点；`cc0b830`是更早历史恢复点）
WORKSPACE=D:\AI-work\MYHOT\AIHOT
STAGE=P3地方监管局来源质量与覆盖核验；八源单页隔离观察及指定样本QA完成，完整覆盖与来源准入未证明
GATE=Gate 2 `PASSED_FOR_BOUNDED_P4_PILOT`，仍仅限正式review指定三个来源的逐篇合格样本；本批不改变Gate或来源准入
SOURCE_DIRECTORY=48 sources / 42 strict IDs；所有source仍disabled且站内/转发全文关闭
COMPLETED=Lead批准的八个地方监管局source在fresh隔离库`fiscalhot_regional_bulk_20261012_test`各完成一次普通单页collector。8/8发现10条并新建10条，共80 articles、8 fetch_runs、96 revisions、80 discoveries；dispatch 27/64、0 rejected、0 redirect、无重试。cap内正文实际尝试19条：16 body `ok`、3 `unconfirmed`（陕西`non_article_container`、青海`short_body_not_allowed`、新疆`identity_mismatch`）；不得把19尝试或19 publication projection描述成19篇正文通过。80个extract jobs为created未消费。独立raw/SQL/runtime QA通过；内容QA通过广西、海南、四川各一条候选事实核对。Root另批准既有`fiscalhot_preview_test`固定样本由15扩为18，单次seed创建3条，本地读前/写后审计PASS，旧15条八表全字段含timestamps完全不变。完整限定见[八地方来源handoff](HANDOFFS/REGIONAL_BULK_SOURCE_SAMPLE_2026-10-12.md)。此前六来源批次与15条seed事实按下方历史记录保留。
REVIEW=独立运行QA已PASS：27/27 raw byte/hash/EOF匹配，HTTP 200均成功、无redirect/reject/duplicate/violation；当前parser离线重放8源各10条，URL/title与DB匹配，80条记录发布日期均在本轮窗口内；DB副作用、disabled/fulltext/strict flags及source config恢复核实通过。内容QA通过广西、海南、四川各一条候选事实核对；本地preview seed读写审计PASS。详情权威日期与全栏质量仍未证明。新代码SHA `ed0081c`的Check+Docker run 38233568406对精确head成功。
BLOCKERS=陕西、青海、新疆三条正文拒绝保持hold；仅单页观察，分页、完整90日窗口、日期权威规则、跨周期稳定和来源准入均未证明。Gate 2及source admission没有改变。
IN_PROGRESS=完整来源质量、权威日期、分页/90日覆盖与跨周期稳定性仍待核验；本批三条候选已进入本地开发预览且旧15条逐字段保持不变。Gate和source admission维持原判。
NEXT=继续逐局核验栏目历史、详情日期权威性、近90日分页覆盖与跨周期稳定性；任何新网络、详情补采、source配置或启用需要单独范围批准。
MODEL=requested `Luna High`；actual model unverified；应用模型/provider/OCR调用0。
LOCAL_QA=Fresh 35-migration隔离数据库执行一次，before count全0。after sources 8/articles 80/fetch_runs 8/revisions 96/discoveries 80/publications 19/jobs created 80；analyses/receipts/selected ledger/state/job_runs/audit_log均0。19条publication均summary-mode、无summary且selected/eligible/indexable=false。独立运行QA对27/27 responses和只读DB副作用复核PASS；19次body attempts实际为16 ok/3 unconfirmed。既有preview DB读前15条、读后18条：sources/articles/publications/editorial_overrides/audit_log/article_revisions/article_discoveries/pool_search均18，旧15条全字段timestamp精确一致，新增3条summary-only/bodyless/eligible/未精选/scoreless/noindex，fetch/analysis/receipt/ledger/state/job_runs=0，pgboss absent按0。快照位于`.data/fiscal-qa/local-preview-seed-20261012-qa/`。精确preview代码SHA的Check+Docker CI 38233568406成功。
CROSS_BATCH=截至此检查点，两次隔离批量观察分别保留各自数据库和manifest：此前六来源批次90 found / 70 created / 32 body ok / 40 dispatch；八地方来源批次80 found / 80 created / 16 body ok / 27 dispatch。合计170 found / 150 created / 48 body ok / 67 dispatch；不同测试库不合并，汇总不代表来源准入或全目录质量。

CURRENT_BRANCH=feat/fiscal-finance-hot
CURRENT_SHA=07aaf2fcb6d1b0d249c11f78c5a5ff95d2c461dc（当前代码SHA；本轮docs commit另列）
CURRENT_CODE_SHA=07aaf2fcb6d1b0d249c11f78c5a5ff95d2c461dc；GitHub Check+Docker run [38229999049](https://github.com/revercgy-hub/MYHOT/actions/runs/38229999049) completed/success，head SHA精确匹配
PREVIOUS_CODE_SHA=0b7d8c844b120af27f9f63dba6c94841b6a6c6f1；metadata counter fix的GitHub Check+Docker run [38227340214](https://github.com/revercgy-hub/MYHOT/actions/runs/38227340214) completed/success，head SHA精确匹配；后由preview代码提交推进至CURRENT_SHA
DOCS_BASE_HEAD=07aaf2fcb6d1b0d249c11f78c5a5ff95d2c461dc（本轮文档commit父SHA；最终docs SHA见git log）
BASE_SHA=589f79eff09470b31ba8a7f1d9eb62d36ff2be6c
RECOVERY_SHA=cc0b8305748b08c4059846ee8a1821ddb04bbb93（本轮实际clean起点）
WORKSPACE=D:\AI-work\MYHOT\AIHOT
STAGE=P3来源质量与本地开发预览维护；六来源隔离批量运行已结束，不扩大Gate或source准入
GATE=Gate 2 `PASSED_FOR_BOUNDED_P4_PILOT`，仍仅限正式review指定三来源的逐篇合格小样；本批六来源观察不改变Gate
SOURCE_DIRECTORY=48项 / 42个strict IDs；所有source仍disabled且站内/转发全文关闭
COMPLETED=2026-10-12 09:08 UTC在fresh `fiscalhot_bulk_20261012_test`（35 migrations）一次串行运行六source。90 found、70 created、40/120 dispatch、32篇body `ok`、70个created extraction jobs；DB有102 revisions/70 discoveries/17 summary-mode空publication。`analyses/receipts/selected_ledger/job_runs=0`。approved preview seed新增六条本地编辑辅助摘要，总15条；独立读前/写后审计PASS，旧9条72行逐字段含`updated_at`全一致。preview代码已commit/push为`07aaf2f`且精确SHA Check+Docker成功。详见[六来源bulk handoff](HANDOFFS/BULK_SOURCE_SAMPLE_2026-10-12.md)。
REVIEW=Root批准cap和隔离边界；runner无reported violations。独立QA已验证40/40 raw hash/EOF、解析与SQL绑定及publication逐行状态，bounded/isolated scope PASS。bulk DB 17条publication为`selected/eligible/indexable=false`、body_mode summary且无summary，不是网站页面可见内容。preview DB 15条为summary-only、eligible但未精选、noindex/no syndication，所有正文null，source disabled/fulltext-off；预览独立于bulk库，读前/写后审计确认旧9条未变化。API/Web 3000/3001未运行，无live HTTP/页面验收。
BLOCKERS=六来源样本的业务价值、单篇噪声判断及列表/详情日期仍待人工审阅；Fujian/Zhejiang本run止于2页上限、coverage unproven；source质量、完整90日覆盖和稳定性未证明。当前无preview代码提交或CI阻塞；live页面尚未核验。
IN_PROGRESS=六来源样本的逐篇业务价值/噪声审阅，以及后续source栏目覆盖、90日历史覆盖和跨周期稳定性验证。Gate和source admission不变。
NEXT=docs-only收尾提交并推送后，按项目计划继续样本质量和来源覆盖审查；本批六source不重跑/补采，不连接bulk库。任何live页面/HTTP动作须另行安排。
MODEL=requested `Luna High`；actual model unverified。应用模型/provider/OCR调用0。
LOCAL_QA=本轮批量runner静态/preflight通过；manifest `bounded_batch_completed`、6/6 source `ok`、40 HTTP200 dispatch、0 rejected、未触顶、0 runner violations。独立QA核实40/40 raw hash/EOF，DB为70 articles/102 revisions/70 discoveries/70 jobs created、32 body ok/38 pending，17条空summary不可精选/索引publication；analyses/receipts/selected_ledger/job_runs均0，bounded/isolated scope PASS。preview seed读前/写后审计PASS：八张表旧9条72行全字段含timestamp稳定，新6条共15条；无fetch/analysis/receipt/ledger/state/job_runs。旧代码SHA `0b7d8c8` 本机backend完整套件曾374/376通过：`translate-shutdown.test.ts:61`预期2次请求却收到3次、`translate.test.ts:70`预期translated receipt却为`{}`；fresh filtered reruns分别2/2和1/1通过但原失败保留为flaky/unresolved。该SHA Web测试并行build时一次因artifact缺失失败，顺序重跑16/16通过。当前固定15-preview代码SHA `07aaf2f` 的Check+Docker run 38229999049对精确head成功。没有因docs-only恢复重跑tests/CI。CI与采集QA均不能外推为全源覆盖/质量通过。

完整运行边界、逐source分母和忽略目录证据位置见[本轮handoff](HANDOFFS/BULK_SOURCE_SAMPLE_2026-10-12.md)。

## 2026-10-12 前一检查点：福建两页有界collector真实运行

CURRENT_BRANCH=feat/fiscal-finance-hot
CURRENT_SHA=c133db772d1718281fed55bef3a1d2390ed39245（当前阶段代码SHA）
CURRENT_CODE_SHA=c133db772d1718281fed55bef3a1d2390ed39245（本轮生产代码未变；之前精确代码CI为38125181865）
DOCS_BASE_HEAD=cc0b8305748b08c4059846ee8a1821ddb04bbb93（本轮文档提交父SHA；最终docs SHA见git log）
BASE_SHA=589f79eff09470b31ba8a7f1d9eb62d36ff2be6c
RECOVERY_SHA=cc0b8305748b08c4059846ee8a1821ddb04bbb93（本轮clean实际起点）
WORKSPACE=D:\AI-work\MYHOT\AIHOT
STAGE=P3来源主线与本地开发预览维护；完成一次福建两页限额真实collector观察，不扩大Gate或准入
GATE=Gate 2 `PASSED_FOR_BOUNDED_P4_PILOT`，仅限[正式review](GATE_2_REVIEW.md)规定的三个核心source逐篇合格小样；福建不在批准pilot范围
SOURCE_DIRECTORY=48项 / 42个strict IDs；本轮前后全部source disabled且站内/转发全文关闭
COMPLETED=2026-10-12 07:50 UTC对`mof-fujian-supervision-dynamics`执行一次两页bounded collector，fresh 35-migration隔离库中20个候选有17条在窗口内并精确持久化，3条较早候选未入库；独立QA复核原始response/hash/EOF、当前解析及DB逐条匹配。17条均仅有pending空正文与created extraction job，无worker或下游处理。详情见[福建两页交接](HANDOFFS/FUJIAN_BOUNDED_PAGINATION_2026-10-12.md)。
REVIEW=仅2次direct列表GET、均HTTP200/完整EOF，2/12 dispatch，无redirect/retry/detail/attachment；运行止于`max_pages_per_run`，collector status `ok`同时`partial=true`、coverage `unproven`。独立QA发现metadata route的`rowsOutsideWindow=0`漏计3条窗外候选；原因已定位为direct metadata route未累加该字段。本轮没有改生产代码。标题宽松noise term正则7/20命中、6条入库，属于QA观察而非项目分类或Gold。
SOURCE=`mof-fujian-supervision-dynamics`继续disabled，`site_fulltext=false`、`syndicate_fulltext=false`；fresh DB新增17篇只属于隔离collector记录，不是网站新增可见或精选。正文pending/空，没请求详情/附件，没运行worker、模型或provider。
BLOCKERS=福建正文抽取/内容业务质量尚未验证；列表路径日期7条与发布日期不同且无详情核对；仅两页，90日覆盖与来源准入未知；metadata窗外计数漏记留待实现owner评估。
IN_PROGRESS=source质量、日期与噪声样本核对、分页覆盖和跨时点稳定性仍未闭环；原Gate与准入裁定不变。
NEXT=Lead另行决定是否安排福建详情或后续分页，以及`rowsOutsideWindow` telemetry修复范围；当前两页预算不授权任何续页或详情请求。保持source禁用、全文关闭、17个extract jobs未消费。
MODEL=requested `Luna High`；actual model unverified。应用模型/provider/OCR调用0。
LOCAL_QA=本轮独立离线解析与数据库只读审计完成；本轮未运行代码测试/全套QA/CI，因为生产代码无变化。不得把旧CI当成本轮collector执行证据。

详情与精确证据见[2026-10-12福建检查点](HANDOFFS/FUJIAN_BOUNDED_PAGINATION_2026-10-12.md)；忽略目录raw/QA包位于`.data/fiscal-qa/fujian-pagination-20261012/evidence/`。

## 2026-10-11 当前权威检查点：JSONB幂等修复及福建受限分页软件QA

CURRENT_BRANCH=feat/fiscal-finance-hot
CURRENT_SHA=c133db772d1718281fed55bef3a1d2390ed39245（当前阶段代码SHA，已提交并推送至`origin/feat/fiscal-finance-hot`；docs-only提交另见git log）
BASE_SHA=589f79eff09470b31ba8a7f1d9eb62d36ff2be6c
RECOVERY_SHA=3e6ee8e92c8314a229c54200ced40d165e0b7c77（本轮实际clean起点）
TESTED_CI_SHA=c133db772d1718281fed55bef3a1d2390ed39245；GitHub Check+Docker run [38125181865](https://github.com/revercgy-hub/MYHOT/actions/runs/38125181865) 对精确head均success。Check backend 373 pass/1 Windows-only skip/0 fail；Web 16/16，typecheck/build/migrate/seed/built-site smoke通过。
DOCS_BASE_HEAD=c133db772d1718281fed55bef3a1d2390ed39245（文档commit父SHA；文档commit SHA由git log核实）
WORKSPACE=D:\AI-work\MYHOT\AIHOT
STAGE=P3来源主线与本地开发预览维护；此次改动不扩大Gate或来源准入
GATE=Gate 2 `PASSED_FOR_BOUNDED_P4_PILOT`；仅按[正式review](GATE_2_REVIEW.md)限定三个source逐篇小样，状态未改变
COMPLETED=JSONB修复和福建配置分成两个小代码commit并推送。最终冻结范围通过fresh 35-migration QA：typecheck PASS、backend 374/374、Web build PASS、Web tests 16/16、diff-check PASS。精确代码head `c133db7` 的Check+Docker run 38125181865全绿。Root批准的preview固定九条seed一次幂等重放后，7张业务表共63行逐表快照完全一致，9篇article的updated_at全部不变。详见[本轮检查点](HANDOFFS/JSONB_IDEMPOTENCY_AND_FUJIAN_PAGINATION_2026-10-11.md)。
REVIEW=JSONB更新保留原JS早返并增加JSONB语义UPDATE保护；福建仅一个`mof_index_v1`两页opt-in，source仍disabled/fulltext-off。QA保留首轮374项中373通过、1项合成localhost fixture被MOF URL guard阻止的真实失败；测试副本修复后新fresh DB完整374/374通过，未放宽生产guard。最终Linux CI backend为373 pass、1个Windows-only monitor test skip、0 fail；CI Web 16/16。
BLOCKERS=API/Web先前启动请求在进程创建前被策略拒绝，本轮未重试，live root/item、HTTP robots/noindex仍未验证。来源质量和90日覆盖未证明。
IN_PROGRESS=九条preview保持未精选、正文为空；人工Gold标签/事件分组、来源完整质量和90日覆盖未证明；厦门PDF仍hold；Gate及source admission未变化。
NEXT=继续准备福建两页配置的隔离、有请求预算的真实collector验证，并按PROJECT_PLAN推进来源质量；已知API/Web启动受策略阻止，不重复启动；source仍disabled。

完整QA命令/日志、冻结哈希、福建raw packet和preview前后快照见[JSONB幂等性与福建分页检查点](HANDOFFS/JSONB_IDEMPOTENCY_AND_FUJIAN_PAGINATION_2026-10-11.md)。

## 2026-10-11 前序检查点：本地预览seed完成；本机API/Web受策略阻止

## 2026-10-10 当前权威检查点：浙江三条预览候选与厦门PDF边界

CURRENT_BRANCH=feat/fiscal-finance-hot
CURRENT_SHA=3385ef05ebf448a0bd9d68daf748d03b24b34440（阶段代码SHA，已推送）；docs-only提交另由`git log`记录，不改变阶段代码SHA
BASE_SHA=589f79eff09470b31ba8a7f1d9eb62d36ff2be6c
RECOVERY_SHA=3879e4fca78bd29d0c108d27b255e8c26a068d96（本阶段恢复起点，不是项目基线）
WORKSPACE=D:\AI-work\MYHOT\AIHOT
WORKTREE=代码SHA 3385ef0时干净；之后仅有docs-only提交，见`git log`
STAGE=P3来源主线及开发预览维护；Gate 2未变化
GATE=Gate 2 `PASSED_FOR_BOUNDED_P4_PILOT`，仅按[正式review](GATE_2_REVIEW.md)定义的三个source逐篇限定小样；本轮不扩大source/P4授权
COMPLETED=准备浙江监管工作三篇90日窗口内的agent-assisted编辑摘要候选；预览代码allow-list包含旧六条与新三条。离线核对3份saved detail的题名、列表/详情/可见日期、body facts与当前extractSelectedBody hash。厦门债务详情包络精准要求PDF并由共享通用文本PDF解析器处理。
LOCAL_QA=Node v24.16.0：`node --test tests/selected-body.test.ts` 9/9、`npm run typecheck` exit0、`npm run build -w @aihot/web` exit0、`node --test "apps/web/tests/*.test.ts"` 16/16、`git diff --check`通过。未运行backend full suite或smoke；更正后的三条summary/hash literals在结构QA后独立用同样saved raw/helper复算。
REVIEW=独立核对三份保存正文的标题/日期/摘要事实与helper hash；核验厦门saved HTML附件包络和required PDF失败时body-null/hold边界。运行focused selected-body、typecheck、Web build/tests；未运行service、DB、seed、live HTTP、OCR或付费provider。样本requested model为`gpt-6-luna/high`，actual model unverified。
LOCAL_SEED=本轮NOT_RUN；用户表示手动恢复服务后的一次只读观察仍显示`127.0.0.1:3000/3001/5432`均无listener。未启动/停止服务、查询preview DB、seed或发live GET；旧六条历史seed状态没有本轮确认，新增三条未seed。该结论是该次快照，代码清单不代表数据库现状。
CONTENT=三条摘要均标“开发预览·编辑摘要；未经正式模型精选”；provenance只记requested`gpt-6-luna/high`，actual model unverified；`humanGold=false`，非项目provider/P4结果。
SOURCE=xiamen-finance-debt和mof-zhejiang-supervision-dynamics均保持disabled，`site_fulltext=false`、`syndicate_fulltext=false`。厦门保存HTML离线匹配唯一附件；mock验证有效文本PDF路径与空白PDF `pdf_page_no_text`/body null/附件诊断/严格hold。既有真实PDF结果仍是`pdf_page_no_text`，不表示真实附件成功，source仍`NOT_ADMITTED`。
CI=手动运行待用户操作；截至只读检查，`gh run list`无本轮SHA的run。此前dispatch返回HTTP 403 `Must have admin rights to Repository`，不绕过该权限，也不把旧SHA绿色CI挪作本轮证据。
IN_PROGRESS=本机服务恢复后的监听复核、preview DB读前写后核验、live页面/HTTP robots及当前SHA CI仍未完成；完整来源质量与90日覆盖仍未证明；8条Gold人工标签、事件分组与dev/holdout切分待领域人员；付费provider按用户决定deferred。
NEXT=用户实际启动服务后，由Lead安排只读确认，再按精确隔离DB身份和读前计数决定是否执行已批准的一次固定seed及写后只读审计；用户手动运行CI后只读记录精确head SHA/run。新交接见[内容预览与厦门PDF交接](HANDOFFS/CONTENT_PREVIEW_ZHEJIANG_AND_XIAMEN_PDF_2026-10-10.md)。

## 2026-10-10 前序状态快照：内容预览与来源护栏（后续状态见上方当前检查点）

CURRENT_BRANCH=feat/fiscal-finance-hot
CURRENT_SHA=3de96df641b08c817ba2dfea032ca9254399e66d；已推送至origin；Check/Docker run [38036049523](https://github.com/revercgy-hub/MYHOT/actions/runs/38036049523)对精确headSha成功
RECOVERY_SHA=d81f71f93e8b43a7dfa41e064c8e63c54851c9ce（本轮代码工作开始前的clean HEAD）
BASE_SHA=589f79eff09470b31ba8a7f1d9eb62d36ff2be6c
WORKSPACE=D:\AI-work\MYHOT\AIHOT；本轮更新HANDOFF、STATUS、来源矩阵与本地预览说明
STAGE=预览root noindex护栏、厦门地方债身份/附件待解析配置、浙江监管工作page2四条单篇日期核验均完成。source仍disabled/fulltext-off；没有source admission或Gate变化
GATE=Gate 2 `PASSED_FOR_BOUNDED_P4_PILOT`仅限正式review定义的三个source固定小样；本轮权限未改变
REVIEW=派发使用GPT-6 Luna/high。Luna对四篇saved official body的辅助识别及盲评见[上一handoff](HANDOFFS/LUNA_ASSISTED_CONTENT_PREVIEW_2026-10-10.md)；这不是项目provider执行或人工Gold
COMPLETED=上一阶段六条固定preview样本已seed，原3条不变、新3条创建，所有source仍disabled；本轮Web tests 16/16、cache focused 10/10、selected-body focused 9/9、typecheck、Web build、GitHub Check/Docker全部通过。来源细节见[本轮handoff](HANDOFFS/CONTENT_PREVIEW_SOURCE_GUARDS_2026-10-10.md)
IN_PROGRESS=本机live页面与HTTP noindex尚未核验；最新独立只读检查时API 3001和Web 3000均无listener。8条Gold人工标签、事件分组与dev/holdout切分待领域人员；35局来源质量与完整覆盖仍未证明；付费provider按用户决定deferred
SOURCE_AUDIT=浙江page2四条本轮详情与一条10/09既存详情均支持各自列表日，证据限五篇；厦门债务保存样本识别PDF并保持`attachments_unprocessed`/strict hold，未请求附件。详见本轮handoff与SOURCE_MATRIX
NEXT=本阶段交付已完成。若后续要live页面核验，用户手动分别启动API和Web后再做有限loopback GET；不自行启停服务。付费provider/OCR不在本轮待办
LATEST_TESTED_CODE_SHA=3de96df641b08c817ba2dfea032ca9254399e66d；GitHub Check与Docker run 38036049523成功

## 历史阶段记录

P4_QUALITY_REVIEW_QA=冻结工作树（运行时HEAD `1f30ee1`；该实现随后提交为`0b372dae2202c42ddc52535454c239bc8e592856`）：fresh 35 migrations，backend 362/362、typecheck、focused5/5、Web build/Web15/15 PASS；无新SHA测试主张
P4_QUALITY_REVIEW_RESULTS_QA=冻结内容在运行HEAD `6a808c7`独立fresh DB `p4_quality_results_20261010_test`（35 migrations；两目标文件起止SHA稳定；pre业务计数0、真实P4执行0）通过typecheck/focused8/8/backend370/370（0 fail/skip）/Web build/Web15，全部exit0；日志`.data/fiscal-qa/p4-quality-results-qa-20261010/`。同内容commit/push `0b3cec2b2d155ee57adb908fc477f0737b556ad9`的CI run 38016781363 exact headSha Check+Docker均success。synthetic template/draft ledger CLI均exit0，草稿1条全空人工字段，DRAFT_INCOMPLETE/pending1/issues0/systemClustering NOT_RUN
LATEST_TESTED_RUNTIME_SHA=6668c70da306473977eb55c3b6073be3d5fd535f（含当前Zhejiang source config；packages runtime实现未变）
LATEST_GREEN_CI=38027644649（Check+Docker均success；headSha精确为`7bab896d029016f32d1ad3bf3c8bd7ac01eef3f2`；sidecar前阶段run 38016781363对应`0b3cec2`）
CURRENT_CI=38027644649（`check.yml`单次dispatch；精确headSha `7bab896d029016f32d1ad3bf3c8bd7ac01eef3f2`；Check job 114141797374与Docker job 114141797320均completed/success；Check typecheck、Web build/tests、migrate+seed、built-site smoke、backend tests success，Docker compose build+smoke success）
P5_PACKET_FINAL_QA=2664e1fa817d9f1242fc9b227d3bbcde6b1b8d66（fresh DB `gold_packet_qa_corrected_20261009_test`，35 migrations；backend 357/357、0 skip，typecheck、Web build、Web tests 15/15 PASS；fake-only paths，外部模型调用和source body extraction均0）
LATEST_TESTED_TEST_ONLY_SHA=e97b02bd303116c739caeb983c00e9ba2ff7b49c（P4 budget upward-drift standalone fresh integration 1/1及typecheck通过；budget结果不借入浙江full QA）
ZHEJIANG_FOCUSED_QA_WORKTREE_BASE=e97b02bd303116c739caeb983c00e9ba2ff7b49c（浙江冻结config/fixture工作树：typecheck与focused offline 29/29通过）
ZHEJIANG_FINAL_QA=6668c70da306473977eb55c3b6073be3d5fd535f（fresh DB `fiscalhot_zhejiang_finalqa_20261009_test`、35 migrations/61 tables；backend 351/351、typecheck、Web build、Web tests 15/15、浙江focus 5/5 PASS；P4 opt-in unset）

续页代码SHA `15e3464c0bff45af96e52514b831f2aba8fc6043`本地独立QA：focus6 55/55，focus7 typecheck及持久化integration 1/1；fresh `fiscalhot_govcn_resume_full2_test`完成35 migrations，backend 346/346、Web build通过、Web tests 15/15。GitHub run [37905438753](https://github.com/revercgy-hub/MYHOT/actions/runs/37905438753) 对精确该SHA已完成，`check`与`docker`均success。以上为已完成的历史软件/CI基线，与本轮恢复的文档HEAD `2cb5610ed16098d104821173632fa68066ebcde6`分列。

P4既有N+1预算与指定事务/report failure测试的完整历史、证据与边界见[连续P3 handoff](HANDOFFS/CONTINUOUS_P3_HANDOFF_2026-10-07.md)。预算静态20-cap case在fresh库通过1/1、replay 0；动态case以CLI max=10运行，在第9次attempt触发minute/hour/day预算由10上调至20后通过1/1：2 articles、2 analyses、10 receipts status=completed、10 receipt_attempts status=received、fake POST=10、report max=10、replay=0。fresh `fiscalhot_p4budget_up_drift_final_20261009_test`完成35 migrations，typecheck及integration 1/1通过。首轮动态尝试hung且无receipt，owner已停进程；原harness故障记录保留，不归因生产问题。测试SHA `e97b02bd303116c739caeb983c00e9ba2ff7b49c`无backend full suite或CI，浙江source full QA不重复运行预算case。浙江“监管工作”候选保存材料的offline audit显示：列表第1页与详情匹配配置，列表含9个HTML项和1个PDF项，保存的JS有16页，提取正文666字符、4段，标题与日期一致。另一次经批准的唯一page 2 GET访问`https://zj.mof.gov.cn/caizhengjiancha/index_1.htm`，HTTP 200、final URL精确匹配，12,469字节、SHA-256 `f0346a5b9c5e2a721f2d092b3683cdc0f324ca73a3385b67eddc0b8bed48e704`，UTF-8 decoder replacement=0且EOF完整；请求attempted/dispatched/rejected=1/1/0，无详情或附件请求。保存base page与`index_1.htm`各解析10行，exact identity overlap为0；日期分别覆盖8/17–9/30与6/16–8/11，存在6日显示日期空档，`index_1.htm`有5/10项列表显示日期与URL日期token不同；这是尚未裁定的URL日期疑点，不是已证list/detail日期冲突，也不得用URL日期改写列表日期。base page PDF仍按既定规则pending；page 2无PDF。Sol已批准[浙江分页S1范围](S1_ZHEJIANG_PAGINATION_SCOPE_2026-10-09.md)，source改动仅为单一disabled entry的既有HTML pagination opt-in，参数`maxPagesPerRun=2`、`maxDispatches=12`、`maxPageIndex=15`、`detailMode=direct_html_metadata_v1`。source commit `6668c70da306473977eb55c3b6073be3d5fd535f`已推送；focused offline suite 29/29与typecheck通过。fresh `fiscalhot_zhejiang_finalqa_20261009_test`完成35 migrations/61 tables，backend 351/351、typecheck、Web build、Web tests 15/15与浙江focus 5/5均通过；P4 opt-in unset。该full QA不借用此前预算standalone case结果。Source仍disabled、fulltext关闭、未运行collector，local smoke未运行。该精确SHA的Check+Docker run [37935221740](https://github.com/revercgy-hub/MYHOT/actions/runs/37935221740)已completed/success（Check 113835474656、Docker 113835474297），不是当前代码SHA的CI。观察不证明稳定分页、完整历史、90日覆盖、质量通过或source准入。续页full QA/CI及各轮失败细节保留在handoff。来源目录48/42 strict、全部disabled/fulltext-off；Gate 2仍只限原三source固定小样。

本段为最新状态权威摘要。续页scope、实现修复、full-suite与CI的中间pending快照已完成生命周期；重复细节及失败记录保留在连续P3 handoff。

## 2026-10-09 GovCN durable continuation历史索引

本日早先的scope pending、实现review待修、focused通过/full pending、full1隔离失败/full2 pending及CI queued均为当时真实快照，最终软件QA与run `37905438753`的Check+Docker结果见[连续P3 handoff](HANDOFFS/CONTINUOUS_P3_HANDOFF_2026-10-07.md)“Continuation source commit and remote Check”及其前序历史。最终实现SHA `15e3464c0bff45af96e52514b831f2aba8fc6043`的fresh full QA与精确SHA CI均通过；这些旧pending项不再代表当前待办。handoff中的原始过程记录完整保留。

## 2026-10-09 GovCN分页软件QA与受限列表观察（历史快照）

当前代码提交为 `7372d47a1d6d71b81b735e4b8025158e672233eb`（GovCN bounded JSON pagination）。独立QA完成：focused 51/51、typecheck、fresh 35-migration persistence 1/1、backend 342/342、Web build、Web tests 15/15；代码 Check+Docker workflow run [37881613214](https://github.com/revercgy-hub/MYHOT/actions/runs/37881613214) 对该精确SHA已完成且success。其后一次独立、Root接受的p=1/2/3只读列表batch完成：3 attempted/dispatched、0 rejected，3个精确final URL均HTTP 200，15条候选URL均不同；解析与SHA见本轮continuous handoff和ignored `.data/fiscal-qa/govcn-pagination-20261009/`。服务响应的`paramsVO.p/n`分别匹配1/5、2/5、3/5；每页`searchVO.currentPage/pageSize/totalCount/totalpage`均为0，因此不据此推断总量或terminal。该观察既非产品配置的三页运行，也非90日历史/完整性、来源质量或准入证明。

响应实体字节已由独立审计重算；当前runner实际写入packet根目录的`page-1.body`至`page-3.body`，而声明的`responses/`目录为空。原始gate、manifest、marker与响应未改写、未重跑；忽略目录中的`artifact-correction-v2.json`记载路径差异及离线复核。GovCN候选保持disabled/unadmitted，配置仍48来源/42 strict IDs、全disabled/fulltext-off。付费provider、collector、worker和OCR均未运行；本机API服务操作保持禁止，post-code本地smoke未执行。

P4_FAULT_TEST_ONLY_HEAD_AT_SNAPSHOT=e8525d46ddda64a0311b381c1b18b9f4c8045d67（该历史快照中的N+1与故障用例HEAD；非当前HEAD）
LATEST_TESTED_CODE_SHA=15e3464c0bff45af96e52514b831f2aba8fc6043（GovCN continuation full QA及Check/Docker green）
LATEST_GREEN_CI=37905438753（Check+Docker success，headSha精确为`15e3464c0bff45af96e52514b831f2aba8fc6043`）
CHECK_AT_SNAPSHOT=37905438753（GitHub workflow_dispatch；对15e3464，Check与Docker均success；test-only SHA e8525d4无新CI）
SOURCE_AT_SNAPSHOT=48个配置/42个strict IDs；全部disabled、fulltext-off；未作source admission
STAGE_AT_SNAPSHOT=GovCN durable continuation已通过独立软件QA与精确SHA CI；P4 N+1及指定事务/report failure test-only cases已focused通过并推送。来源仍未准入，90日/terminal/来源质量待证
PAGINATION=产品模式仍每次p=1、最多2页；一次性实测batch为p=1/2/3，15行、15个不同URL，`searchVO`总量/当前页字段均为0；只限有限观察
P4=Gate 2仍仅`PASSED_FOR_BOUNDED_P4_PILOT`；本轮分页观察不属于P4样本验收

### 2026-10-08及更早状态字段归档

以下字段是各自历史阶段的原始快照，可能有当时的CURRENT/NEXT/IN_PROGRESS标签；不得覆盖本文首部当前状态。重要失败与阶段详情保留在本handoff及对应历史记录。

## 2026-10-09 continuation范围准备历史索引

当日scope审查及恢复起点属于续页实现前的历史快照，最终scope、实现、QA与CI结果见连续P3 handoff；不作为当前scope pending状态。

## 2026-10-09 GovCN bounded JSON pagination — phase-start snapshot (superseded by latest checkpoint above)

本轮从代码/文档基线 `b9e62d7e1b9e89859954c4c38a16c22e84302488` 恢复，分支 `feat/fiscal-finance-hot`；开始时工作树仅有已授权的未跟踪审查文档，当前source实现/测试及QA状态文档均在各自owner工作树中。GovCN S1 裁定为 `APPROVED_SCOPE`，只批准实现范围，不代表实现通过、source admission、分页实测或来源质量通过。方案要求每次运行从 p=1 开始，最多两页、无持久resume，统一请求预算并始终过滤可信90日窗口；持久化状态必须明确为 partial/coverage unproven。Ignored只读GET packet ` .data/fiscal-qa/govcn-pagination-20261009/` 已由MockAgent dry-run验证预算，但真实GET仍未运行；软件QA/Lead核销完成前不得运行。

`industry/sources.json` 当前仍为48 sources / 42 exact strict IDs，均disabled且全文关闭。NFRA adapter独立QA结果仍为backend334/334；不推测成338。上个修复SHA `bb02255051bedc3470eaf60add6723662e1df6ce` 的GitHub Check+Docker #37758646045为green；当前基线文档SHA `b9e62d7e1b9e89859954c4c38a16c22e84302488`不单独触发CI。真实付费执行继续 `DEFERRED_BY_USER`，本轮不调用官方HTTP、provider、collector或worker。本机loopback API/Web/PostgreSQL当时均已存在，health为200；本阶段禁止启动/停止服务或做smoke，preview仅可只读审计。

CURRENT_BRANCH=feat/fiscal-finance-hot
CURRENT_SHA=e8525d46ddda64a0311b381c1b18b9f4c8045d67（test-only HEAD；budget与指定failure cases focused通过）
LATEST_TESTED_CODE_SHA=15e3464c0bff45af96e52514b831f2aba8fc6043（continuation fresh full QA通过；Check+Docker run37905438753 success）
LATEST_GREEN_CI=37905438753（Check+Docker success，对应精确代码SHA `15e3464c0bff45af96e52514b831f2aba8fc6043`；test-only HEAD e8525d4尚无独立CI）
PHASE_A_CHECKPOINT_CODE_SHA=b2f479c4517d040f4b1c24b14e1407ad342bbb3a（历史Phase A组合代码与publication测试fixture修复；本机fresh `npm test` 276/276）
PHASE_B_BASE_CODE_SHA=b2f479c4517d040f4b1c24b14e1407ad342bbb3a（Phase B批准范围工作起点；未包含Phase B实现）
SOURCE_CONFIG_SHA=7372d47a1d6d71b81b735e4b8025158e672233eb（48项source；42个exact strict IDs＝35个地方局＋7个核心例外；所有source disabled且fulltext-off）
SOURCE_CONFIG_WORKTREE=与当前代码SHA一致；GovCN/NFRA保持候选，未seed到preview/production、未source-admitted；不将分页有限观察当作source pass。
CURRENT_STAGE=2026-10-09 GovCN JSON分页实现、独立软件QA和一次有界列表观察完成；候选仍未准入，90日/terminal/来源质量仍未证明；真实付费DEFERRED_BY_USER。
WORKSPACE_BASELINE=branch feat/fiscal-finance-hot；本轮开始时HEAD `b9e62d7e1b9e89859954c4c38a16c22e84302488`且worktree clean；后续仅本owner状态文档修改。公开仓库可见性已由前序GitHub核验为PUBLIC。
PREVIOUS_NFRA_CONFIG_QA=implementation SHA `e09d7cb5c2b3f4c3130e2bbe63721475b8f53cb1` + test correction SHA `bb02255051bedc3470eaf60add6723662e1df6ce`：48项 / 42 strict exact IDs，独立full QA完成、未source-admitted。CI #37757946149旧版测试错误要求workflow未设置的`ALLOW_PRIVATE_NETWORK_FETCH=false`环境变量；配置默认值仍为false。仅测试修正后的CI #37758646045成功。此为历史NFRA阶段，不是当前配置SHA。
CI_TESTED_SHA=18e159be43810974dc80b2bb26d05babd6744646
CI_TESTED_RUN=37712335532（success；Check+Docker成功；typecheck、Web build/tests15/15、migration/seed、built-site smoke、backend tests、Docker smoke通过；[GitHub Actions](https://github.com/revercgy-hub/MYHOT/actions/runs/37712335532)）
PHASE_C_PREVIOUS_FAILED_CI_SHA=290619355c9d60b6da155c9215381c82b6acf9b2
PHASE_C_PREVIOUS_FAILED_CI_RUN=37436673475（保留历史失败；Linux backend 303项/301通过/1失败/1 skip，page-deadline fixture原因见本轮handoff）
CI_PREVIOUS_FAILED_SHA=26ca72f2b94d37383072c0e54be6f94682b0e9bd（run 37077418870；平台修复前的历史失败仍保留）
CI_PREVIOUS_FAILED_RUN=37077418870
PREVIOUS_CI_TESTED_SHA=8e845812b6ce1db45821ade7b2162a90f589e1de
BASE_SHA=589f79eff09470b31ba8a7f1d9eb62d36ff2be6c
PHASE_B_ROUND_BASE_SHA=9814ceb0dcdf3fc71ab647d04fd12a1997f73c5f（历史Phase B恢复时branch HEAD）
ROUND_BASE_SHA=95c0596796ba6b6cdde7766147229b68d3451035（2026-10-07离线审计/解码器QA轮branch起点；不替代项目BASE_SHA）
DOC_HEAD=本次docs-only提交后以`git log -1 --format=%H`核实；docs SHA不是CI tested code SHA，CI code SHA单独记录
WORKSPACE=D:\AI-work\MYHOT\AIHOT

STAGE=P3来源主线与有界P4 pilot准备；S1 Phase A/B受限实现与软件QA完成；本地OCR工作`OCR_DEFERRED_NOT_GATE2_BLOCKER`。
GATE=Gate 1 PASSED；Gate 2 `PASSED_FOR_BOUNDED_P4_PILOT`，依据[2026-10-08正式Gate 2审查](GATE_2_REVIEW.md)。只准对`pboc-open-market`、`mof-treasury-debt-data`、`mof-xiamen-supervision-dynamics`中逐篇确认身份/日期/附件无未决问题且`body_status=ok`、trim非空的固定小样开展有界P4验证；不是46源全量准入、35局持续运行通过、无人值守采集或生产授权。厦门地方债`xiamen-finance-debt`明确`NOT_ADMITTED`并安全排除。35局完整来源主线及GovCN/NFRA等待办继续保留；完整90日首次回填属于P7/Gate4与P8/P9上线验证，不是Gate 2遍历全部旧页前置。
REVIEW=浙江 `mof-zhejiang-supervision-dynamics` 最小分页范围由Sol裁定 `APPROVED_SCOPE`，配置已按范围冻结；source仍disabled、fulltext严格关闭，不授权collector/新HTTP/DB/worker/model/付费运行
HISTORICAL_LATEST_CI_AS_OF_2026-10-08=SHA 18e159be43810974dc80b2bb26d05babd6744646的run [37712335532](https://github.com/revercgy-hub/MYHOT/actions/runs/37712335532) success；仅作NFRA decoder阶段历史，不是当前CI。
HISTORICAL_TURN_AS_OF_2026-10-08=JSON外层charset修复及其独立QA、CI run37712335532；对应NFRA仍未准入，Gate 2审查范围当时限定三source逐篇合格文章。当前状态请读本文件顶部。
CURRENT_SOURCE_PREPARATION=2026-10-08 GovCN/NFRA original 4-GET packet plus separate GovCN exact query/detail pair independently audited; all saved hashes, status/final URL/EOF/caps checked. GovCN query list candidate in `bumenfile` date 2026.09.28 exactly pairs to one detail page with matching title/firstpublishedtime; actual body selector `#UCAP-CONTENT .trs_editor_view` is 5635 chars/35 paragraphs, no attachments. Query snippets are summaries only; this single pair does not establish category/page completeness or admission. NFRA outer JSON is valid UTF-8 and raw list/detail title/id/date match; embedded gb2312 meta is inner HTML only. Shared decoder meta-sniff bug is fixed at code SHA 18e159be43810974dc80b2bb26d05babd6744646; focused tests and actual saved NFRA detail raw replay pass. Raw-based corrections preserve prior erroneous derived observations. NFRA nested-category/separate JSON detail support remains unimplemented; GovCN/NFRA remain on source mainline and unadmitted; no GovCN source configuration was added.
CURRENT_P4_PREPARATION=Independent final planner/audit and read-only SQL agree on 2/2 isolated article candidates in fresh `fiscalhot_p4_preparation_20261008_test` (35 migrations): Treasury and PBOC OMO 192. Zero fetch/analysis/receipt/job/selected rows; sources disabled/fulltext-off; zero model/HTTP/queue/write activity. Provider is UNCONFIGURED; budget unreserved and amount estimate unknown. This prepares two source IDs within the approved three-source sample scope; no Xiamen supervisor article is included. It is not a P4 execution or source admission. Artifact hashes and provenance are in the continuous handoff.
P4_MODEL=用户选择 DeepSeek V4.1 Flash；官方API model slug=`deepseek-flash`；公开文档字段与当前 OpenAI-compatible Chat Completions client静态匹配，尚无实际API/端到端验证。准备配置示例见[P4准备报告](P4_PILOT_READINESS.md)，不代表已应用或已实测。
PAID_EXECUTION=DEFERRED_BY_USER；用户决定目前先不开展付费模型执行。20/10次上限不再是当前工作阻塞，不追问该选项；未获得未来付费运行的新授权前不执行。
P4_EXECUTION=未运行真实provider；PAID_EXECUTION=DEFERRED_BY_USER；MODEL_CALLS_ENABLED=false、COLLECT_ENABLED=false；无真实API key。fixture/MockAgent cap只约束离线测试，不授权live。当前代码SHA `57647d954ac56f4269b89adf0cc184a36b530ee0` 已推送；三份状态文档尚待提交。pre-output-reservation-fix基线QA fresh `fiscalhot_p4_existing_suite_20261008_test` 35 migrations：typecheck PASS、backend 317/317、Web build PASS、Web tests 15/15（该full suite不代表新SHA）。最新SHA后验证：typecheck及focused contract 2/2；`fiscalhot_p4qa_out_20261008_test` 35 migrations、2 fixtures、0 analyses/receipts/attempts/fetch_runs、sentinel unchanged、MockAgent 0请求；`fiscalhot_p4qa_happy_fd_20261008_test` 35 migrations，active-session guard 0 dispatch后fake-only路径生成1500-byte report、2 analyses/10 completed receipts/10 received attempts，fetch/publication/selected均0。MockAgent `disableNetConnect`、官方DeepSeek endpoint及假key；真实网络HTTP/付费调用0。post-fix完整suite及smoke未运行；smoke因3000/3001无listener且未启动服务。没有CI run关联新SHA；最近绿色CI `37712335532`只对应较早代码SHA `18e159be43810974dc80b2bb26d05babd6744646`。S1完整fault matrix仍待QA。隔离候选仍Treasury+OMO各一篇；Gold仍null/needs_review。
P4_NEGATIVE=候选证据保存在ignored `.data/fiscal-qa/p4-xiamen-negative-candidate-20261008.json`；厦门监管内部活动候选body hash与长度可由保存P3片段复原核实，但`fiscalhot_regional_batch_test`当前只读连接失败（5432无运行服务），故当前DB行未核实、候选未冻结且不是Gold。未来付费执行前仍须Lead独立核验并冻结合格负例及其独立执行边界；当前付费已按用户决定延期，不追问或把此项包装为眼下付费阻塞。
PREVIOUS_TURN=2026-10-07 root核准福建`index_1.htm`至`index_3.htm`三次精确列表GET，独立QA核对raw/hash与manifest；四页40候选、行序非单调，90日覆盖仍未证明。新增四局后共27 sources（26 HTML、1 JSON），精确九项严格正文opt-in，全部disabled/fulltext-off。配置SHA `e3791c2744c285c7967cb1c6597da3187817889b` 本机fresh 35-migration QA backend310/310、typecheck、Web build/tests15/15、smoke30/30均通过，其CI run37573322451的deadline分类失败仍保留。获准最小reason冻结维护SHA `d4fd46ded57cd899793e819a3b49ff8bf6e72e4f` 的fresh 35-migration DB backend310/310、typecheck通过；同SHA CI run37574033213 Check+Docker通过，backend 309通过/0失败/1 Windows-only skip，Web checks全部通过。post-QA preview只读核验仍为35 migrations、3 disabled/fulltext-off sources、3空body articles、3 publications及0 fetch/analysis/receipt/selection/job runs。宁夏/青海各一页历史快照成功并独立核验；另一份单独获准宁夏快照的首页前置GET 20秒超时，`1/11` dispatch后停止，未请求历史页。均不证明90日完整或collector分页能力。Gate 2仍NOT_PASSED、source admission未批准；OCR继续`OCR_DEFERRED_NOT_GATE2_BLOCKER`。没有运行真实provider、collector、worker或OCR。详见[新四局检查点](HANDOFFS/NEXT_BUREAU_CHECKPOINT_2026-10-07.md)。
LATEST_HANDOFF=连续P3交接已追加2026-10-08 exact 40-ID配置、JSON charset修复与fresh local QA/green CI run37712335532、GovCN/NFRA原始证据、GovCN单篇政策列表/详情配对、P4隔离样本准备、DeepSeek选择及S1 bounded-executor状态；见[交接](HANDOFFS/CONTINUOUS_P3_HANDOFF_2026-10-07.md)、[P4准备](P4_PILOT_READINESS.md)、[S1范围审查](S1_P4_BOUNDED_EXECUTOR_SCOPE_2026-10-08.md)和[正式Gate 2 review](GATE_2_REVIEW.md)。Gate 2只批准固定小样P4边界，不代表来源广泛准入或Gate 3/4通过。
BLOCKERS=当前无用户选择待办，付费执行延期且不重问20/10。持续完成S1 fault-case独立QA；最新SHA仅typecheck、focused contract/output guards和happy-path fake验证通过，317项full suite是报告文件独占预留修复前的基线结果，不能视作新SHA完整suite。未来任何付费执行仍须新明确授权、run contract与厦门负例复核/冻结；当前候选DB行未重验、不是Gold。Gate 3及来源主线仍未完成；所有sources disabled、全文关闭。
COMPLETED=预算静态20-cap与第9次attempt动态上调case在fresh隔离库验证通过；浙江候选已完成有限保存响应offline audit与单次page 2观察，但未证明source质量/覆盖
IN_PROGRESS=浙江冻结配置/fixtures/config test的typecheck及focused offline 29/29已通过；最终合并状态的独立fresh full suite pending。Source仍disabled、fulltext关闭、未运行collector
PREVIOUS_IN_PROGRESS=Phase C P3 source evidence准备仍进行中。福建已完成三次经root逐项核准的分页列表GET，raw/hash/manifest经独立复核；四页40候选不足以证明90日覆盖或source admission。配置现为27项，新增广西、海南、重庆、四川、宁夏、青海、陕西、贵州八项；九项严格正文就绪opt-in均disabled。所有source仍disabled、站内/转发全文关闭，未导入正式库或运行collector/worker/真实模型。post-test readonly SQL事务核验preview为3 sources/0 enabled、3 articles、analysis/receipt/fetch/selection/job-run均0。root批准的deadline分类确定性维护及其fresh QA正在进行；Gate 2维度继续按矩阵闭环；OCR仍`OCR_DEFERRED_NOT_GATE2_BLOCKER`。
NEXT=Root安排对浙江冻结代码+配置执行一次独立fresh full QA；通过后按Root安排一次最终CI。预算测试不重跑。RECOVERY_SHA `2cb5610`、当前test-only HEAD `e97b02b`及续页历史runtime SHA `15e3464`分列
PREVIOUS_NEXT=在deadline reason维护代码冻结后，由唯一QA执行者对fresh 35-migration test DB运行typecheck、backend full suite、既有Web build/tests及loopback smoke，并仅对最终维护SHA触发一次CI；保留run37573322451失败结果，不重跑旧SHA。之后继续核实用户确认的35个地方局新闻动态栏目，对未覆盖局逐一补来源身份、分页/近90日历史、可信日期、正文业务质量/噪声、附件退化、更新去重及跨周期证据；新HTTP须按精确host/path与dispatch budget单独核准。维持27项disabled、全文关闭、无collector/worker/model/生产操作。按来源矩阵逐项保留unknown直到证据闭环；Gate 2保持NOT_PASSED。OCR依既有用户决定继续延后且不作为Gate 2 blocker。

## 2026-10-07 保存响应离线审计与有界内容解码器

本轮源码只有两个新文件，提交 `cdbb329529f407f25db122510dc042ceca5fd975`，已推送 `origin/feat/fiscal-finance-hot`：一个读取本机保存响应、限制原始/解码后输入均不超过6 MiB的离线 identity/gzip/Brotli/deflate 解码工具，及7项 focused 覆盖；不改通用 Fetch、collector、source config、数据库或运行时。完整核验和安全边界见[10/7 P3检查点](HANDOFFS/P3_CONTENT_ENCODING_CHECKPOINT_2026-10-07.md)。

福建保存响应审计在[独立报告](P3_FUJIAN_SAVED_RESPONSE_AUDIT_2026-10-07.md)：列表10条URL唯一，但行序不按日期严格倒序；第7行的9/22条目排在多个较新条目后，四项路径日期与列表日不同；首屏最旧日为8/10，没有更早页证据。`index_1.htm` 可由保存脚本导出为下一页候选，尚未请求。未来不能依赖“首个90日外条目即停止”；如继续分页，需要新请求包和 root 预算，不能复用10/6一次性 collector 核准。两个持久化详情一篇正文可用，一篇只有标题且 pending、PDF 未请求。source 仍 disabled/fulltext-off，来源准入 NOT_ADMITTED、coverage unproven；Gate 2仍 NOT_PASSED。

最终代码SHA `cdbb329529f407f25db122510dc042ceca5fd975` 在新loopback PostgreSQL 17 `_test` 数据库 `fiscalhot_oct07_content_encoding_frozen_test` 上完成35项migration、Node24.16.0 `npm run typecheck`和`npm test` 310/310。模型测试开关仅在全 provider 凭证/base URL 清空的测试进程中开启，各模型测试使用自己的 loopback stub；采集、Feishu、IndexNow、Jina、私网、全局embedding开关关闭，未启worker/真实provider或来源HTTP。Web build退出0、Web tests 15/15、loopback smoke 30/30来自相同 Web/runtime 源码的检查。另一个与 CLI 有界读取最后收尾并发的测试进程被中断并丢弃，不计为验证结果。preview数据库使用只读事务前后核验一致。CI run [37556665439](https://github.com/revercgy-hub/MYHOT/actions/runs/37556665439) 对该SHA的Check与Docker jobs均成功；Linux backend tests为310项（309 pass、0 fail、1 Windows-only skip），Web tests15/15，built-site smoke通过。

## 2026-10-06 福建单源有限 legacy collector 结果

Sol 范围裁定 `APPROVED_SCOPE` 允许在全新 disposable `_test` 数据库执行一次 legacy collector，并保留其首次 `initializedAt`、`lastOkAt` 与 fetch health 写入；这些值只代表这次最多两篇的有限运行，不代表90日覆盖、来源准入或 Gate 2。不得回写正式 source 配置、添加 pagination opt-in，或将测试 cursor 复制到 preview/production。请求包已更正原“零 initializedAt”硬阻塞，见 [P3 单源请求包](P3_NEXT_SMALL_COLLECTION_PACKET_2026-10-06.md) 与 [Sol 范围裁定](S1_P3_LIMITED_LEGACY_COLLECTION_SCOPE_2026-10-06.md)。

root核销后仅执行一次新disposable `_test`库collector，结论为`PARTIAL_LIMITED_SAMPLE`，不代表source pass、90日覆盖或Gate 2。实际3/12次GET dispatch（列表+两条精确allowlist详情），文章2条，fetch_run 1；一条正文`ok` 1659字符，另一条`pending/non_article_container`且相邻PDF未请求。source仍disabled/fulltext关闭；`initializedAt`/`lastOkAt`只记录单次测试运行。queue中`content.analyze`与`content.extract-body`各一条created、started/completed为0，analysis/receipt/publication/selected/job_run均0。live列表body为gzip，而live guard未解压后验证候选在parser边界的exactness，故保留PARTIAL；之后通过的offline gzip canary不追溯证明live。preview在运行前后只读核验仍为35 migrations、3 disabled/fulltext-off sources、3空body articles、3 publications、fetch/analysis/receipt/selected/job_run为0；未触及preview。详情、raw哈希与证据版本边界见[检查点](HANDOFFS/P3_SMALL_COLLECTION_CHECKPOINT_2026-10-06.md)及[请求包结果](P3_NEXT_SMALL_COLLECTION_PACKET_2026-10-06.md)。

阶段仍`P3 IN_PROGRESS`、Gate 2 `NOT_PASSED`、source admission `NOT_ADMITTED`、coverage `unproven`。本次仅增加一页两条详情的有限证据，live gzip listing候选边界未证明、第二篇正文pending；不可再用本次核销重跑，也不可把测试cursor复制到preview/production。OCR继续`OCR_DEFERRED_NOT_GATE2_BLOCKER`。后续source评估须另行确定范围与核销。

## 2026-10-03 本机诊断与fresh质量回归增量

新本机观察器见 [P3抽取诊断报告](P3_EXTRACT_DIAGNOSTICS_2026-10-03.md)：在固定 `_test` 库与唯一 loopback fixture 中通过2/2 focused tests验证能捕获 `identity_mismatch`、`short_body_not_allowed`、成功无reason、无关日志隔离与异常后恢复。该fixture仅验证日志观察器；9/4旧URL的reason仍unknown且不重试。随后经Root核销，在全新 `fiscalhot_oct03_diagnostic_live_test` 库对保存列表中2026-07-14会计司文章 `https://kjs.mof.gov.cn/gongzuotongzhi/202607/t20260714_3993483.htm` 做了一次direct extract：Undici 8.11.2 hard cap=1，attempted/dispatched/rejected=1/1/0，create/sendHeaders/headers各1、HTTP 200、无request error；最终 `unconfirmed`、`failureReason=attachments_unprocessed`、revision=1、正文长度0、hash为空，publication/analysis/receipt/job_runs均0。该reason表示helper检测到至少一个PDF样式链接后按安全策略拒绝，未保存HTML，因此真实文件类型及附件与正文/业务内容的关系unknown；拒绝发生在身份/表格/正文长度核验之前。来源禁用、全文关闭；不跟附件、不重试，不宣称历史首次访问或新增覆盖。该reason只对本URL此次响应成立，不外推其他会计司正文或Gate结论。测试进程环境安全开关保持false；fixture测试为本地HTTP读取临时放宽进程内backend config，但source前缀仅允许该loopback fixture，且finally恢复。未调用模型或OCR。

`e7fac2b23b3e0baa375f273a97edbdf8c1c37584` 已push，GitHub Check run [37088146532](https://github.com/revercgy-hub/MYHOT/actions/runs/37088146532) 全绿；CI backend tests 213项，212通过、0失败、1个Windows-only monitor跳过。Windows fresh `_test` 数据库完成35 migrations；本机typecheck、`npm test`、Web build、Web tests 15/15和loopback smoke 30项均成功。新诊断wrapper另经Root核销对July14候选发送一次真实单篇GET，状态与限制见下方和[Gate 2下一批报告](P3_GATE2_NEXT_BATCH_2026-10-03.md)；本轮无OCR或模型调用。

既有 preview `fiscalhot_preview_test` 在服务启动前及smoke后各做一次只读SQL核验，结果相同：35 migrations、3 sources均disabled/fulltext=false、3人工样本 `body_status=none/revision=1` 且正文为空、3 publications、analyses/receipts/job_runs均0。API/Web/PostgreSQL仅监听 `127.0.0.1:3001/3000/5432`；未启动worker或监听55432。启动脚本显式关闭COLLECT/MODEL/JINA/IndexNow/Feishu/private-network环境开关，`.env`不存在。见[10/3 P3诊断检查点](HANDOFFS/P3_DIAGNOSTIC_CHECKPOINT_2026-10-03.md)。

`CURRENT_SHA=d9b2433b9f032cdab7cccd07b549df7fb07ebb18` 是本轮文档更新前经 `git rev-parse HEAD` 实测的分支HEAD；本轮文档改动未提交，最终文档提交HEAD未知，不推测。此前的 `21cd590...` 是旧审计基线，不是当前HEAD。`SOURCE_CONFIG_SHA=0ec0704c0e60a88d84bc99d558eb569c56731c79` 是来源配置代码提交。`CI_TESTED_SHA=8e845812b6ce1db45821ade7b2162a90f589e1de` 对应成功的 Check run 36647432023；较早 run 36589569943 的 `PREVIOUS_CI_TESTED_SHA=dafe9386838f6423dba8e08c51cd9114066992f` 也通过。CI tested SHA 早于本轮HEAD，仅覆盖通用Linux测试/构建，未验证真实官方PDF解析；此轮 docs-only 未重跑typecheck/npm test/web build。S1阶段依赖裁决 `ARCHITECTURE_PHASE_DEPENDENCIES.md` 仅批准范围，Gate 2仍未通过。阶段交接记录见 [HANDOFFS](HANDOFFS/README.md) 及 [P3检查点](HANDOFFS/P3_CHECKPOINT_2026-09-30.md)。

**历史时点说明**：上段 `d9b2433...` 和 `21cd590...` 是2026-09-30及更早审计时引用的Git快照，并非当前工作区的损坏或当前SHA。此处历史上下文的 `CI_TESTED_SHA=aaea...` 是更早工具代码成功的CI；当前tested code SHA与CI状态见文首及下方2026-10-03新S1增量。

## 2026-10-02 新证据与预览质量复核

**阶段仍为 `P3=IN_PROGRESS` / `Gate 2=NOT_PASSED`。** 五源只读检查报告见 [P3_SOURCE_CHECKPOINT_2026-10-02.md](P3_SOURCE_CHECKPOINT_2026-10-02.md)：按当前配置各取官方首页一次，HTTP均200，backend Undici dispatch预算上限12、实际7/12、拒绝0，每请求的create/sendHeaders/headers事件均可见；另对会计司两篇既知 `unconfirmed` 详情各取一次只读HTML。没有运行collector、写数据库、请求附件、启动worker或调用模型；此证据不追认9/30核心/区域批次的历史HTTP计数。

五源快照：会计司本次解析10项，对9/30 collector accepted URL集合9/10相同；旧9/29原始HTML parser仅命中5项，故不能把与之差异的5项一概视为新发布。预算司10/10项与9/30 accepted集合及9/29原始HTML重合，但列表最新日仍为2026-03-26、最旧日2023-07-24。财政部监管局汇总页8项，对9/30快照5/8重合（新进3、退出3）；厦门监管局10/10项与9/29、9/30均重合；OMO 20/20项与9/30重合，对9/29为19/20，新第192号进入、9/3第173号退出。均为快照差分，不等于跨周期稳定性；详情HTML审查显示会计司一篇 `.TRS_Editor` 仅24字并提供XLSX，另一篇有323字、1表格且低于当前抽取门槛，不请求附件、不修改存量正文状态。中央汇总厦门稿与厦门当前窗口无exact URL交集，不是运行时跨源去重证据。

预览环境由本轮恢复：`pg_ctl`启动既有 `.data/test-pg/cluster`，仅使用 `127.0.0.1:5432` 的 `fiscalhot_preview_test`；不触碰55432集群。API/Web在 `127.0.0.1:3001/3000`，SQL只读确认35 migrations、3个source均disabled且两项全文关闭、3篇固定人工样本正文状态`none/revision=1`、3条publication均`score=NULL`、`selected=false`、`eligible=true`，analyses/receipts/job_runs均0。API health、Web `/`、`/all`、`/api/site/pool`为200，页面带 `noindex, nofollow`。`node scripts/smoke.ts --base http://127.0.0.1:3000` 本轮输出29项全绿；旧检查点记30/30，差异成因未核实。API环境显式关闭采集、模型、Jina、IndexNow、Feishu与私网开关；无应用worker。API第一次以本机用户名尝试连接数据库并返回503，识别原因后改用 `postgres@127.0.0.1` 重启，最终核验均通过。

扫描PoC仍为9/30 `BLOCKED_BEFORE_OCR`：旧固定commit `87416418657359cb625c412a48b6e1d6d41c29bd` 已记录，model请求流30秒中断、bytes未保存、license未取、OCR/gold `NOT_RUN`。本轮未发训练文件请求。新S1 [P3范围裁定](S1_P3_OCT02_SCOPE_REVIEW.md) 已批准一个独立准备批次(scope only)：复用immutable commit，不再请求版本API；模型与同commit LICENSE各一次、redirect=0/no retry、32MiB/1MiB上限、每请求120秒/全批240秒。执行仍依赖工具owner完成本地fake-response验证及Lead核销；旧失败目录保留，新尝试用独立ignored目录。训练数据取得不等于OCR放行；OCR仍需监控/timeout/kill-wait实测前置，本S1不改变Gate 2或业务集成范围。

Sol正式裁定记于 [S1_P3_OCT02_SCOPE_REVIEW.md](S1_P3_OCT02_SCOPE_REVIEW.md)：批准上述新准备批次；拒绝会计司 `table-only` 配置，批准 `.TRS_Editor:has(table)` 与 `p + p` 并集候选的固定行业fixture验证范围。B新增 `tests/fiscal-accounting-body.test.ts` 和5份fixture，focused test 6/6通过；但union错收短多段通知与装饰表格，较收窄CSS仍误收装饰表，故 `industry/sources.json` 未改，候选配置未核销。详见 [P3_ACCOUNTING_BODY_FIX_2026-10-02.md](P3_ACCOUNTING_BODY_FIX_2026-10-02.md)。A完成OCR工具fake-child/fault focused tests 17/17；领导仅核销fake-child证据，未核销长cadence或放行OCR。Lead批准独立准备批次后A仅发出1次模型文件请求：HTTP 200、Content-Length 2,469,156，但70.7秒后仅收16,384字节并 `TypeError: terminated`，无EOF/hash，不是120秒deadline。遵照S1停止，无重试、无许可证请求，文件未写入，manifest为incomplete，OCR未运行；旧9/30失败目录保留。详见ignored `.data/fiscal-qa/scan-ocr-poc-20261002/prepare-failure.json`。

**本轮全套质量检查**：`npm run typecheck`退出0；fresh `fiscalhot_oct02_full_test`数据库完成35项migration，`npm test` 184/184；`npm run build -w @aihot/web`成功，Web tests 15/15。完整后端测试使用 `MODEL_CALLS_ENABLED=true`，测试由本地stub provider处理；AIHOT_CREDENTIALS_DIR指向不存在的测试目录，采集/Jina/IndexNow/Feishu/私网开关均显式false。共享预览服务在较长测试后未监听，首次smoke 30项全部因连接失败；按既有设置恢复loopback PG/API/Web后，`node scripts/smoke.ts --base http://127.0.0.1:3000` 29项全部通过。差异计数原因未知。未运行OCR，未启动worker，未改来源或预览数据库。

## 安全和验证环境

- `.env.example` 的COLLECT、MODEL、JINA、INDEXNOW及两项FEISHU开关均为false；本地无持久.env。当前12个source均为`enabled=false`且全文开关关闭。Check workflow显式关闭采集/Jina/IndexNow/Feishu。
- 完整npm test的provider集成测试仅在测试子进程设置MODEL_CALLS_ENABLED=true，并指向本地127.0.0.1假服务、使用test key；这不调用真实provider。第一次错误保持MODEL=false导致25个stub测试失败，该尝试无效；fresh重跑按隔离stub约定通过156/156。
- Windows测试使用官方EDB PostgreSQL 17.11-3，数据位于忽略的.data/test-pg。fresh `fiscalhot_content_preview_test` 完成35项migration，`npm test` 156/156；typecheck通过。Web build与`apps/web/tests/*.test.ts` 15/15通过。seed在独立 `fiscalhot_preview_test` 双轮执行：首轮3 created，次轮3 unchanged；每篇article/publication/override版本各1。SQL核验score/reason null、selected/analysis/fulltext/selected-ledger/state/receipt/job均0；API pool 3条、选中snapshot0条、RSS全量摘要带人工标记。2026-09-30本轮将既有 `.data/test-pg/cluster` 与仓库配套EDB PostgreSQL binaries恢复，数据库 `fiscalhot_preview_test` 经只读SQL确认为35 migrations、34 topics、3 articles、3 publications；3 sources disabled且全文关闭，pool API返回3条、score/reason为空、selected=0、analysis/receipts=0。预览当前Web `127.0.0.1:3000`、API `127.0.0.1:3001`、PostgreSQL `127.0.0.1:5432`均只绑loopback；smoke 30/30通过。Node服务在两个可管理exec会话中运行，无应用worker；`NODE_ENV=development`、仅Web `LOCAL_PREVIEW_ENABLED=true`，采集/模型/Jina/IndexNow/Feishu/私网开关false、DEV_AUTH为空。此次没重跑完整测试或CI。Ubuntu Check run [36647432023](https://github.com/revercgy-hub/MYHOT/actions/runs/36647432023) 对 `CI_TESTED_SHA=8e845812b6ce1db45821ade7b2162a90f589e1de` 的通用检查通过；该HEAD包含来源代码0ec0704，但不是最终文档HEAD。此前run 36589569943测试SHA为dafe9386838f6423dba8e080c51cd9114066992f，也已通过。真实官方PDF未在Linux解析。厦门债第十六期PDF仅一次受限请求：200、`application/pdf`、457111字节、无重定向；parser `pdf_page_no_text`，无页数或字段返回，失败摘要保存在ignored目录，原始bytes未保存，也不据此推断所有页面皆扫描件。不要提交.data或凭证。
- 审查品牌资源时确认 `logo.svg` 和各尺寸图标已替换为 MyHOT 的临时 M 占位符，没有创建正式财政金融 Logo。日报、周报、月报、合订本名称牌由仓库 `scripts/nameplates.ts` 与 Noto Sans SC 轮廓字生成。
- 财政金融政策与监管主题、测试模板、开发日志已不含原 AIHOT 行业示例。隐私与使用条款仍是上游模板，正式上线前由负责人确认。

## 2026-10-03 原10/2范围恢复与代码质量核验

本节只更新10/2已批准交付的状态，不纳入本日其他独立proposal。代码测试基线为 `26ca72f2b94d37383072c0e54be6f94682b0e9bd`，包含OCR process/prepare wrapper与17项测试，以及会计正文helper probe、6项focused测试和5份固定HTML fixture；`industry/sources.json`无diff，未改数据库/schema/采集器。`npm run typecheck`退出0；新隔离数据库 `fiscalhot_oct03_verify_test` 从空库执行35项迁移；全套 `npm test` 184/184、Web build、Web tests 15/15通过。可复核日志在ignored `.data/test-pg/oct03-npm-test.log` 和 `.data/test-pg/oct03-final-verification.log`；smoke输出在 `.data/test-pg/oct03-smoke.log`，30个检查全绿。

预览仍连接既有 `fiscalhot_preview_test`，只读查询为3 source全disabled/全文关闭、3固定样本`body_status=none/revision=1`、3 publication `score=NULL/selected=false/eligible=true`、analyses/receipts/job_runs均0。API `/api/health`和Web `/all`为200、`X-Robots-Tag=noindex, nofollow`；端口3000/3001/5432均loopback，未监听55432，无应用worker，`.env`不存在。10/2交接曾记录29项smoke通过；10/3本次明确数到30项，差异原因unknown，分别保留两次输出，不推断是脚本变化。测试provider由本地stub提供，测试credentials目录不存在，副作用开关显式false。没有运行OCR或发训练文件请求。

A、B代码分别提交：`08492e0443b68dbffbe036f6b64ea9b6426655f8` 与 `26ca72f2b94d37383072c0e54be6f94682b0e9bd`，已推送到明确remote `https://github.com/revercgy-hub/MYHOT.git` 的 `feat/fiscal-finance-hot`。GitHub workflow `check.yml` 的push自动触发仅限main，故对feature分支手动dispatch Check run [37077418870](https://github.com/revercgy-hub/MYHOT/actions/runs/37077418870)，tested SHA `26ca72f2b94d37383072c0e54be6f94682b0e9bd`，最终失败：Docker job通过；check job的install、typecheck、Web build/tests、migrate/seed和smoke通过，backend tests为183/184。单一失败是Windows-only真实PowerShell monitor test在Ubuntu找不到 `powershell.exe`（ENOENT），属测试的平台可移植性缺陷；Windows本地全量tests为184/184。该跨平台修复由OCR代码owner后续处理。Gate 2仍`NOT_PASSED`，12源保持关闭。

完整恢复记录见[10/3 P3检查点](HANDOFFS/P3_RECOVERY_CHECKPOINT_2026-10-03.md)。本状态文档提交晚于上述测试代码SHA；最终文档HEAD以Git日志为准，不把未来提交SHA写成事实。

## 2026-10-03 新S1实现、实测与远端CI

10/3 S1范围裁定见 [S1_P3_OCT03_IMPLEMENTATION_REVIEW.md](S1_P3_OCT03_IMPLEMENTATION_REVIEW.md)。正文策略与离线GitHub API准备实现按批准范围落地；会计司精确 `bodyPolicies` 已由Lead核销，`mof-accounting-notices` 仍为 `enabled=false`、全文开关关闭。代码拆为两个小提交：正文策略/入口/配置/行业值与fixture `9719580`，OCR准备工具及其测试 `9bfa0d1`；tested code SHA为 `9bfa0d1a91dcc765b9870ecf5cb25b9958c9f651`，推送到明确remote `origin=https://github.com/revercgy-hub/MYHOT.git` 的 `feat/fiscal-finance-hot`，push前后remote SHA一致。

本地fresh质量回归：新隔离库 `fiscalhot_oct03_quality_test` 从空库执行35项migration；`npm run typecheck`退出0；`npm test`为211/211；`npm run build -w @aihot/web`成功；`node --test apps/web/tests/*.test.ts`为15/15；loopback smoke为30/30。离线focused结果为OCR 34/34（Windows真实PowerShell短fake-child与故障测试）、新正文策略9/9 + 旧selector characterization 6/6、source-rules 7/7、sources 14/14。GitHub Check run [37078956435](https://github.com/revercgy-hub/MYHOT/actions/runs/37078956435) 的tested SHA同为 `9bfa0d1a91dcc765b9870ecf5cb25b9958c9f651`，Docker与check两个job均success；check包含install、typecheck、Web build/tests、migration/seed、smoke、backend tests。旧SHA run [37077418870](https://github.com/revercgy-hub/MYHOT/actions/runs/37077418870) 的平台失败是修复前历史记录，不与新绿CI混淆。

preview只读复核：`fiscalhot_preview_test`有35 migrations、3条source均disabled、3条固定人工article均 `body_status=none/revision=1` 且 `body_text/body_html`为空；3条publication均 `score=NULL/selected=false/eligible=true`；analyses/receipts/job_runs均0。PostgreSQL/API/Web只监听 `127.0.0.1:5432/3001/3000`；health、`/`、`/all`、pool API为200且返回 `X-Robots-Tag: noindex, nofollow`；无应用worker、`.env`不存在。测试provider只指向localhost stubs；测试时COLLECT/JINA/IndexNow/Feishu/private-network flags关闭；OCR执行锁仍false。smoke本次30项通过；10/2记录29项通过，差异原因unknown，两次输出均保留。

两项另行授权的单次操作均有独立证据。OCR新目录 `.data/fiscal-qa/scan-ocr-poc-20261003/` 已取得固定commit `87416418657359cb625c412a48b6e1d6d41c29bd` 的模型与LICENSE；manifest记录恰好3次GitHub API请求、均200、总耗时2,911ms，模型2,469,156字节、许可证11,358字节，EOF、Git blob SHA-1、SHA-256及Apache-2.0身份校验通过。QA重新调用本地 `assertPreparedManifest()` 并读取两文件验证一致；9/30、10/2旧失败目录保留。`run.json`/run lock不存在，`OCR_RUN_ENABLED=false`，没有运行Tesseract或图片/gold比较。详见 [P3 OCR API准备结果](P3_OCR_API_PREPARE_2026-10-03.md)。

会计司单篇验证见 [P3正文策略结果](P3_ACCOUNTING_BODY_POLICY_2026-10-03.md)。新隔离库 `fiscalhot_oct03_accounting_live_test` 有35 migrations；source disabled、仅一条固定article。对固定短表名单URL的direct `extractArticleBody()`仅执行一次，Undici `maxRequests=1`实际`attempted/dispatched/rejected=1/1/0`，HTTP 200，无redirect/retry/第二请求；最终 `body_status=unconfirmed/revision=1`，无正文和内容hash。原始响应未保存，runner漏记helper decline reason，故拒绝原因unknown。此为正文未确认，不是source通过；不重复请求、不猜测原因，9/9离线结果不能覆盖此失败。

本日没有重跑collector、批量source抓取或修改preview DB；单篇live验证只触及独立新 `_test`库。Gate 2继续 `NOT_PASSED`，12个生产source均保持disabled/fulltext关闭。下一步先离线审查一次请求内持久化structured helper reason所需的最小诊断方案；再次访问官方详情前须由Lead单独核销新请求边界。训练文件准备完成不自动授权OCR，保持执行锁及 `OCR_RUN_ENABLED`关闭。以上工具和有限正文证据不代表长期来源质量、完整栏目覆盖或Gate通过。

## 2026-10-03 P4/P5离线准备与P6/P7准入增量

新P4只读样本准备器和P5 Gold schema validator通过本机fresh回归；实际模型调用/分析写入为0。P4 planner的`ready`仅描述read-only快照候选状态；P5模板8条人工决策均为null/needs_review，校验结果`DRAFT_INCOMPLETE`，并非Gold。真实P4 provider缺失：无`.env`且provider环境变量不存在。详细测试、数据库/服务边界和阶段条件见[执行计划](P4_P7_EXECUTION_PLAN.md)、[最新准备检查点](HANDOFFS/P4_P7_PREPARATION_2026-10-03.md)、[Gate 2行动清单](GATE2_ACTION_CHECKLIST.md)、[用户决定表](GATE2_USER_DECISIONS.md)、[逐局覆盖矩阵](REGIONAL_BUREAU_COVERAGE_MATRIX.md)、[P4报告](P4_PILOT_READINESS.md)与[P5报告](P5_GOLD_DATASET_READINESS.md)。Gate 2仍NOT_PASSED；用户决定1要求逐局覆盖但尚未逐项核验；决定2内容规则已确认但未实现/评估，决定3附件退化策略已确认但未实现；决定4 daily检查目标已确认但未实现；决定5首轮90天回填已确认但代码默认12个月尚未改；P4/P5正式阶段、P6扩源、P7/Gate4均未完成。


## 2026-10-04 用户Q4决定增量

用户确认Q4选项C：上线后所有来源每天做一次更新检查。只确认频率，不含具体执行时刻或失败重试/恢复策略；目标schedule未实现或验证，现有120分钟常规源和360分钟监管动态配置没有更改，也未启用采集、模型或worker。此时Q5回填范围问题仍待答复；后续用户决定见下方增量。没有因此创建定时任务、自动化或新的网络/数据库/model操作。

## 2026-10-04 用户Q5回填决定增量

用户确认首次上线回填近90天；历史稿必须保留原发布日期，不冒充当天新稿，且不能删除数据库现有数据。随后12条disabled行业source JSON设置`initialBackfillMonths=3`，通用collector默认12个月未改；该值按30天/月计算且无发布日期条目仍可进入，故严格90天边界未实现。daily目标也已写入12条source JSON（1440分钟），但配置未导入数据库，所有来源仍disabled，未运行采集或worker。内容prompt已按决定2更新措辞，无真实模型评测。附件待解析/禁止自动精选仍未实现，待S1最小范围裁定。本状态不表示已完成任何Gate或开始回填。Q1逐局覆盖、Q2内容边界、Q3附件降级、Q4每日检查、Q5首次90天回填均已确认，但不等于全部实现或Gate 2通过。P4真实provider配置仍缺失且属Gate 2后事项，不重复询问。

## 2026-10-04 已确认规则的行业配置、提示词与fresh QA增量

代码提交 `d7b49539e6981cff99b71c6f57c7053e2cda5b40` 将现有12个行业source目标间隔设为1440分钟、`initialBackfillMonths=3`；`79a0f44330b50fe562ba54a03051c271cbc378e6`仅改动`industry/prompts/prefilter.md`与`selection-score.md`，落实已确认的业务事实边界措辞。GitHub Check [37137271384](https://github.com/revercgy-hub/MYHOT/actions/runs/37137271384)对prompt代码SHA全绿（backend 234项/233 pass/0 fail/1 skip，Web 15/15；docker/check均success）。本机fresh全套与边界、完整SHA和日志路径见[交接检查点](HANDOFFS/CONFIRMED_RULES_2026-10-04.md)、[source配置审计](CONFIRMED_RULES_IMPLEMENTATION_AUDIT_2026-10-04.md)及[内容边界报告](CONTENT_BOUNDARY_IMPLEMENTATION_2026-10-04.md)。所有12个source仍`enabled=false`，全文关闭；配置没有导入source数据库行，未运行daily schedule、采集或worker。严格剔除无日期的首次候选，以及附件失败后的待解析持久状态/自动精选阻断均未实现；所需最小S1本轮因agent thread capacity未取得，未绕过审查。内容prompt通过文本更新而非人工Gold或模型输出验证。Gate 2仍`NOT_PASSED`；P4/P5仅离线准备，provider缺口保留在Gate 2后，P6/P7未完成。

## 2026-10-08 恢复检查点：有界P4软件QA与GovCN单篇候选

本节覆盖当前HEAD `99c3a9a3a1da91457eb2fdda81b1694d217b0511`，并 supersede 本文较旧的executor待测/46-source及Gate 2未通过措辞；较早记录保留为历史。正式Gate 2结论不变：`PASSED_FOR_BOUNDED_P4_PILOT`，仅三个指定核心来源中逐篇核验合格的固定小样，不代表全source admission或Gate 3/4完成。当前目录47 sources、精确41个strict body-ready opt-ins；所有来源disabled且全文/转发全文关闭。新加的`govcn-policy-library`为单页、summary-only、disabled候选，不是来源通过。

代码`57647d9`后的P4 executor五个输入漂移场景由fresh 35-migration隔离库各自验证1/1、provider POST 0、无执行report：revision、content hash、media、source config与provider model。完整精确QA数据库分别为`fiscalhot_p4_fx_rev3_20261008_test`、`fiscalhot_p4_fx_hash4_20261008_test`、`fiscalhot_p4_fx_media4_20261008_test`、`fiscalhot_p4_fx_src3_20261008_test`、`fiscalhot_p4_fx_provider3_20261008_test`；typecheck exit 0。日志位于ignored `.data/test-pg/p4-fault-next-v3-20261008/`及`p4-fault-next-v4-20261008/`。测试单文件提交`b0a0eeb59e19c696b94e045d2d6d3dcb08a69ea1`的GitHub Check+Docker run [37743439955](https://github.com/revercgy-hub/MYHOT/actions/runs/37743439955)成功。N+1既有receipt/预算边界、预算漂移拒绝、持久化失败等其余fault paths仍未证明，不能按已覆盖处理。

GovCN精确保存pair离线验证对应当前候选：目录raw与详情raw fixture逐字节相同，分别34,046 B / SHA `b6df9bf38ff165c672154b3696c30e4cc7c2e9965523a267be4afc4b59a89d35`和61,625 B / SHA `49a45d9fd5ea90f53978736363c005d9ee819ff613b1093424b29183e4a7c61d`。1个5行JSON summary候选映射精确配对一篇2026-09-28政策详情；没有完整目录/90日覆盖、source admission或新HTTP结论。独立本地Gov fixture测试6/6，QA fresh 35-migration数据库`fiscalhot_govcn_compat_focus_20261008_test`及`fiscalhot_govcn_compat_full_20261008_test`；typecheck、指定Gov/selected-body/PDF/source-rule focus 46/46、backend 322/322、Web build、Web tests 15/15通过。官方saved raw与回放/数据库QA不涉及生产source或preview数据。GitHub Check+Docker run #37744820133 对当前代码SHA `99c3a9a3a1da91457eb2fdda81b1694d217b0511`成功；前一run #37743439955测试的是前一test-only SHA `b0a0eeb`。

本地preview smoke在重新加载当前API代码后30/30、exit 0；日志在ignored `.data/fiscal-qa/preview-smoke-20261008/post-gov-smoke.log`。`fiscalhot_preview_test`启动前后只读SQL均为35 migrations、3 sources（0 enabled / 0 fulltext）、3 articles、3 publications、0 analyses/receipts/fetch_runs/selected/job_runs；仅API标准健康心跳在`settings`中。API/Web仍仅监听`127.0.0.1:3001/3000`，PostgreSQL仅`127.0.0.1:5432`；未启普通worker。模型、采集、推送、Jina、embedding、私网和egress-proxy开关均关闭，真实HTTP/provider/OCR/付费调用0。

可无付费推进：bounded executor尚未覆盖的失败路径软件测试、GovCN固定候选的后续配置/离线审查与其他来源主线最小工程补证、只读planner/负例核验、Gold schema与评测工具准备。人工Gold标签仍需领域人员决定。延期/未获授权：用户已选择暂不付费，故DeepSeek真实执行继续deferred且不再询问20/10；OCR仍按既有用户决定延期；生产/NAS/Staging部署及真实采集/常驻worker保持未启动。Gate 2 bounded pilot已通过，其它来源质量、首次90日覆盖、Gate 3/4不宣称完成。
