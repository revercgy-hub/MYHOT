-- 0041 · 财政监管画像：专题口径修正（2026-12-01）
--
-- 「整改问责」是常规监管动作 / 工作阶段（fiscal_articles.work_stage 的枚举值之一），
-- 不是可追踪的业务专题。v1 词表误把它放进 extra_topics，导致标注代理给 69 篇文章打上
-- 该专题，热点榜长期由它占据第一（33 局），把常规动作误读成「监管重点」。
--
-- 修法：保留全部历史 fiscal_article_tags 关联（不丢数据、不改事实），只把该标签的
-- tag_type 从 'topic' 降级为 'secondary'。所有专题口径 SQL 统一使用
-- tag_type IN ('topic','custom_topic')，因此热点榜、专题追踪、活跃专题数、单局高频专题
-- 会自动排除它；文章/案例详情仍可通过 secondary 标签读到，不影响可追溯性。
--
-- 幂等：全新库由 0040（已同步改为 secondary）直接建对；已有库由本迁移修正。
-- 重复执行不会报错，也不会产生重复行。

UPDATE fiscal_tags
   SET tag_type = 'secondary',
       is_preset = false
 WHERE name = '整改问责'
   AND tag_type = 'topic'
   AND NOT EXISTS (
     SELECT 1 FROM fiscal_tags x
      WHERE x.tag_type = 'secondary' AND x.name = '整改问责'
   );

-- 若已存在同名的 secondary 标签（极端情况），删掉降级后多余的那条 topic 记录前的关联
-- 需要人工判断，这里不动数据：只保证不违反 UNIQUE(tag_type, name)。
