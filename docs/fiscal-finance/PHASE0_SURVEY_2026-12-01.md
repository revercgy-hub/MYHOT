# MYHOT 财政监管业务画像模块 · Phase 0 环境勘察记录

勘察时间：2026-12-01 10:42–11:00（Asia/Shanghai）
勘察人：WorkBuddy（虾米）
依据：`MYHOT财政监管业务画像_开发部署任务书_优化版.docx` §1.3 / §1.4
性质：**只读勘察 + 带时间戳备份**，未修改任何既有代码、配置或数据库结构。

---

## 1. 六项基线逐项结论

| # | 基线项 | 实测结论 | 判定 |
|---:|---|---|---|
| 1 | 项目结构 | 仓库 `D:\AI-work\MYHOT\AIHOT`（git 仓库）。**Node 24 + TypeScript npm workspaces 单仓三进程**：`apps/web` React Router 8.4 framework mode（SSR，Vite 8）、`apps/api` Fastify 5、`apps/worker` pg-boss；共享 `packages/backend`、`packages/contracts`、`industry`。前端是 `apps/web/app/routes.ts` 集中式 flat config，非文件式路由。本机默认 `node v22.22.2`，另有 `C:\Users\cnyyc\.codex\tools\node-v24.16.0-win-x64\node.exe` 可用于本地运行。 | ✅ |
| 2 | 数据层 | **PostgreSQL 17**（`postgres:17-alpine`），无 ORM，`postgres.js` tagged template；迁移 `database/migrations/0001…0039`，`scripts/migrate.ts` 按文件名排序 + `schema_migrations` 去重。现有 `sources / articles / analyses / publications / reports` 等 **64 张表**；`articles=3900`、`publications=3775`、`sources=88`、`analyses=3718`。**无 PostgreSQL 原生 tsvector FTS**，但已有 `pg_trgm` GIN 索引（`publications.search_text`、`pool_search.direct/body`）可等价支撑中文模糊全文检索。 | ✅ |
| 3 | 认证与路由 | `aihot_admin` Cookie + `admin_sessions` 数据库 Session（HMAC 签名、库内只存 id_hash）；`adminHandler()`（`apps/api/src/routes/admin-auth.ts:48`）统一守卫，写操作强制 `x-csrf-token`；管理员由 `ADMIN_PASSWORD` / 飞书白名单判定，生产禁用 `DEV_AUTH_ROLE`。`packages/contracts/src/http-policy.ts` 的 `API_OWNED_PATTERNS` 首条 `/^\/api\//` 已覆盖 **`/api/fiscal/*` 自动转发到 api 进程，无需改反代**。 | ✅ |
| 4 | 模型与分类 | 任务书写 Ollama `qwen3.5:2b`（11434）。实测 NAS `192.168.3.100:11434/api/tags` HTTP 200、网关 `11435` 401。但**用户 2026-12-01 明确指示「Ollama 分类不用了，纳入 WorkBuddy 日常进行」**，故分类环节改走已运行的 WorkBuddy automation（07:00 采集 / 09:15 agent 判定），不实现 Ollama 两级流水线；规则前置、输出契约、evidence 逐字校验仍保留。Ollama 仅作环境事实记录，不接入。 | ✅（按用户变更） |
| 5 | 备份与回滚 | 已完成，见 §4。`pg_restore --list` 校验通过（431 TOC entries / 64 表）。仓库内已有 `scripts/local-db-backup-restore-verify.mjs`（隔离测试库行哈希演练）与 NAS 每日 01:00 pg_dump 脚本；**无一键应用回滚脚本**，`NAS_DEPLOYMENT.md` 明令禁止 `docker compose down -v`。 | ✅ |
| 6 | 端口与暴露面 | NAS 宿主 `192.168.3.100`：`22/445/5666/3221/11434/11435` 开放，`2375/2376/5000/8080` 关闭。运行容器含 `fiscalhot-staging-{web,api,db}-1`（Up 10 days），web 既有 `0.0.0.0:3221->3221` 映射。**本次不新增任何宿主端口映射、不改防火墙/反代**。 | ✅ |

