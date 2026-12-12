# 2026-12-02 采集域拆解：机械采集迁到 NAS cron

**结论**：原「采集域」7 步任务里，4 个不需要思考的机械步骤（影子源 → 画像 61 栏目采集 → 画像入库 → 镜像主站）已搬成一条 NAS crontab（06:30），**实测全链 130 秒**；agent 侧只留只读的晨检与日结。补抓正文仍由既有的 08:30 cron 负责，不重复。

起因是 12-02 的实测反证：同样这四个脚本，agent 跑 90 分钟只走完第 1 步；把画像采集单独拿出来在容器里跑，101–232 秒全站成功。**瓶颈是 agent 的「执行 → 读回 → 判断 → 下一步」，不是脚本本身。**

---

## 一、改了什么

| 项 | 改动 |
|---|---|
| 新增 NAS 任务 | `/vol2/1000/docker/fiscalhot-daily-collect-20261202`，crontab `30 6 * * *` |
| 新增脚本 | `scripts/fiscal/fiscal-profile/pipeline.mjs` 增第二通道（见 §二） |
| 新增代码副本 | 仓库 `deploy/nas/daily-collect/`（launcher + installer，NAS 上的实际运行文件） |
| 语料迁移 | 画像语料的权威副本从本机 `.data` 迁到 NAS `daily-collect/data/`（播种 27MB：corpus / article_sources / coverage / errors / columns / classify / judgements） |
| 文档 | `DAILY_SCHEDULE.md` 时间线、任务表、体检命令、改动纪律同步 |

链内四步，每步一次 `docker run --rm`，单步失败不中断后续：

| 步骤 | 命令 | 12-02 实测 |
|---|---|---|
| `shadow-feeds` | `nas-gov-feed-auto-import.mjs --limit=20` | 8 s（35 个 feed 列表页，无新增时不拉详情） |
| `profile-collect` | `fiscal-profile/collect.mjs --all --lookback=7 --concurrency=3` | 120 s（36 站，55/61 栏目翻到窗口起点） |
| `profile-import` | `fiscal-profile/pipeline.mjs import --push` | 2 s（7.0 MB SQL，2710 篇，幂等） |
| `fiscal-mirror` | `nas-fiscal-mirror.mjs --push` | 0 s（当日标注尚未发生，通常搬 0 篇，见 §四） |

---

## 二、为什么这条不再需要维护镜像 pin

12-01 的事故是 8 处 pin 有一处没对齐，整条链静默拒绝执行。这条任务从设计上绕开了这个失效模式：

- **镜像、网络、`DATABASE_URL` 全部在运行时从 `fiscalhot-staging-api-1` 现取**。站点跑哪个镜像，采集链就跑哪个——不需要人再对齐任何哈希。
- 只保留两级 sha 断言：crontab → entrypoint，entrypoint → launcher。改 launcher 时跑一次 install 就自动重算，不存在「漏改一处」的中间环节。
- 运行前仍做真检查：api/db 容器在跑、`pg_isready` 通过、镜像里有 `psql`、node 版本 ≥ 24（靠类型剥离直接跑 `.ts` 依赖）。

`pipeline.mjs` 原来只有一条 SQL 通道：SSH 到 NAS 再 `docker exec` 进 db 容器跑 `psql`。在容器内这个通道不成立（没有 sshd、没有 docker socket），所以新增 `MYHOT_PSQL_URL` 直连通道——镜像里本来就有 `/usr/bin/psql`：

```js
// pipeline.mjs
const PSQL_ARGS = process.env.MYHOT_PSQL_URL
  ? [process.env.MYHOT_PSQL_URL, "-At", "-v", "ON_ERROR_STOP=1", "-f", "-"]
  : null;   // 为空时仍走原来的 SSH → docker exec
```

两条通道都用 `-At -v ON_ERROR_STOP=1 -f -`，输出格式一致，`dump/apply/status` 的解析逻辑一行未动。本机默认行为不变（已用 `pipeline.mjs status` 回归：2597 篇、35 局）。

容器里挂载的是 `daily-collect/tools/pipeline.mjs` 这一份补丁副本（`-v …:ro` 到 `/app/scripts/fiscal/fiscal-profile/pipeline.mjs`），所以**不必为这个改动重建镜像**。加 `grep MYHOT_PSQL_URL` 作为补丁存活检查，副本被覆盖会以 `PIPELINE_PATCH_STALE` 直接失败。

---

## 三、运维

