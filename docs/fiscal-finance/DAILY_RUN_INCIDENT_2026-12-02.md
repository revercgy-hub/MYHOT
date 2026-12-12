# 2026-12-02 日常运行中断：诊断与处置

**结论**：站点页面与接口全天正常，但**两条 automation 日常任务当天均未跑通**，原因互相独立；排查中另外发现**构建源与本地代码不一致**，导致日报、镜像两个功能在 NAS 上一直是旧版。以下事实均来自日志与数据库实测。

## 一、当天时间线

| 时间 | 事件 | 结果 |
|---|---|---|
| 01:00 | NAS 数据库备份 | **FAILED `API_IMAGE_PIN_MISMATCH`** |
| 02:00 | NAS 理解任务 | NOOP（无待处理项） |
| 03:30 | NAS 摘要草稿 | **FAILED `API_IMAGE_PIN_MISMATCH`** |
| 06:00 | NAS 采集 | COMPLETE，51 源 / 49 成功 / 新增 11 篇 |
| 07:00 | 采集域 automation | 启动 |
| 08:30 | 采集域 automation | **超时取消**（90 分钟上限），仅完成影子源入库 12 篇 |
| 09:16 | 产出域 automation | **429 配额**，启动 6 秒退出 |
| 11:00 | 配额重置 | — |
| 12:00 | NAS 采集 | COMPLETE，51 源 / 48 成功 / 新增 1 篇 |
| 12:55 | 手动补跑产出域 | 判定 40 篇、热点 10 条 |
| 13:05 | 全量同步 + 重建镜像 + 部署 | 641 文件 0 差异，pin 链 8 处对齐 |
| 13:04–13:50 | 补跑画像采集 / 入库 / 标注 / 镜像 / 重算 | 采集 161 条、新增 49 篇、标注 40 有效 |

## 二、三个根因

### 根因 1：采集域任务粒度超出单次会话上限

7 个串行步骤在 90 分钟内只走完第 1 步。关键反证是实测数据：

```
画像采集（35 局 61 栏目，回看 7 天）  总耗时 3 分 52 秒
```

脚本本身极快，耗时在 agent 逐步「执行 → 读回 → 判断 → 下一步」的往返。把 7 个长步骤压进一个会话，任何一步多读几次日志就必然超时。

### 根因 2：产出域与账号配额抢跑

```
09:16:44 run failed: 429 quota
"The current usage limit does not allow this request. 将在 2026-12-02 11:00:24 重置"
```

配额是账号级共享的。前一日大批量处理把额度用光，09:00 的任务启动即被拒。这不是任务逻辑问题，是**调度时点落在配额枯竭窗口**。

### 根因 3：构建源落后于代码（本次新发现，影响面最大）

对 641 个源文件做 sha256 全量比对，NAS 构建源缺 29 个文件：

| 缺失类型 | 文件 | 直接后果 |
|---|---|---|
| 整文件缺失 | `packages/backend/src/reports/daily-format.ts` | `nas-daily-agent-compose.mjs` 直接报 `ERR_MODULE_NOT_FOUND`，**日报永远跑不出来** |
| 整文件缺失 | `scripts/fiscal/nas-fiscal-mirror.mjs` | 采集域步骤 4 无脚本可执行 |
| 内容落后 | `reports/compose.ts`（缺 `recentlyCovered`） | 日报窗口去重失效 |
| 内容落后 | `publication/*.ts`、`apps/api/src/routes/site.ts`、`contracts/site.ts` | R2 的空刊过滤、导语规范化未上线 |
| 内容落后 | `industry/fiscal/lexicon.json` 等 4 个分类/测试文件 | 分类词库与测试契约停在整改前 |

12-01 那次 R2 部署只同步了当时直接验证过的文件（`fiscal-views.ts`、`queries.ts`、`selected-body.ts`、`sources.json`），`reports/` 与 `publication/` 这一批漏掉了。**这意味着即使今天配额正常，产出域的日报步骤也必定失败。**

