-- Fiscal supervision business profile module (taskbook 2026-11 §5.2).
-- Prefix fiscal_* is deliberate: the existing public schema already owns sources/articles/cases/tags/settings.
-- This module never writes to publications, analyses, or the selected/editorial pipeline.
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TABLE fiscal_sources (
  bureau_code       text PRIMARY KEY,
  bureau_name       text NOT NULL,
  region_group      text NOT NULL,
  base_url          text NOT NULL,
  list_urls_json    jsonb NOT NULL DEFAULT '[]'::jsonb,
  parser_type       text NOT NULL DEFAULT 'mof_index_v1',
  date_selector     text,
  content_selector  text NOT NULL DEFAULT '.my_doccontent',
  enabled           boolean NOT NULL DEFAULT true,
  is_supplement     boolean NOT NULL DEFAULT false,
  declared_pages    integer,
  last_success_at   timestamptz,
  last_error        text,
  status            text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','ok','partial','failed','disabled')),
  notes             text NOT NULL DEFAULT '',
  created_at        timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX fiscal_sources_status_idx ON fiscal_sources (status, enabled);

CREATE TABLE fiscal_categories (
  id             smallint PRIMARY KEY,
  code           text NOT NULL UNIQUE,
  name           text NOT NULL UNIQUE,
  sort_order     smallint NOT NULL,
  keywords_json  jsonb NOT NULL DEFAULT '[]'::jsonb
);
INSERT INTO fiscal_categories (id, code, name, sort_order, keywords_json) VALUES
  (1, 'central_budget',        '中央部门预算监管',       1, '["预算编制","执行监控","决算审核","国有资产","过紧日子"]'::jsonb),
  (2, 'local_fiscal',          '地方财政运行监管',       2, '["三保","财政收支","收入质量","库款保障","财政运行监测"]'::jsonb),
  (3, 'local_debt',            '地方政府债务监管',       3, '["专项债券","隐性债务","化债","债务资产管理","风险预警"]'::jsonb),
  (4, 'accounting_supervision','财会监督',               4, '["会计信息质量","会计师事务所","资产评估","财经纪律","代理记账"]'::jsonb),
  (5, 'fiscal_financial',      '财政金融监管',           5, '["金融企业监管","财政贴息","政府投资基金","财政金融协同促内需"]'::jsonb),
  (6, 'policy_funds',          '重大财税政策及资金监管', 6, '["转移支付","超长期特别国债","税收优惠","重大项目资金","直达资金"]'::jsonb),
  (7, 'performance',           '预算绩效管理',           7, '["绩效评价","绩效目标审核","绩效运行监控","评价结果应用"]'::jsonb),
  (8, 'other_business',        '其他财政监管业务',       8, '["国有资本收益","综合调研","财政科学管理","综合业务动态"]'::jsonb)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE fiscal_tags (
  id              bigserial PRIMARY KEY,
  tag_type        text NOT NULL CHECK (tag_type IN ('secondary','topic','custom_topic')),
  name            text NOT NULL,
  rule_expr_json  jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_preset       boolean NOT NULL DEFAULT false,
  created_by      text,
  created_at      timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tag_type, name)
);
INSERT INTO fiscal_tags (tag_type, name, rule_expr_json, is_preset) VALUES
  ('topic','财会监督','{"any":["会计信息质量","会计师事务所","资产评估","财经纪律","财会监督专项行动"]}',true),
  ('topic','地方政府债务及专项债','{"any":["专项债券","隐性债务","化债","债务风险","借用管还","全链条监管"]}',true),
  ('topic','财政金融协同促内需','{"any":["财政金融协同","贴息","政府投资基金","政策性金融","金融企业监管","扩内需"]}',true),
  ('topic','AI 赋能监管','{"any":["人工智能","大模型","数字化监管","穿透式监控","大数据比对","智能预警"]}',true),
  ('topic','财政科学管理','{"any":["财政科学管理","零基预算","试点","科学管理"]}',true),
  ('topic','穿透式监管','{"any":["穿透式","穿透监管","全链条"]}',true),
  ('secondary','整改问责','{"any":["整改","问责","通报","追责","闭环"]}',false),
  ('topic','监督协同','{"any":["联合监管","协同监管","监督联动","会同"]}',true)