补充环境事实：NAS 为 60 GiB 内存 / `/vol2` 668 GiB 可用；staging 目录 `/vol2/1000/docker/fiscalhot-staging`（0700，`.env` 0600）；磁盘/CPU 余量充足。本机 `docker` CLI 不可用，构建镜像须在 NAS 上执行。

---

## 2. 官源清单复核（任务书 §3.1）

实测 `https://www.mof.gov.cn/znjg/jgsz/czbzdfzyb/`：`index.htm` 18 个局、`index_1.htm` 17 个局，`index_2.htm` / `index_3.htm` **404**，去重后 **35 家监管局**（31 省区市 + 大连/青岛/宁波/厦门/深圳 5 个计划单列市中，实为 30 省级 + 5 计划单列市）。

- 任务书「36 家」与官方目录不符。项目 `industry/sources.json` 恰有 36 个 `mof-*-supervision-dynamics` 条目，其中 **1 个是 `mof-regional-supervision-dynamics`（财政部主站选登汇总源）**，其余 35 个才是各局站点——这很可能是「36」的来源。
- **本模块口径定为 35 家监管局 + 1 个主站补充源 = 36 个采集目标**；页面 KPI 显示「已采集局数 / 35」，不虚报 36 局。主站补充源按任务书要求用于转载合并去重并保留全部来源。
- 2026-12-01 逐局 GET 复核：35/35 栏目页 HTTP 200、栏目名正确、每页 10 条，声明页数合计 990 页。路径有 4 种形态（`/caizhengjiancha/`、`/gzdt/`、`/gzdt2/`、`/gzdt2019/`），浙江栏目名为「监管工作」。北京局已实测 50 页 / 500 篇全量（2023-05-15 ~ 2026-11-30），`index_50.htm` 起为空页。

---

## 3. 任务书与既有架构的差异（架构适配，不视为不可解冲突）

| 任务书建议 | 项目现实 | 适配决定 |
|---|---|---|
| Python + httpx + BeautifulSoup / lxml | Node 24 + undici `guardedFetch` + cheerio 1.2 | 按「优先复用既有框架」，采集器用 Node/TS，不引入 Python 栈 |
| SQLite WAL + FTS5 | PG17 + pg_trgm GIN | 复用 PG，新表统一 `fiscal_` 前缀（**避免与既有 `sources`/`articles` 同名冲突**），全文检索用 trigram |
| 独立 FastAPI `/api/fiscal/*` | Fastify 5 单 api 进程 | 在 `apps/api/src/app.ts` 注册 `registerFiscal(app)`，复用 `siteHandler` / `adminHandler` |
| ECharts | 项目无图表库，`features/admin/charts.tsx` 自绘 SVG | 自绘 SVG，跟随 `data-theme` 深浅色变量，零新增依赖 |
| APScheduler | pg-boss cron（`tz: Asia/Shanghai`）+ 仓库外 WorkBuddy automation | 定时复用两条既有 automation（07:00 采集 / 09:15 agent 判定），不新建调度器 |
| 表名 `sources`/`articles`/`cases`… | 同名表已存在且承载主站业务 | 全部加 `fiscal_` 前缀，独立数据域，绝不写入 `publications`/精选链路 |
| 每日 07:00 采集 | 已有 07:00「部委与地方增量采集」automation | 扩展该任务，加入 35 局 + 主站补充源的 7 天回看增量 |
| AI 分类用 Ollama qwen3.5:2b | 用户取消 | 09:15 automation 承担逐篇结构化标注（8 大互斥主类 + 二级/专题标签 + evidence_quotes），规则前置过滤党务噪声 |

**既有约束（AGENTS.md 铁律）**：前端只经 HTTP 读 api；公开出口统一从 `packages/backend/src/publication/` 读；读者打开页面不得触发模型调用；`COLLECT_ENABLED` / `MODEL_CALLS_ENABLED` 安全阀默认关闭；迁移只做向后兼容增量；不提交 `.env` / 密钥 / `.data`。本模块所有公开只读接口走新增的 `fiscal` 读取层，不污染 `publications`。

---

## 4. 备份与回滚记录（任务书 §1.3 硬性要求）

备份标签：`20261201-105844`

