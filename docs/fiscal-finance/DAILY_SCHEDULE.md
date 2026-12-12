# 财政金融热点站 · 日常调度总账

最后更新于 2026-12-12。NAS 负责定时采集、备份、日报补刊和热点刷新，WorkBuddy 负责判定、日报编辑、画像标注、晨检和日结。

重装采集时，将 scripts/fiscal/fiscal-profile 下的 pipeline.mjs、collect.mjs 和 scripts/fiscal/nas-fiscal-mirror.mjs 一并放入采集工作区 tools，配套使用 deploy/nas/daily-collect 内的启动和安装脚本。补正文工作区另部署 deploy/nas/refill-entrypoint.sh 和 scripts/fiscal/nas-pdf-attachment-body.mjs，后者放在 tools/pdf-attachment-body.mjs。核对两个计划入口的 SHA-256 和实际 crontab，保留其他任务。详见[修复交接](HANDOFFS/P0_REVISION_RECOVERY_2026-12-12.md)。

站点：`http://192.168.3.100:3221`（NAS staging）
公网：`https://jgj.789510.xyz:8888`

---

## 一、一天的时间线

任务分两处部署：**NAS crontab**（系统级，不依赖本机）和 **WorkBuddy automation**（需要 WorkBuddy 在线，由 agent 执行）。

| 时间 | 任务 | 部署处 | 做什么 | 失败信号 |
|---|---|---|---|---|
| 01:00 | PG17 备份 | NAS cron | dump 数据库并校验 | 日志无 `VERIFIED` |
| 02:00 | 理解 | NAS cron | story 摘要生成（需模型，长期 NOOP） | `NOOP` |
| 03:30 | 摘要草稿 | NAS cron | 旧草稿任务，**长期失败** | `SUMMARY_DRAFT_FAILED=ROSTER_PREPARE_FAILED` |
| 06:00 | 采集（早） | NAS cron | 51 个固定源增量（约 81 秒） | `LATEST_COLLECTOR_FAILED=` |
| **06:30** | **采集链**（机械四步） | NAS cron | 影子源 35 feed → 画像 35 局 61 栏目 → 画像入库 → 镜像主站（约 130 秒） | `DAILY_COLLECT_FAILED=` / `DAILY_COLLECT_PARTIAL=` |
| **07:00** | **晨检 + 昨日日结**（只读） | WorkBuddy | 读采集链 `last-run.json` → 晨检 → 昨日日结 | 汇报里标注的失败步骤 |
| 08:30 | **补抓正文 + PDF 附件** | NAS cron | 清 `body_status='pending'`，解析"只有附件"的文章 | `REFILL_FAILED=` |
| **09:00** | **产出域总任务**（合并） | WorkBuddy | 主站判定（80 篇，live 优先）→ 时间线校正 → **日报出刊（导语由 WorkBuddy 模型撰写）** → 热点聚合 → 画像标注（100 篇）→ 画像重算 | 汇报里标注的失败步骤 |
| 10:15 | 日报补刊 | NAS cron | 当期缺刊时，按前一日 09:45 至当日 09:45 截稿窗口中的已公开精选编排 | `tools/daily-fallback.log` 中的 `DAILY_FALLBACK_FAILED` |
| 10:30、18:30 | 热点刷新 | NAS cron | 读取已公开文章并重算 30 天热点榜 | `tools/hot-refresh.log` 中的 `HOT_REFRESH_FAILED` |
| 12:00 | 采集（午） | NAS cron | 同 06:00 | 同上 |
| 18:00 | 采集（晚） | NAS cron | 同 06:00 | 同上 |

### 发布后检查

将 `deploy/nas/site-operations.sh` 安装到 NAS 站点部署目录的 `tools/site-operations.sh`。每次替换 API 镜像后，从部署目录运行以下命令，确认末行有 `RELEASE_PREFLIGHT=OK`。

```sh
sh tools/site-operations.sh --reconcile
```

命令确认采集脚本与原哈希一致后校正权限，同步主采集、数据库备份与旧摘要任务的镜像绑定，并检查主采集及 06:30 采集链的运行计划。值班时可用 `--check` 复核，计划日志在部署目录的 `tools/`。旧摘要任务的预检只确认镜像及脚本绑定，实际草稿执行状态单独从该任务日志核对。

热点定时任务已安装，改用 `--install-hot-schedule` 可重装同一条计划。需要立即更新榜单时执行 `sh tools/site-operations.sh --refresh-hot`。热点刷新使用已公开文章，精选判定和编排仍走编辑流程。