ON CONFLICT (tag_type, name) DO NOTHING;

CREATE TABLE fiscal_articles (
  id                    text PRIMARY KEY,
  canonical_url         text NOT NULL UNIQUE,
  source_article_id     text,
  bureau_code           text NOT NULL REFERENCES fiscal_sources(bureau_code),
  title                 text NOT NULL,
  title_norm            text NOT NULL,
  publish_date          date,
  published_at          timestamptz,
  crawled_at            timestamptz NOT NULL DEFAULT now(),
  column_name           text,
  content_text          text NOT NULL DEFAULT '',
  content_hash          text,
  body_len              integer NOT NULL DEFAULT 0,
  primary_category_id   smallint REFERENCES fiscal_categories(id),
  is_business_valid     boolean,
  ai_summary            text,
  work_stage            text CHECK (work_stage IN ('部署启动','检查调研','整改问责','制度机制','成效总结','其他')),
  confidence            numeric(4,3),
  manual_override       boolean NOT NULL DEFAULT false,
  model_version         text,
  prompt_version        text,
  classification_status text NOT NULL DEFAULT 'pending' CHECK (classification_status IN ('pending','done','failed','excluded')),
  evidence_quotes_json  jsonb NOT NULL DEFAULT '[]'::jsonb,
  rule_hints_json       jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_case_candidate     boolean NOT NULL DEFAULT false,
  search_text           text GENERATED ALWAYS AS (title || ' ' || left(coalesce(content_text,''), 30000) || ' ' || coalesce(ai_summary,'')) STORED,
  created_at            timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX fiscal_articles_bureau_date_idx ON fiscal_articles (bureau_code, publish_date DESC);
CREATE INDEX fiscal_articles_category_idx ON fiscal_articles (primary_category_id, publish_date DESC) WHERE is_business_valid = true;
CREATE INDEX fiscal_articles_status_idx ON fiscal_articles (classification_status, crawled_at);
CREATE INDEX fiscal_articles_dedup_idx ON fiscal_articles (bureau_code, title_norm, publish_date);
CREATE INDEX fiscal_articles_hash_idx ON fiscal_articles (content_hash) WHERE content_hash IS NOT NULL;
CREATE INDEX fiscal_articles_search_trgm_idx ON fiscal_articles USING gin (search_text gin_trgm_ops);
CREATE INDEX fiscal_articles_title_trgm_idx ON fiscal_articles USING gin (title gin_trgm_ops);

-- Compatibility view for the taskbook's articles_fts contract. PostgreSQL uses a
-- trigram GIN index above instead of SQLite FTS5; query via ILIKE / similarity().
CREATE VIEW fiscal_article_fts AS
  SELECT id AS article_id, title, content_text, ai_summary, search_text FROM fiscal_articles;

CREATE TABLE fiscal_article_sources (
  id            bigserial PRIMARY KEY,
  article_id    text NOT NULL REFERENCES fiscal_articles(id) ON DELETE CASCADE,
  source_id     text NOT NULL REFERENCES fiscal_sources(bureau_code),
  raw_url       text NOT NULL UNIQUE,
  column_name   text,
  published_at  timestamptz,
  crawled_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX fiscal_article_sources_article_idx ON fiscal_article_sources (article_id);

CREATE TABLE fiscal_article_tags (
  article_id  text NOT NULL REFERENCES fiscal_articles(id) ON DELETE CASCADE,
  tag_id      bigint NOT NULL REFERENCES fiscal_tags(id) ON DELETE CASCADE,
  source      text NOT NULL CHECK (source IN ('rule','ai','manual')),
  PRIMARY KEY (article_id, tag_id, source)
);
CREATE INDEX fiscal_article_tags_tag_idx ON fiscal_article_tags (tag_id, article_id);

CREATE TABLE fiscal_cases (
  id                     bigserial PRIMARY KEY,
  article_id             text NOT NULL UNIQUE REFERENCES fiscal_articles(id) ON DELETE CASCADE,
  background             text,
  core_practices         text,
  innovation_points_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  reference_value        text,
  evidence_quotes_json   jsonb NOT NULL DEFAULT '[]'::jsonb,
  confidence             numeric(4,3),
  is_featured            boolean NOT NULL DEFAULT false,
  manual_override        boolean NOT NULL DEFAULT false,
  starred_by             text,
  created_at             timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX fiscal_cases_featured_idx ON fiscal_cases (is_featured, created_at DESC);

CREATE TABLE fiscal_crawl_runs (
  id             bigserial PRIMARY KEY,
  trigger_type   text NOT NULL CHECK (trigger_type IN ('cron','manual','backfill')),
  started_at     timestamptz NOT NULL DEFAULT now(),
  finished_at    timestamptz,
  window_start   date,
  window_end     date,
  total_sites    integer NOT NULL DEFAULT 0,
  success_sites  integer NOT NULL DEFAULT 0,
  new_articles   integer NOT NULL DEFAULT 0,
  status         text NOT NULL DEFAULT 'running' CHECK (status IN ('running','ok','partial','failed')),
  detail_json    jsonb NOT NULL DEFAULT '{}'::jsonb
);

CREATE TABLE fiscal_crawl_errors (
  id           bigserial PRIMARY KEY,
  run_id       bigint REFERENCES fiscal_crawl_runs(id) ON DELETE CASCADE,
  source_id    text,
  url          text,
  error_type   text NOT NULL,
  http_status  integer,
  message      text,
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX fiscal_crawl_errors_run_idx ON fiscal_crawl_errors (run_id, created_at);

CREATE TABLE fiscal_classification_jobs (
  id           bigserial PRIMARY KEY,
  article_id   text NOT NULL UNIQUE REFERENCES fiscal_articles(id) ON DELETE CASCADE,
  status       text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','running','done','failed')),
  retry_count  smallint NOT NULL DEFAULT 0,
  model_name   text,
  shard_id     text,
  error_msg    text,
  updated_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX fiscal_class_jobs_status_idx ON fiscal_classification_jobs (status, updated_at);

CREATE TABLE fiscal_custom_topics (
  id            bigserial PRIMARY KEY,
  name          text NOT NULL UNIQUE,
  keywords_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  tag_ids_json  jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_by    text,
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE fiscal_profiles (
  bureau_code   text NOT NULL REFERENCES fiscal_sources(bureau_code),
  window_start  date NOT NULL,
  window_end    date NOT NULL,
  profile_json  jsonb NOT NULL,
  generated_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (bureau_code, window_start, window_end)
);

CREATE TABLE fiscal_favorites (
  user_id      text NOT NULL,
  target_type  text NOT NULL CHECK (target_type IN ('article','case')),
  target_id    text NOT NULL,
  created_at   timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, target_type, target_id)
);

CREATE TABLE fiscal_settings (
  key         text PRIMARY KEY,
  value_json  jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at  timestamptz NOT NULL DEFAULT now()
);
INSERT INTO fiscal_settings (key, value_json) VALUES
  ('classification', '{"provider":"workbuddy","automation":"09:15","prompt_version":"v1","confidence_threshold":0.65,"shard_size":25}'::jsonb),
  ('coverage', '{"bureau_count":35,"supplement_sources":1,"window_days":90,"timezone":"Asia/Shanghai"}'::jsonb)
ON CONFLICT (key) DO NOTHING;
