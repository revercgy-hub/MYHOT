# NAS 框架更新与 WorkBuddy 交接

2026-12-12 北京时间。仅更新 Staging 项目 fiscalhot-staging 的 API 和 Web，端口 3221:3221。数据库容器 ID 未变，无迁移、无 worker 启动、无模型调用和内容发布。WorkBuddy 原有五个辅助脚本与两个临时文件已在容器替换后核对哈希恢复，临时文件不可作为新批次输入。

## 版本与恢复

在 NAS 的现有部署目录 `/vol2/1000/docker/fiscalhot-staging-20261201-121025` 下，增量发布目录为 `releases/framework-e74bbef-20261212`。API 以 aihot-staging:20261205-daily-tianjin 为底，更新站内路由、查询和契约。Web 以 myhot-web:bureau-20261210-160752-1398325 为底，更新契约、页面和构建产物。不是整个 Git 目录的镜像替换。

| 服务 | 标签 | 镜像 ID |
|---|---|---|
| API | myhot-api:framework-e74bbef | sha256:3ced8047f72a1c2b43d6f3f891bc588bd817ac3bdac78b26d4e79ed428d689f3 |
| Web | myhot-web:framework-e74bbef | sha256:f9551c292faa1fe6c9ce4556c954045d19fa7f8363e5997c5eedbd310a6da457 |

以后使用 Compose 必须保留原有 docker-compose.yml、docker-compose.nas-staging.yml，再叠加本次发布目录下的 framework.yml。只跑基础配置会回退到旧镜像。发布前数据库备份位于该目录 backup/staging.dump，pg_restore 目录可读，含 89 个 TABLE DATA 条目，未做本次备份的完整还原测试。SHA-256 为 d674b20e2b17f8a4e431dfffa8932eb2ba1133e6666158c1a4980e1fbed977d9。

紧急回退时先确认没有后续部署或任务正在写入，另行保存当前 WorkBuddy 文件及最新批次。核对 previous.yml 后在部署根目录执行 `sh releases/framework-e74bbef-20261212/release.sh rollback`。该脚本会还原发布前的临时文件并重新对齐任务绑定，不会还原数据库。需核对新旧文件差异再恢复后续工作，避免重放旧判定。回退后按旧版本能力验收。

## 部署后证据

- 两服务 healthy、重启计数 0，四类安全开关保持关闭。预检 RELEASE_PREFLIGHT=OK，核对 cron 仅 SHA-256 变化，实际计划时间不变。
- 内外网 smoke 均通过。/fiscal 总览、单局、全国矩阵带排序和地区参数均返回新版页面，响应禁止共享缓存。10 月 1–28 日和 11 月 1–28 日筛选分别为 206、193 条，内外网一致。
- 18:13 只读抽查当前修订缺口 0。近三日主站可判候选 0，new 且 pending 1、unconfirmed 5，另有窗口外 new 且 ok 2。画像 pending 且关联 pending/failed 任务的未人工覆盖记录 0。只代表本次快照。
- 当天 06:30 的 COMPLETE 来自旧镜像。新镜像要等后续自然任务日志核实。WorkBuddy 两条任务提示见[任务书](../WORKBUDDY_TASKS.md)，本次没有更改其面板或执行写入。