## 三、已做的处置

**1. 全量同步并重建镜像**

备份 `backups/r2-fullsync-20261202-1300/src-before.tar.gz`（3.3M）→ 同步 29 文件 → 复核 641 文件 0 差异 → 构建 `aihot-staging:20261202-fullsync`（`e36a8b85`）→ 部署（setup exit=0、api/web Up、5 个 fiscal 接口全 200）。

**2. pin 链对齐（8 处）**

镜像 ID、app catalog、NAS catalog、launcher 常量、launcher 内嵌 `approvedCatalogSha256`、node 版本 v24.23.0、operator 两个 catalog 常量、三级 sha（launcher → manifest → entrypoint → crontab）。`--plan-only` 验证 PASS。

**3. 修复两个夜间任务的独立 pin**

`pg17-backup-nightly` 与 `summary-draft-nightly` 各自持有 `api-image-id` 与硬编码 `v24.22.1`，与上面那套完全独立。已按「pin → launcher node → launcher sha → manifest → entrypoint sha → crontab」自下而上重算，逐级校验 5 项全 OK。

**4. 补做备份**

手动 `pg_dump -Fc`：23MB、89 个 TABLE DATA、`pg_restore -l` 可读。存 `backups/manual-20261202/`。

**5. 补齐当天内容**

判定 40 篇（pass 30 / block 10 / selected 2）、时间线校正、热点 10 条；画像采集 36 站全成功（161 条）、入库 49 篇、标注 49 篇（evidence 100% 命中）、镜像 6 篇、重算 35 局 440 篇。

## 四、验证证据

| 验证项 | 结果 |
|---|---|
| 源码一致性 | 本地 641 vs NAS 641，`仅本地/仅NAS/内容不同` 三项均为空 |
| 新代码就位 | 容器内 `daily-format.ts` 存在、`compose.ts` 含 `recentlyCovered`、`nas-fiscal-mirror.mjs` 存在 |
| 日报脚本 | `--dump` 正常返回 JSON（`candidates=0`，不再报模块缺失） |
| 镜像脚本 | dry-run `toInsert=0`；实跑 `inserted=6, failed=0` |
| 夜间 pin | 两个任务 5 级校验全部 OK |
| 采集链 | 36 站 ok=36、errors=0，3 分 52 秒 |
| 页面 | `/fiscal` 覆盖 35/35，数据覆盖至 2026-12-02 |

## 五、仍存在的风险

1. **采集域 automation 明天很可能再次超时**。当前会话 automation 工具不可用，无法拆分或暂停。
2. **产出域仍可能撞配额**。若前一日有大批量处理，09:00 会重复 429。
3. **页面「采集作业」时间显示滞后一天**。coverage 表已有 12-02 13:08 记录，前端读取口径偏向 backfill 批次。
4. **摘要草稿任务修好 pin 后仍会撞已知的 `ROSTER_PREPARE_FAILED`**，属长期未修项。

## 六、建议

**把机械采集从 agent 手里拿走**。今天已验证：用镜像挂载 `.data` 在容器内跑采集，36 站 3 分 52 秒完成，完全不需要 agent 参与思考。可行形态：

```sh
# NAS cron 07:00 串行一条命令
docker exec -w /app api node /app/scripts/fiscal/nas-gov-feed-auto-import.mjs
docker run --rm --network=host --user 0 \
  -v $D/.data:/app/.data -v $D/industry:/app/industry -w /app $IMG \
  node scripts/fiscal/fiscal-profile/collect.mjs --all --lookback=7 --concurrency=3
# 入库、镜像同理
```

agent 任务则只保留必须判断的部分：逐篇判定、日报导语、热点、画像标注、晨检、日结——这类工作有思考成本，才值得占用 agent 会话。

拆分后建议：采集域只做「影子源 + 画像采集 + 镜像 + 晨检」4 步；日结移到产出域末尾（10:30 后，此时前一天数据齐全）。