日报补刊用 `sh tools/site-operations.sh --install-daily-fallback` 安装。日志的 `already_published` 表示已有当期日报，`no_new_selections` 表示截稿窗口内没有候选。补刊仅编排已公开的精选，原文较早但在当前窗口放行的精选可进入候选。已有日报由原编辑流程进行后续修订。

> 2026-12-02 拆解说明：12-01 合并出来的「采集域」7 步在 90 分钟里只走完第 1 步，耗时全在 agent 往返而不是脚本（画像采集单独跑 101–232 秒）。现在把**机械四步搬到 NAS cron 06:30**（`fiscalhot-daily-collect-20261202`），agent 侧只留**只读**的晨检与日结。补抓正文本来就由 08:30 的独立 cron 负责，不再重复。
>
> 2026-12-01 合并说明：原 6 个 WorkBuddy 任务（07:00 影子源、08:20 画像采集与分类、08:40 晨检、09:15 判定、09:45 日报热点、18:40 日结）收敛为 2 个串行总任务。日结仍在**次日 07:00** 读昨日结果——那时前一天 12:00/18:00 采集都已结束，核对才有意义。

### 依赖关系

```
06:00 采集（81 秒） ─┐
                    ├→ 06:30 采集链（约 130 秒，NAS cron，一次 docker run 一步）
                    │   ①影子源 35 feed → ②画像 61 栏目 → ③入库 → ④镜像主站
                    │                                                    │
                    │   state/last-run.json ←──── 结果落盘 ───────────────┘
                    ↓
07:00 晨检+日结（agent，只读，读 last-run.json）
                    ↓
08:30 补抓正文 ─→ 09:00 产出域 ─→ 站点 /topics /hot /daily
                    ①判定(80) → ②投影+校正 → ③日报 → ④热点
                    → ⑤画像标注(100) → ⑥画像重算
12:00 采集 ─→ 18:00 采集 ─→（次日 06:30 采集链把当天画像内容补进主站）
```

**关键前提**：产出域的判定只处理 `body_status='ok'` 的文章，所以 06:30 采集链 + 08:30 补抓必须在 09:00 之前结束——实测 06:30 起 130 秒完成，余量充足。渲染到站点的顺序是：采集链入库 → 产出域判定 → `publishArticle()` 投影。

**镜像的一天滞后是有意的**：`fiscal_articles.is_business_valid` 要等 09:00 的画像标注才置真，所以 06:30 的镜像步骤只搬**昨天已标注**的内容。这与 12-01 的调度顺序一致，不改变时效。

---

## 二、任务详表

### NAS crontab（6 条）

| 目录 | 时间 | 入口 |
|---|---|---|
| `/vol2/1000/docker/fiscalhot-pg17-backup-nightly` | 01:00 | `tools/*entrypoint*` |
| `/vol2/1000/docker/fiscalhot-understand-nightly` | 02:00 | 同上 |
| `/vol2/1000/docker/fiscalhot-summary-draft-nightly-20261028` | 03:30 | 同上 |
| `/vol2/1000/docker/fiscalhot-latest-collector-20261028` | 06/12/18 | 同上 |
| **`/vol2/1000/docker/fiscalhot-daily-collect-20261202`** | **06:30** | `tools/daily-collect-entrypoint.sh` |
| `/vol2/1000/docker/fiscalhot-body-refill-nightly` | 08:30 | 同上 |

采集和夜间备份等任务在 crontab 中校验入口脚本的 SHA-256。改动后须同步入口绑定。热点任务从正在运行的容器调用聚合脚本。

日志统一在各自目录的 `logs/cron.log`。

#### 采集链专属说明（2026-12-02 新增）

`fiscalhot-daily-collect-20261202` 每次运行时读取站点当前使用的镜像：