```sh
W=/vol2/1000/docker/fiscalhot-daily-collect-20261202

sh $W/tools/daily-collect-entrypoint.sh --plan-only            # 预检（镜像/网络/DB/psql/计划命令）
sh $W/tools/daily-collect-entrypoint.sh                        # 立刻完整跑
sh $W/tools/daily-collect-entrypoint.sh --step=profile-collect # 只跑某一步
sh $W/tools/install-daily-collect.sh                           # 改脚本后重装 + 重算哈希 + 重装 crontab
sh $W/tools/install-daily-collect.sh --at=6:20                 # 换时间点

cat $W/state/last-run.json        # COMPLETE / PARTIAL + 每步 rc、秒数、日志名
ls  $W/results/<runId>/           # steps.tsv + 每步 <step>.log
tail -20 $W/logs/cron.log
```

失败信号（都在 `logs/cron.log`）：

| 标记 | 含义 | 处置 |
|---|---|---|
| `LAUNCHER_HASH_MISMATCH` | 有人手改了 launcher 没重装 | 跑 install |
| `PIPELINE_HASH_MISMATCH` / `PIPELINE_PATCH_STALE` | pipeline 副本被换掉 | 从仓库重新同步再 install |
| `LATEST_COLLECTOR_FAILED=…` | 06:00 的 51 源采集本身失败 | 先修采集 pin 链 |
| `DB_NOT_READY` / `API_CONTAINER_NOT_RUNNING` | 栈没起来 | `docker compose ps` |
| `DAILY_COLLECT_PARTIAL=failed:<steps>` | 某步 rc≠0 或超时 | 看对应 `<step>.log` 最后 12 行 |
| `LOCK_HELD` | 上一轮还没结束 | 正常自保护，等它跑完 |

**回滚**：`crontab` 里删掉 `# BEGIN CODEX FISCAL DAILY COLLECT v1 … # END` 整块即可，不影响既有 5 条任务；`data/` 目录保留，随时可以再装回来。

---

## 四、两个刻意保留的行为

**1. 镜像每天搬的是「昨天标注完」的内容**

`fiscal_articles.is_business_valid` 要等 09:00 产出域的画像标注才置真。06:30 跑镜像，只能搬前一天已标注的。这与 12-01 的调度顺序一致，不是新引入的滞后；想当天闭环就得把镜像移到 10:30 之后，那属于产出域的事，本次不动。

**2. 补抓正文没进链**

08:30 的 `fiscalhot-body-refill-nightly` 本来就在干这件事，且带独立 pin 链和 flock。链里再跑一遍是重复劳动。

**已知的长期账**：`import` 每天从**全量** corpus 重新生成 SQL（今天 2710 篇 / 7.0 MB，耗时 2 秒），靠 `ON CONFLICT DO NOTHING` 幂等。corpus 是只增的，现在 10 MB，按每天几十篇的速度一年后约 60–80 MB，import 大致线性变慢。真要治理就是按 `publish_date` 切分历史语料，现在没必要。

---

## 五、还差一步：采集域 automation 的 prompt 要改

NAS 侧已经接管采集，但**automation 工具在两个会话里都不可用**（12-02、12-06 各试一次，`automation_update` 未挂载），`4d7ab766`（MYHOT·采集域）的 prompt 一直没能直接改。

**实测代价（2026-12-06 07:00）**：该任务按老 prompt 跑了 9 分 39 秒，把 06:30 链已做过的五步又走一遍——`INSERT 0 0`、`toInsert 0`、`stillPendingInDb 0`，数据没错，纯属重复劳动。不致命，但每天都在烧。

请在 automation 面板把 `4d7ab766` 的 prompt **整体替换**为下面这段（时间保持 07:00）。这段比 12-02 版补了三件事：09:00 才跑判定、周末新增为 0 不算故障、pin 链用 `--plan-only` 一次验完。

