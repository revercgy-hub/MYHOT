# 财政金融热点站 · 日常调度总账

最后更新：2026-11-30。所有定时任务的实际部署位置、时间点、依赖关系和检查方法都记在这里；改任务前先读这份，改完回来同步。

站点：`http://192.168.3.100:3221`（NAS staging）
公网：`https://mailto-proc-beatles-divx.trycloudflare.com`（quick tunnel，重启会变）

---

## 一、一天的时间线

任务分两处部署：**NAS crontab**（系统级，不依赖本机）和 **WorkBuddy automation**（需要 WorkBuddy 在线，由 agent 执行）。

| 时间 | 任务 | 部署处 | 做什么 | 失败信号 |
|---|---|---|---|---|
| 01:00 | PG17 备份 | NAS cron | dump 数据库并校验 | 日志无 `VERIFIED` |
| 02:00 | 理解 | NAS cron | story 摘要生成（需模型，长期 NOOP） | `NOOP` |
| 03:30 | 摘要草稿 | NAS cron | 旧草稿任务，**长期失败** | `SUMMARY_DRAFT_FAILED=ROSTER_PREPARE_FAILED` |
| 06:00 | 采集（早） | NAS cron | 51 个固定源增量 | `LATEST_COLLECTOR_FAILED=` |
| **07:00** | **部委与地方增量采集** | WorkBuddy | 27 个影子源（财政部 6 个、其他部委 10 个、地方 11 个） | 汇报里报错的源 |
| 08:30 | **补抓正文 + PDF 附件** | NAS cron | 清 `body_status='pending'`，解析"只有附件"的文章 | `REFILL_FAILED=` |
| 08:40 | **每日晨检** | WorkBuddy | pin 链、新鲜度、备份、采集体检（只读） | 见下"必须展开"清单 |
| **09:15** | **新动态识别分析** | WorkBuddy | agent 逐篇判定 → 写库 → 重投影 | 汇报里的 pass/block 异常 |
| **09:45** | **日报与热点生成** | WorkBuddy | 导语（agent 写）+ 事件聚合热点 | 事件数 0 |
| 12:00 | 采集（午） | NAS cron | 同 06:00 | 同上 |
| 18:00 | 采集（晚） | NAS cron | 同 06:00 | 同上 |
| 18:40 | **每日日结** | WorkBuddy | 12:00/18:00 采集核查、当日增量、风险（只读） | — |

### 依赖关系

```
06:00 采集 ──┐
07:00 影子源 ─┴→ 08:30 补抓正文 ─→ 09:15 判定 ─→ 09:45 日报+热点
                                        ↓
                                   站点 /topics /hot /daily
12:00 采集 ─→ 18:40 日结
18:00 采集 ─┘
```

**关键前提**：09:15 的判定只处理 `body_status='ok'` 的文章，所以 08:30 的补抓必须在它之前完成。07:00 的影子源同理。

---

## 二、任务详表

### NAS crontab（5 条）

| 目录 | 时间 | 入口 |
|---|---|---|
| `/vol2/1000/docker/fiscalhot-pg17-backup-nightly` | 01:00 | `tools/*entrypoint*` |
| `/vol2/1000/docker/fiscalhot-understand-nightly` | 02:00 | 同上 |
| `/vol2/1000/docker/fiscalhot-summary-draft-nightly-20261028` | 03:30 | 同上 |
| `/vol2/1000/docker/fiscalhot-latest-collector-20261028` | 06/12/18 | 同上 |
| `/vol2/1000/docker/fiscalhot-body-refill-nightly` | 08:30 | 同上 |

每条 crontab 都带 **sha256 断言**：脚本被改动就拒绝执行。改脚本后必须同步更新 crontab 里的哈希，否则任务静默不跑。

日志统一在各自目录的 `logs/cron.log`。

### WorkBuddy automation（7 个）

| ID | 名称 | 时间 |
|---|---|---|
| `34632ab9` | 部委与地方增量采集 | 07:00 |
| `6c13af28` | 每日晨检 | 08:40 |
| `e9c4ca11` | 新动态识别分析（agent 判定） | 09:15 |
| `28164788` | 日报与热点生成（agent 撰写导语） | 09:45 |
| `6907a501` | 每日日结 | 18:40 |

另有两条**不属于本项目**，别误删：抖音博主知识库（10:30）、AI 资讯总结（PAUSED）。

---

## 三、一键体检

```sh
SSH="/c/Windows/System32/OpenSSH/ssh.exe -F C:/Users/cnyyc/.ssh/config.txt -o BatchMode=yes fnnas"

# 各 cron 任务末两行
$SSH 'for d in pg17-backup-nightly understand-nightly summary-draft-nightly-20261028 latest-collector-20261028 body-refill-nightly; do echo "== $d"; tail -2 /vol2/1000/docker/fiscalhot-$d/logs/cron.log 2>/dev/null; done'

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

---

## 四、已知故障与处理

### 03:30 摘要草稿持续失败（未修）

12 次以上连续 `SUMMARY_DRAFT_FAILED=ROSTER_PREPARE_FAILED`。这个任务是早期草稿流程，正文归档能力已被 08:30 补抓 + 09:15 判定覆盖。**建议停掉**，需要用户确认。

### 容器没有任何模型凭证

`LLM_API_KEY`、`DEEPSEEK_API_KEY` 都是空字符串，`MODEL_CALLS_ENABLED=false`。因此：
- 日报导语由 agent 写（09:45 任务），不走 `writeLead()`
- 热点用 `nas-hot-aggregate.mjs`（书名号指纹聚合），不调 `computeHotRanking()`
- story 归组有约 4% 的文章卡在"需要模型判断是否同一事件"

要接模型，给一个 OpenAI 兼容的 key 即可，三处一起活。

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
4. **改 pin 链任一环**：crontab → entrypoint → launcher → catalog 四级都要对齐，这是出过三次事故的地方
5. **判定投影后**：跑一次 timeline 校正（镜像里仍是旧逻辑，`timeline_at` 会被写成发现时刻）