- 它不写死镜像 ID、catalog sha、node 版本，而是每次运行时从 **运行中的 `fiscalhot-staging-api-1`** 现取 `docker inspect` 的 Image、网络名、`DATABASE_URL`。站点跑哪个镜像，采集链就跑哪个，天然一致——这正是 8 处 pin 链反复出事故要解决的问题。
- 每步一次 `docker run --rm --user 0`，容器内 `-v data:/app/.data`，镜像自带 `/usr/bin/psql`，所以 `pipeline.mjs import` 走 `MYHOT_PSQL_URL` 直连，不再套 SSH（`scripts/fiscal/fiscal-profile/pipeline.mjs` 新增的第二通道）。
- 同一条直连通道同样已覆盖 `classify.mjs` / `compose.mjs` / `case-tier.mjs` / `wb-case-import.mjs` / `wb-summary-import.mjs`——这 5 个脚本原先各自复制了一份「SSH→NAS→docker exec」，在容器内必然 `spawnSync ENOENT`。**新增画像脚本时请沿用这个模式**：`PSQL_ARGS ? "psql" : SSH`，别再造第 7 份。
- 改 launcher 后**只需**跑一次 `sh tools/install-daily-collect.sh`：它会重算 entrypoint 与 crontab 哈希、重装 crontab、并跑 `--plan-only` 自检。不用手工对齐三级 sha。
- 改时间点同理：`sh tools/install-daily-collect.sh --at=6:20`。

运维命令（都在 NAS 上）：

```sh
W=/vol2/1000/docker/fiscalhot-daily-collect-20261202
sh $W/tools/daily-collect-entrypoint.sh --plan-only          # 预检：镜像/网络/DB/psql 是否就位
sh $W/tools/daily-collect-entrypoint.sh                      # 立刻完整跑一遍
sh $W/tools/daily-collect-entrypoint.sh --step=profile-import # 只跑某一步（排障）
cat $W/state/last-run.json                                   # 最近一次结果（晨检读这个）
ls $W/results/<runId>/                                       # 每步一份 <step>.log
```

### WorkBuddy automation（2 个）

| ID | 名称 | 时间 | 串行步骤 |
|---|---|---|---|
| `4d7ab766` | MYHOT·采集域 | 07:00 | **（2026-12-02 起只剩只读两步）** 读 `last-run.json` → 晨检 → 昨日日结 |
| `56c2e29f` | MYHOT·产出域 | 09:00 | 主站判定(80) → 投影+时间线校正 → **日报出刊（按 `DAILY_REPORT_WORKBUDDY.md`，导语由 agent 写）** → 热点聚合 → 画像标注(100) → 画像重算 |

`4d7ab766` 的 prompt 必须改写成只读版（可直接整段替换的文本见 `AUTOMATION_CONFIG_HANDOFF_2026-12-12.md` 第五节）。**截至 2026-12-12 仍未改**：automation 工具在 12-02、12-06、12-12 三次会话中都未挂载，只能人工在面板替换。当前每天 07:00 会把 06:30 链的四步和 08:30 补抓重跑一遍（实测 9 分 39 秒，`INSERT 0 0`/`toInsert 0`，幂等无脏数据，属纯重复劳动）。

合并前的 6 个任务（`34632ab9` 影子源、`26b8e18b` 画像、`6c13af28` 晨检、`e9c4ca11` 判定、`28164788` 日报、`6907a501` 日结）**实际并未删除，2026-12-12 复核时仍全部为 ACTIVE**，与本节此前的表述不符。真实状态、待停用清单和可直接粘贴的两个任务文本，统一见 [`AUTOMATION_CONFIG_HANDOFF_2026-12-12.md`](AUTOMATION_CONFIG_HANDOFF_2026-12-12.md)。**采集相关的机械动作只在 NAS cron 里跑一份**，不要在两处各跑一遍。

另有两条**不属于本项目**，别误删：抖音博主知识库（10:30）、AI 资讯总结（PAUSED）。

### 画像 ↔ 主站的数据打通（步骤④ 镜像）

合并前是两套独立采集：主站 `articles` 里来自监管局源的有 865 篇，画像 `fiscal_articles` 有 2544 篇，两边 URL 相同 656 篇，**主站缺约 1900 篇监管局内容**。现在采集域步骤④ 用 `scripts/fiscal/nas-fiscal-mirror.mjs` 把画像里「主站没有的业务文章」补进主站：

- 只镜像 `is_business_valid IS TRUE`；非业务（党务/活动）不进主站池
- `identity_key` 复用主站 `identityKeyForUrl()`，`ON CONFLICT DO NOTHING` 幂等
- `discovered_at`=导入时刻、`timeline_at`=原文发布日期、`backfill=1`、`backfill_reason='fiscal-mirror'`
- 映射规则 `bureau_code → mof-<code>-supervision-dynamics`；`mof-central-supplement → mof-regional-supervision-dynamics`；映射不到就跳过并报 unmapped，不臆造 source_id
- 回滚：`delete from articles where raw->>'mirror' = 'fiscal-profile'`