```
MYHOT·晨检与日结（只读）

采集已由 NAS cron 接管，每天 06:30 跑完四步：影子源 35 feed → 画像 35 局 61 栏目采集 → 画像入库 → 镜像主站，实测约 130 秒。
判定、日报、热点、画像标注由 09:00 的产出域负责。
你只做只读检查与日结，禁止跑任何采集/入库/镜像/补抓脚本，禁止改数据、禁止发布。

仓库根：D:/AI-work/MYHOT/AIHOT
SSH="/c/Windows/System32/OpenSSH/ssh.exe -F C:/Users/cnyyc/.ssh/config.txt -o BatchMode=yes fnnas"
数据库：容器 fiscalhot-staging-db-1，库 fiscalhot_staging，用户 aihot（不要用 $POSTGRES_USER，引号会吃掉）

## 一、采集链结果
$SSH 'cat /vol2/1000/docker/fiscalhot-daily-collect-20261202/state/last-run.json'
- status=COMPLETE 且 finishedAt 为今天 06:3x → 正常
- status≠COMPLETE 或某步 rc≠0 → 记异常，读 results/<runId>/<step>.log 最后 12 行
- 不要自己补跑，先报告

## 二、主采集 pin 链（一条命令验完，别手工比 12 个 sha）
$SSH 'cd /vol2/1000/docker/fiscalhot-latest-collector-20261028 && export LATEST_COLLECTOR_MANIFEST_SHA256=$(sha256sum tools/candidate-manifest.json | cut -c1-64) && sh tools/nas-latest-collector-launcher.sh --plan-only'
- 输出计划 = PASS；任何 *_MISMATCH / UNBOUND 都是 FAIL，写明是哪一级
- 若 FAIL，先跑 tools/align-pin.sh 对齐再复验；仍未过就报告，不要手改脚本

## 三、NAS cron 五项（各自 logs/cron.log 末组）
- 06/12/18 主采集：result=COMPLETE？totals.sources/ok/failed/newArticles；failed 源逐个记
- 08:30 补抓：RESULT= ok/unconfirmed/failed、PDF total/recovered、stillPendingInDb
- 01:00 备份：末行 VERIFIED/FINISHED + sha256；cron 侧没有恢复验证就写「未做恢复验证」
- 02:00 理解、03:30 摘要草稿：NOOP / SUMMARY_DRAFT_FAILED 属已知长期故障，记连续状态即可

## 四、数据面（psql -A -F "|" -t）
- articles 总数、body_status 分布、processing_state='new' 积压（区分 backfill true/false）
- publications 总数/eligible/selected、eligible 的 max(sort_at)
- fiscal_articles 总数、待标注数、fiscal_crawl_coverage 最近 run_at 与缺主栏目机构数
- analyses 昨日与今日条数、reports(kind='daily') 昨日与今日是否存在、hot_rankings 最新条数与多源簇数

判断口径（别误报）：
- 今天没有 analyses、没有 eligible 是正常的——判定在 09:00 才跑，晨检看的是昨天
- 周末源站不发稿，newArticles=0、max(sort_at) 停在周五都正常；只有连续 3 个工作日不动才算停滞
- max(sort_at) 超 48 小时才报「内容停滞」；timeline 偏差 >1h 报行数

## 五、昨日日结
在 .data/fiscal-qa/daily/<昨日>.md 末尾追加，模板：
日期（北京时间）/ 今天完成 / 运行状况（明确空跑·部分失败·未运行）/ 质量进展 / 尚未通过 / 下一步 / 需要用户决定

## 六、写台账
把晨检结果写 .data/fiscal-qa/daily/<今天>.md：核查表 + 证据路径 + 本次异常。

## 汇报（≤10 行）
采集链结论、pin 链 PASS/FAIL、五项 cron 结论、数据面三个数（入库/积压/最新 sort_at）、日结结论、未完成步骤写「步骤 N 未完成：原因」。
禁止说「已稳定」「质量已达标」。
```

如果暂时不改 prompt，就在面板把 `4d7ab766` **暂停**——采集已经不依赖它，晨检日结可以人工看 `DAILY_SCHEDULE.md` §三 的一键体检。

---

## 六、验收证据（2026-12-02 20:42 实跑）

| 验证项 | 结果 |
|---|---|
| 按 crontab 原样命令执行 | `EXIT=0`，`DAILY_COLLECT_COMPLETE runId=20261202-204201 seconds=130` |
| 四步 rc | shadow-feeds 8 s / profile-collect 120 s / profile-import 2 s / fiscal-mirror 0 s，全 0 |
| cron 最小环境（`env -i PATH=/usr/bin:/bin`） | `--plan-only` → `DAILY_COLLECT_PLAN=OK` |
| 运行时绑定 | image `sha256:e36a8b85…` / net `fiscalhot-staging_default` / node `v24.23.0` / `DATABASE_URL` 现取 107 字符 |
| 直连 psql 通道 | 容器内 `pipeline.mjs status` → 2597 篇 / 35 局，与 SSH 通道同值 |
| 入库真实生效 | `fiscal_articles` 2593 → 2597（+4），`fiscal_crawl_coverage` 最新 `run_at` = 20:38 CST |
| 幂等 | 紧接着第二次跑 `new=0 / merged=23 / inserted=0` |
| 文件归属 | 数据目录内文件跑完统一 `chown` 回 `codex:Users`，宿主可直接排查 |
| crontab 未被破坏 | 既有 5 条（备份/理解/摘要/采集/补抓）逐行保留，仅追加标记块 |
