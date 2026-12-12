# 2026 年中央经济工作会议专题交接

2026-12-12 19:51 北京时间。代码 fae3042、8016138。NAS Staging 版本 specials-20261212，前版 hot-v3-20261212。未变更数据库结构、采集计划时间、精选和热点分数。

从 /hot 或 /topics 进入 /specials/central-economic-work-conference-2026。原文单独展示一次，其他稿倒序。可用 ?stage=department 等分享筛选结果。空分类不展示。

industry/policy-specials.ts 配置本届跟踪窗口（北京时间 2026-12-10 至 2027-11-30），后续届次另建 slug。接口 /api/site/specials/:slug 只取已可见且合格的公开稿。标题未直接提到会议时，要求正文前 600 字明确提及落实本次会议，且标题或导语包含工作年份，标题有部署动作。正文不随专题接口输出。规则可能漏掉措辞不同的报道。

上线核对商务部转载通稿、全国发展和改革工作会议部署稿各一篇。青岛和新疆两篇背景提及稿未加入。下次 WorkBuddy 发布后复核解读和地方落实，优先用误判实例补测试。

typecheck 和 Web 构建通过。npm test 604 通过、8 跳过、0 失败。补充导语匹配与正文隔离断言后单测复跑通过。Web 27 项通过。内外网 smoke 均通过，1320 和 390 宽度实际切换部门部署成功。

Staging 发布目录 releases/specials-20261212 保存数据库备份、任务文件及前版配置。数据库容器未更换，任务文件哈希通过，crontab 仅校验值变化，site-operations.sh --check 通过。回退前先核对并备份新增的 WorkBuddy 文件，暂停冲突任务，确认版本仍匹配后在 Staging 根目录执行 sh releases/specials-20261212/release.sh rollback，再核对任务文件及预检。无需回滚数据库。