因为镜像文章 `backfill=true`，产出域判定队列按 `backfill asc, discovered_at desc` 排序，**live 文章永远优先**，历史积压只在额度剩余时消化（2026-12-01 首轮 934 篇，按每天 65 篇约 14 天清空）。

---

## 三、一键体检

```sh
SSH="/c/Windows/System32/OpenSSH/ssh.exe -F C:/Users/cnyyc/.ssh/config.txt -o BatchMode=yes fnnas"

# 各 cron 任务末两行
$SSH 'for d in pg17-backup-nightly understand-nightly summary-draft-nightly-20261028 latest-collector-20261028 body-refill-nightly; do echo "== $d"; tail -2 /vol2/1000/docker/fiscalhot-$d/logs/cron.log 2>/dev/null; done'

# 采集链：最近一次结果 + 末尾日志
$SSH 'cat /vol2/1000/docker/fiscalhot-daily-collect-20261202/state/last-run.json; tail -4 /vol2/1000/docker/fiscalhot-daily-collect-20261202/logs/cron.log'

# 数据面
$SSH 'docker exec -i fiscalhot-staging-db-1 sh -lc '"'"'psql -U "$POSTGRES_USER" -d fiscalhot_staging -c "select count(*) filter (where eligible) eligible, count(*) filter (where selected) selected, max(sort_at) newest from publications; select count(*) filter (where processing_state='"'"'new'"'"') backlog, count(*) filter (where body_status='"'"'pending'"'"') pending from articles;"'"'"''

# 三个栏目的数据是否存在
curl -s --max-time 12 "http://192.168.3.100:3221/api/site/hot"    | head -c 200
curl -s --max-time 12 "http://192.168.3.100:3221/api/site/topics" | head -c 200
```

判断标准：
- `newest`（最大 sort_at）超过 48 小时未推进 = 站点内容停滞
- `backlog` 持续上涨 = 09:15 判定跟不上入库
- `pending` > 0 且不下降 = 08:30 补抓失效
- `last-run.json` 的 `status` 不是 `COMPLETE`，或 `finishedAt` 不是今天 06:3x = 采集链没跑通

---

## 四、已知故障与处理

### 采集 pin 链重建镜像后必断（2026-12-01 第四次事故，已修）

**现象**：12-01 18:03 部署 r2 系列镜像后，NAS 的 06/12/18 采集全部静默失败，站点内容停在 11-30 20:41。日志依次出现三种错误：`CATALOG_HASH_MISMATCH`（6 次）→ `IMAGE_MANIFEST_UNBOUND_OR_MISMATCHED`（6 次）→ `API_IMAGE_PIN_MISMATCH`（1 次）。

**根因**：R2 整改把 `industry/sources.json` 加了 61 栏目配置（catalog 由 `27af3250` 变为 `d49cf603`），又连续重建了 4 个镜像（node 从 v24.22.1 变 v24.23.0），但 pin 链只改了其中一部分。**一处不同步就整条链拒绝执行，而且 cron 是静默失败**。

**6 处必须同步的 pin（两个易漏点加粗）**：

| # | 位置 | 内容 |
|---|---|---|
| 1 | `tools/api-image-id` | `docker inspect` 的 Image ID |
| 2 | `tools/app-catalog.sha256` | 容器内 `/app/industry/sources.json` 的 sha |
| 3 | `tools/catalog.sha256` | 宿主 `source/industry/sources.json` 的 sha |
| 4 | launcher `APP_CATALOG_SHA256` | 同 #2 |
| 5 | launcher `CATALOG_SHA256` | 同 #3 |
| 6 | **launcher 内嵌 python 的 `approvedCatalogSha256` 硬编码** | 同 #3，藏在 heredoc 里，纯 grep 常量找不到 |
| 7 | **launcher `API_NODE_VERSION` 那行的 node 版本** | `docker exec api node --version` |
| 8 | **operator `nas-candidate-batch.ts` 的 `DAILY_LATEST_PRESET.catalogSha256` / `appCatalogSha256`** | 同 #2/#3，是第二层守卫 |

改完这 8 处后，还要自下而上重算三级 sha：launcher → manifest → entrypoint → crontab。

**处理方法（幂等，可反复执行）**：