| 备份对象 | 位置 | 校验 |
|---|---|---|
| 本机仓库全量（排除 `node_modules` / `.data` / `.git`） | `D:\MYHOT\backups\20261201-105844\AIHOT-repo.tar.gz`（13 MB） | SHA256 `7e773241c75e53f6006a76d0dfb3273b482676ef450cee4588b14a58bad92618`，记于同目录 `manifest.sha256` |
| NAS staging 代码目录（含 `.env` 快照 0600） | `/vol2/1000/docker/fiscalhot-staging/backups/20261201-105844/staging-code.tar.gz`（9.7 MB） | SHA256 `7129f167f4fb7b9803354c49932c422676ab3ed425911317c652e6cb334d19b8` |
| NAS PG 数据库 `fiscalhot_staging` 一致性快照 | 同目录 `db.dump`（18 MB，`pg_dump -Fc`） | `docker exec -i … pg_restore --list` 通过：431 TOC entries；SHA256 `f699c88ea47d7083184353840b7f648fd5a6e80d1f89d4d00373e69413f00167` |
| compose 两份 + `.env` 快照 | 同目录 | 逐文件 cp 完成 |

回滚命令（仅在需要时执行，禁止 `docker compose down -v`）：
```sh
# 代码
tar xzf /vol2/1000/docker/fiscalhot-staging/backups/20261201-105844/staging-code.tar.gz -C /vol2/1000/docker/fiscalhot-staging
# 数据库（保留卷，先停写入）
docker exec -i fiscalhot-staging-db-1 pg_restore -U "$POSTGRES_USER" -d fiscalhot_staging --clean --if-exists < /vol2/1000/docker/fiscalhot-staging/backups/20261201-105844/db.dump
# 本机仓库
tar xzf D:/MYHOT/backups/20261201-105844/AIHOT-repo.tar.gz -C D:/AI-work/MYHOT
```

**凭证说明**：Git Bash 自带 ssh 无法使用带口令的 `~/.ssh/id_ed25519_nas`（Permission denied）；项目日常任务使用的 Windows 系统 OpenSSH `/c/Windows/System32/OpenSSH/ssh.exe -F C:/Users/cnyyc/.ssh/config.txt -o BatchMode=yes fnnas` **实测可连通**（`codex@192.168.3.100`）。后续所有 NAS 操作统一走该命令，无需用户提供新凭证。

---

## 5. Phase 0 退出门禁判定

| 门禁 | 结果 |
|---|---|
| 输出环境勘察报告 | ✅ 本文档 |
| 备份文件校验通过、回滚命令就绪 | ✅ 见 §4 |
| 容器内模型连通性实测 | ⛔ 按用户 2026-12-01 指示取消 Ollama 分类；改由 WorkBuddy 日常 automation 承担，已核实既有 automation 活跃（07:00 / 09:15） |
| 35/36 局口径澄清 | ✅ 见 §2（35 局 + 1 主站补充 = 36 采集目标） |
| 不新增公网端口、不硬编码密钥、不绕过反爬、不用模拟数据 | ✅ 设计约束已固化 |

**Phase 0 通过**，进入 Phase 1（数据层 → 采集验证 → AI 分类 → 首页驾驶舱与集成）。

---

## 6. 开发顺序与当前状态

1. `database/migrations/0040_fiscal_profile.sql` —— 13 张 `fiscal_*` 表 + 索引 + 中文检索
2. `industry/fiscal/` 站点配置与 8 大主类 / 专题词表
3. `scripts/fiscal/fiscal-profile/` 采集器（90 天回溯、三级去重、限速抖动、容错日志）与导入器
4. WorkBuddy 日常：扩展 07:00 采集与 09:15 分类 automation
5. `apps/api/src/routes/fiscal.ts` + 读取层 `/api/fiscal/*`（12 个接口）
6. `apps/web/app/routes/fiscal.tsx` + 五视图 + 导航入口
7. NAS 部署、验收矩阵自测、质量报告与运维手册

> 部署阶段（重建 staging 镜像）会短暂影响已运行的 `http://192.168.3.100:3221`，执行前单独向用户确认窗口。
