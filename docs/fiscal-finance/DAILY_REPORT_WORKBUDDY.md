# 日报出刊：WorkBuddy 模型口径（2026-12-03 起）

站点侧没有模型能力（`MODEL_CALLS_ENABLED=false`，`LLM_API_KEY`/`DEEPSEEK_API_KEY`/`DASHSCOPE_API_KEY`/`ZHIPU_API_KEY`/`XIAOMI_MIMO_API_KEY` 全为空），
`apps/worker` 又挂在 `profiles: [manual-worker]` 下从未启动。因此**判定与日报导语一律由 WorkBuddy agent 承担**，
不再期待站内 `reports.daily` / `reports.catch-up` 自动出刊。

本文件是这条链的固定口径，产出域自动化每次照此执行。

自 2026-12-05 起，NAS 在 10:15 为缺刊的当天编排 09:45 截稿时已公开的精选。WorkBuddy 继续负责逐篇判定和撰写导语。已有自动补刊时，编辑需核对原刊内容后使用正常的重编命令，系统会保留上一版。

---

## 一、为什么必须这样做（结论，不要重复排查）

| 事实 | 值 |
|---|---|
| 站点模型密钥 | 五个 provider 全空 |
| `MODEL_CALLS_ENABLED` | `false`（`chatJson` 直接抛错） |
| `worker` 容器 | 从未启动（compose profile 限制） |
| `selected` 来源 | `analyzeArticle` 模型打分 → 无模型即无精选 |
| 后果 | 判定/出刊只能靠 agent；agent 不跑，日报停更、积压只增 |

---

## 二、每日执行步骤（缺一期就从「步骤 1」补）

### 步骤 1　取待判清单

窗口按北京时间 09:45 切：第 D 期覆盖 `[D-1 09:45, D 09:45)`。

```sh
SSH="/c/Windows/System32/OpenSSH/ssh.exe -F C:/Users/cnyyc/.ssh/config.txt -o BatchMode=yes fnnas"
$SSH 'docker exec -i fiscalhot-staging-db-1 sh -lc '"'"'psql -U "$POSTGRES_USER" -d fiscalhot_staging -At -f -'"'"'' <<'SQL'
select json_agg(x order by x.pub) from (
  select a.id, a.revision, s.tier, s.name as src, a.title, a.url,
         to_char(coalesce(a.published_at,a.discovered_at) at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"') as pub,
         a.body_status, length(coalesce(a.body_text,'')) as bodylen,
         left(coalesce(a.body_text,''), 2600) as body
  from articles a join sources s on s.id = a.source_id
  where a.processing_state = 'new'
    and coalesce(a.published_at, a.discovered_at) >= now() - interval '3 days'
) x;
SQL
```

`body_status='unconfirmed'` 的**不判**，留给 08:30 补抓；正文为空的判了也没有证据。

### 步骤 2　逐篇打分

标准：`industry/prompts/selection-score.md`（五轴 `sig/nov/cred/reson/act` 各 0–10，按内容类型权重合成 0–100）。
门槛：`industry/selection.ts` → **T1 ≥ 60，T1_5 ≥ 65，T2 ≥ 76**。

口径校准（照历史分布，不要判得比它更严）：入选样本集中在 **64–78**，未入选多在 **48–56**。
`reason_zh` 写"为什么够/不够"，`summary_zh` 写 80–120 字可读摘要，`tags` 首项必须是 `CATEGORY_TAGS` 之一。

明确不抬分的类型（标准点名）：省级国库现金管理单期中标结果、具体彩票游戏审批、金融服务网点推广、
纯学习动态、代表联络/走访、机关内控经验、与财政金融无直接关系的部门政策。

### 步骤 3　写入判定并投影

```sh
# verdict.json 为数组：{id, revision, relevance, category, tags, title_zh, summary_zh, reason_zh, score, selected}
node scripts/fiscal/judge-apply-agent.mjs <verdict.json>
```

脚本做三件事：写 `analyses`（`model=workbuddy-agent`、`prompt_version=workbuddy-judge-v1`）→
`articles.processing_state='analyzed'` → 对所有判定调 `publishArticle` 投影。
**必须走 `publishArticle`**，不要手写 `publications`：facts/stories/ledger/SEO 都在里面。

### 步骤 4　按实际放行时间区分当期与补刊

首次公开时间由发布流程记录。保留原文日期、首次放行、截稿及编排时间；截稿后才放行的精选进入后续候选。历史补刊须标注实际编排时间并保存原版修订。判定、发布与日报分别记录运行结果。

### 步骤 5　出刊

```sh
# 5.1 导出候选（含 planSha256）
node scripts/fiscal/nas-daily-agent-compose.mjs --dump --date=YYYY-MM-DD --days=3
# 5.2 按候选写导语 lead.json：{date, planSha256, lead:{title,leadParagraph}, highlights:[itemId,...]}
# 5.3 写入
node scripts/fiscal/nas-daily-agent-compose.mjs --write --lead=/path/lead.json
```

`--write` 会把 `origin` 记为 `manual`、`model` 记为 `workbuddy`，这是本口径的正常标记，不是异常。
窗口内 `candidates=0` 时**不要编造内容**，跳过该期并在台账记录原因。

### 步骤 6　验证

```sh
curl -sk --max-time 20 https://jgj.789510.xyz:8888/daily | grep -oE '第 [0-9]+ 期|本月 [0-9]+ 期|20[0-9]{2} 年 [0-9]+ 月 [0-9]+ 日'
```

期望：`第 N 期` 递增、`本月 N 期` 等于当月已出刊数、日期等于今天。

---

## 三、可直接粘贴的自动化任务文本

把下面整段作为「MYHOT·产出域」的第 3 步（放在判定之后、热点之前），其余步骤保持不变：

> **3. 日报出刊（WorkBuddy 模型口径）**
> 严格按 `docs/fiscal-finance/DAILY_REPORT_WORKBUDDY.md` 执行：先取当日窗口内 `processing_state='new'` 且有正文的文章，
> 按 `industry/prompts/selection-score.md` 五轴打分（门槛 T1 60 / T1_5 65 / T2 76，历史入选集中 64–78），
> 写 `analyses` 并调 `publishArticle` 投影，再用 `nas-daily-agent-compose.mjs --dump/--write` 出刊，
> 导语由你自己撰写（不要调用站点模型，站点没有 key）。窗口内没有够格文章时如实跳过并记录原因，不得编造条目。
> 出刊后 `curl` 一次 `/daily` 校验期号与日期。

---

## 四、本次补录记录（2026-12-03）

| 项 | 结果 |
|---|---|
| 待判 | 19 篇（14 篇有正文、5 篇 unconfirmed 跳过） |
| 判定 | pass 14 / 入选 4 |
| 入选 | 四川「四维联动」78、审计法实施条例 64、四川产权登记 64、青岛财政运行会 64 |
| 投影 | `selected` 352 → 356，`eligible` 2806 → 2810 |
| 出刊 | 12-02 期 2 条、12-03 期 2 条，`origin=manual`、`model=workbuddy` |
| 页面 | `第 14 期`、`本月 3 期`、最新 12-03 期已上线 |

未入选的 10 篇及理由已写入 `analyses.output`，可回溯。