```sh
$SSH 'sh /vol2/1000/docker/fiscalhot-latest-collector-20261028/tools/align-pin.sh'
# 2026-12-02 起它会一并处理 catalog.sha256、launcher 的 CATALOG_SHA256 与 operator 两个常量
# 然后必须验证：
$SSH 'cd /vol2/1000/docker/fiscalhot-latest-collector-20261028 && export LATEST_COLLECTOR_MANIFEST_SHA256=$(sha256sum tools/candidate-manifest.json | cut -c1-64) && sh tools/nas-latest-collector-launcher.sh --plan-only >/dev/null 2>&1 && echo PASS || echo FAIL'
```

备用备份在 `backups/pin-fix-20261202-0045/`（含 tools/ 全量 + crontab）。

**教训**：部署镜像不是 `docker compose up` 就完事。**凡是 `industry/sources.json` 或镜像内容变了，必须跑一次 align-pin.sh 并验证 plan-only**，否则采集会在下一次 06:00 静默停摆，而且没有任何告警。

### 夜间任务持有各自独立的镜像 pin（2026-12-02 发现并修复）

`fiscalhot-pg17-backup-nightly`（01:00 备份）和 `fiscalhot-summary-draft-nightly-20261028`（03:30 摘要）**各有自己的 `tools/api-image-id` 和硬编码 node 版本**，align-pin.sh 管不到它们。12-02 换了镜像后，这两条分别在 01:00、03:30 以 `API_IMAGE_PIN_MISMATCH` 失败。

这两个任务的链条是：`api-image-id` → launcher 内 node 版本 → launcher sha → manifest（`apiImageId` / `launcherSha256` / summary 还有 `appCatalogSha256`）→ entrypoint（manifest sha + launcher sha）→ crontab（entrypoint sha）。**必须自下而上顺序重算，改一处漏一处都会被下一层挡住。**

幂等脚本：`python3 /tmp/align-nightly-pin.py`（源文件见 `docs/fiscal-finance/DAILY_RUN_INCIDENT_2026-12-02.md`）。校验用 `sh /tmp/verify-nightly-pin.sh`，5 项应全 OK。

### 采集域 automation 90 分钟跑不完（2026-12-02 已拆解）

7 个串行步骤，12-02 实测 07:00 启动到 08:30 被取消时**只完成第 1 步影子源**。反证：画像采集脚本单独跑只要 3 分 52 秒（36 站全成功）。耗时在 agent 逐步思考和工具往返，不在脚本。

**已处置**：机械四步迁到 NAS cron 06:30（`fiscalhot-daily-collect-20261202`），实测 130 秒跑完全链。agent 侧只留只读晨检与日结。

**残留风险**：`4d7ab766` 的 prompt 还没改。脚本已迁走，但只要它仍按老 prompt 跑采集四步，agent 就会再重复劳动一遍并超时。改法见 `DAILY_COLLECT_NAS_MIGRATION_2026-12-02.md` §五。

### 采集链的失败信号只进日志，没有推送（2026-12-02 起已知）

cron 失败的唯一痕迹是 `logs/cron.log` 里的 `DAILY_COLLECT_FAILED=<CODE>` / `DAILY_COLLECT_PARTIAL=failed:<steps>` 和 `state/last-run.json` 的 `status`。**没有邮件/IM 告警**，与其它 NAS 任务一致。07:00 的晨检读 `last-run.json` 是发现它的唯一自动通路——这也是晨检不能一并搬到 cron 的原因。

### 03:30 摘要草稿持续失败（未修）

12 次以上连续 `SUMMARY_DRAFT_FAILED=ROSTER_PREPARE_FAILED`。这个任务是早期草稿流程，正文归档能力已被 08:30 补抓 + 09:15 判定覆盖。**建议停掉**，需要用户确认。

### 容器没有任何模型凭证

`LLM_API_KEY`、`DEEPSEEK_API_KEY`、`DASHSCOPE_API_KEY`、`ZHIPU_API_KEY`、`XIAOMI_MIMO_API_KEY` **五个全为空**，`MODEL_CALLS_ENABLED=false`。因此：

- **判定与日报导语一律由 WorkBuddy agent 承担**，固定口径见 `DAILY_REPORT_WORKBUDDY.md`（取数 → 五轴打分 → `judge-apply-agent.mjs` 写 `analyses` 并 `publishArticle` 投影 → `nas-daily-agent-compose.mjs --dump/--write` 出刊）。这是 2026-12-03 起确定的长期做法，不要再指望站内 `reports.daily` / `reports.catch-up` 自动出刊。
- `apps/worker` 挂在 `profiles: [manual-worker]` 下，**从未启动过**。它原本负责 08:00 出刊、每小时补缺、每 5 分钟清扫积压、热点与告警——这些自动化在站内并不存在。
- 热点用 `nas-hot-aggregate.mjs`（书名号指纹聚合），不调 `computeHotRanking()`
- story 归组有约 4% 的文章卡在"需要模型判断是否同一事件"

