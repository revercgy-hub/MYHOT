-- Fiscal supervision module · round-2 remediation (taskbook 2026-12-01).
-- 1) 采集覆盖证据表：逐机构逐栏目记录「抓了几页、看到几条、最旧日期、是否翻到窗口起点」，
--    覆盖是否完整由这张表举证，不再用「最早文章日期」推断。
-- 2) 分类/专题证据与复核队列：专题标签保存正文证据句与置信度；低置信文章进复核队列。
-- 3) 工作性质（与工作阶段正交）：日常监管/专项检查/调研/政策落实/制度建设/整改问责/工作部署/会议培训/理论学习/党建宣传。
-- 4) 案例三级准入：一般动态 / 经验做法 / 重点创新，并记录准入理由与质量分。
-- 全部为增量、向后兼容；已有行用默认值补齐。

CREATE TABLE IF NOT EXISTS fiscal_crawl_coverage (
  id               bigserial PRIMARY KEY,
  bureau_code      text NOT NULL,
  column_name      text NOT NULL,
  window_start     date NOT NULL,
  window_end       date NOT NULL,
  run_at           timestamptz NOT NULL DEFAULT now(),
  trigger_type     text NOT NULL DEFAULT 'manual',
  is_primary       boolean NOT NULL DEFAULT false,
  pages            integer NOT NULL DEFAULT 0,
  items            integer NOT NULL DEFAULT 0,
  articles         integer NOT NULL DEFAULT 0,
  oldest_date      date,
  reached_boundary boolean NOT NULL DEFAULT false,
  empty_page       boolean NOT NULL DEFAULT false,
  end_reason       text,
  status           text NOT NULL DEFAULT 'partial'
                   CHECK (status IN ('complete','partial','failed','uncovered')),
  errors           integer NOT NULL DEFAULT 0,
  last_error_json  jsonb NOT NULL DEFAULT '{}'::jsonb,
  UNIQUE (bureau_code, column_name, window_start, window_end, run_at)
);
CREATE INDEX IF NOT EXISTS fiscal_coverage_bureau_idx ON fiscal_crawl_coverage (bureau_code, run_at DESC);
CREATE INDEX IF NOT EXISTS fiscal_coverage_window_idx ON fiscal_crawl_coverage (window_start, status);
CREATE INDEX IF NOT EXISTS fiscal_coverage_primary_idx ON fiscal_crawl_coverage (is_primary, status);

ALTER TABLE fiscal_articles ADD COLUMN IF NOT EXISTS work_nature text;
ALTER TABLE fiscal_articles ADD COLUMN IF NOT EXISTS review_status text NOT NULL DEFAULT 'none';
ALTER TABLE fiscal_articles ADD COLUMN IF NOT EXISTS review_reason text;
ALTER TABLE fiscal_articles ADD COLUMN IF NOT EXISTS classified_at timestamptz;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'fiscal_articles_work_nature_chk'
  ) THEN
    ALTER TABLE fiscal_articles ADD CONSTRAINT fiscal_articles_work_nature_chk
      CHECK (work_nature IS NULL OR work_nature IN
        ('日常监管','专项检查','调研','政策落实','制度建设','整改问责','工作部署','会议培训','理论学习','党建宣传','其他'));
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'fiscal_articles_review_chk'
  ) THEN
    ALTER TABLE fiscal_articles ADD CONSTRAINT fiscal_articles_review_chk
      CHECK (review_status IN ('none','queued','reviewed'));
  END IF;
END $$;
CREATE INDEX IF NOT EXISTS fiscal_articles_review_idx ON fiscal_articles (review_status) WHERE review_status = 'queued';

-- 首页「近期监管风向」需要一句业务含义，写在主类上，避免前端硬编码文案。
ALTER TABLE fiscal_categories ADD COLUMN IF NOT EXISTS meaning text;
UPDATE fiscal_categories SET meaning = v.meaning
FROM (VALUES
  ('central_budget','中央部门预算监管','对属地中央预算单位预算编制、执行、决算的审核监督'),
  ('local_fiscal','地方财政运行监管','对地方财政收支、库款保障与基层“三保”的运行监测'),
  ('local_debt','地方政府债务监管','对专项债券资金、隐性债务化解与债务风险的监管'),
  ('accounting_supervision','财会监督','对会计信息质量、会计师事务所与资产评估机构的监督'),
  ('fiscal_financial','财政金融监管','对国有金融资本、贴息与政府投资基金的监管'),
  ('policy_funds','重大财税政策及资金监管','对转移支付、国债资金等重大政策落实和资金使用的监管'),
  ('performance','预算绩效管理','对绩效目标、运行监控与评价结果应用的监管'),
  ('other_business','其他财政监管业务','不归属于上述七类的其他财政监管事项')
) AS v(code, name, meaning)
WHERE fiscal_categories.code = v.code;

ALTER TABLE fiscal_article_tags ADD COLUMN IF NOT EXISTS evidence_quotes jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE fiscal_article_tags ADD COLUMN IF NOT EXISTS confidence numeric(4,3);
ALTER TABLE fiscal_article_tags ADD COLUMN IF NOT EXISTS decided_by text;

-- 热点三分：业务热点（按主类）/ 政策专题 / 监管方法。专题标签先落一个固定归类，
-- 业务热点直接由 fiscal_categories 计算，三者不混在同一个排行里。
ALTER TABLE fiscal_tags ADD COLUMN IF NOT EXISTS hot_kind text;
UPDATE fiscal_tags SET hot_kind = 'policy' WHERE name IN ('地方政府债务及专项债','财政金融协同促内需','财政科学管理');
UPDATE fiscal_tags SET hot_kind = 'method' WHERE name IN ('AI 赋能监管','穿透式监管','监督协同');
UPDATE fiscal_tags SET hot_kind = 'business' WHERE hot_kind IS NULL AND tag_type IN ('topic','custom_topic');

ALTER TABLE fiscal_cases ADD COLUMN IF NOT EXISTS tier text NOT NULL DEFAULT 'practice';
ALTER TABLE fiscal_cases ADD COLUMN IF NOT EXISTS admission_reason text;
ALTER TABLE fiscal_cases ADD COLUMN IF NOT EXISTS quality_score numeric(4,3);
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fiscal_cases_tier_chk') THEN
    ALTER TABLE fiscal_cases ADD CONSTRAINT fiscal_cases_tier_chk
      CHECK (tier IN ('general','practice','innovation'));
  END IF;
END $$;
CREATE INDEX IF NOT EXISTS fiscal_cases_tier_idx ON fiscal_cases (tier, quality_score DESC NULLS LAST);

INSERT INTO fiscal_settings (key, value_json) VALUES
  ('coverage', '{"bureau_count":35,"supplement_sources":1,"window_days":90,"backfill_days":365,"timezone":"Asia/Shanghai"}'::jsonb)
ON CONFLICT (key) DO UPDATE SET value_json = fiscal_settings.value_json || EXCLUDED.value_json, updated_at = now();

INSERT INTO fiscal_settings (key, value_json) VALUES
  ('classification', '{"provider":"workbuddy+rule","prompt_version":"v2","confidence_threshold":0.65,"rule_version":"rule-v2","review_threshold":0.55}'::jsonb)
ON CONFLICT (key) DO UPDATE SET value_json = fiscal_settings.value_json || EXCLUDED.value_json, updated_at = now();