要接模型，给一个 OpenAI 兼容的 key 即可，三处一起活。**在接上之前，日报断更就等于 agent 断跑**，检查时先看 `automation.log` 有没有当天的 `run start`。

### 热点只有 4 个多源事件

`computeHotRanking()` 要求同一事件 ≥2 个源，而本站源不互相转载，故事层永远单源。聚合脚本改用**政策文件名（书名号）**做事件指纹，把同一份文件的原文、地方转发、解读聚成一条。当前 30 天内 176 篇 → 166 簇，其中 4 个多源簇。这是源结构的真实上限。

### 财政文告抓不到正文

文告是按年分目录、每期一个 PDF 合订本，且与"政策发布"栏目重复度高。**决定不做**。

### 海关总署只有标题

详情页正文靠 JS 加载，抓不到。

---

## 五、改动纪律

1. **改 NAS cron 脚本后**：重算 sha256 → 更新 crontab 断言 → 手动跑一次验证
2. **改 `industry/topics.json` 后**：必须同步改数据库 `topics` 表，否则 `seedTopics()` 会把修正覆盖回去
3. **新增采集源后**：必须在 `sources` 表补 `owner_entity_id`，否则 `/topics` 的机构专题统计不到
4. **改 pin 链任一环**：crontab → entrypoint → launcher → catalog 四级都要对齐，这是出过四次事故的地方
5. **判定投影后**：跑一次 timeline 校正（镜像里仍是旧逻辑，`timeline_at` 会被写成发现时刻）
6. **部署任何新镜像后**：立刻跑 `tools/align-pin.sh` + `--plan-only` 验证。漏这一步，采集会在下一个整点静默停摆，站点表现为「页面正常但内容不更新」，从现象看不出故障（2026-12-01 事故）
7. **改 `industry/sources.json` 后**：catalog 必须同时进三处——宿主 `source/industry/sources.json`、数据库 `sources.config`、重新构建镜像（容器内 `/app/industry/sources.json`）。三处的 `bodyPolicies`/`detail` 必须逐字节等价，因为 operator 的 `assertDatabaseSourcesMatchCatalog` 用 `stableJson` 严格比对；随后跑 `align-pin.sh`（已覆盖 catalog sha、launcher 两个常量、operator 两个常量、node 版本）
8. **改采集链脚本后**（`fiscalhot-daily-collect-20261202/tools/daily-collect-launcher.sh`）：重跑 `sh tools/install-daily-collect.sh`，它会自己重算 entrypoint 与 crontab 哈希并做 `--plan-only` 自检。**不要手工改 crontab 里那串 sha**，改一处漏一处就是 12-01 事故的重演
9. **改 `scripts/fiscal/fiscal-profile/pipeline.mjs` 后**：同步到 NAS 的 `daily-collect/tools/pipeline.mjs`（容器里挂载的就是它），再跑一次 install。忘了这一步，采集链会以 `PIPELINE_HASH_MISMATCH` 拒绝执行
10. **画像语料只认 NAS**：`fiscalhot-daily-collect-20261202/data/fiscal-qa/fiscal-profile/` 是 `import` 的唯一输入。本机 `.data` 那份是历史快照，只用来跑 `pipeline.mjs dump/apply/status`（这三个子命令只读库、不读语料），**不要在本机跑 `import`**，否则会把 12-02 之前的旧语料再灌一遍（幂等，但白跑）
11. **`tools/pipeline.mjs` 与 `tools/pipeline.sha256` 必须是 `600`**：launcher 第 56 行有 `PRIVATE_PIPELINE_MODE` 断言。用 `chmod 644 tools/*.mjs` 批量改权限会顺手把这两个改成 644，链在下一个 06:30 直接 `DAILY_COLLECT_FAILED=PRIVATE_PIPELINE_MODE` 退出——只留一行失败标记，Steps 一行都不打，很容易被当成"没触发"。**只给真正需要读的脚本改权限，或改完单独 `chmod 600` 回来**（2026-12-04 踩过）
