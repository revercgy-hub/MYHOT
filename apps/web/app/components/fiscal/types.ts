// 财政监管业务画像：前端与 /api/fiscal/* 的数据契约 + 纯 UI/领域配置。
// 这里只放类型、接口形状、配色、时间范围、预设专题定义、计划单列市与固定文案；
// 任何统计数字、计数、列表条目都来自接口，不在本文件编造。
// 字段一律设为可选：接口缺字段 / 返回空 / 报错时，页面按真实空态与错误说明渲染，不兜底假数据。

export type ViewKey = "overview" | "bureau" | "topics" | "cases" | "articles" | "collection";

/** 实际数据覆盖窗口。from/to 为真实起止；expectedFrom 为期望的完整历史窗口起点。 */
export interface Coverage {
  from?: string | null;
  to?: string | null;
  expectedFrom?: string | null;
  expectedTo?: string | null;
  complete?: boolean;
  /** 数据最近入库时间（北京时间）。 */
  updatedAt?: string | null;
  generatedAt?: string | null;
  note?: string | null;
  /** 逐站覆盖举证：多少个机构的主栏目翻到了窗口起点。 */
  bureausCovered?: number | null;
  bureausTotal?: number | null;
  coverageRunAt?: string | null;
  evidenceLevel?: "backfill" | "inferred" | "none";
  incompleteBureaus?: Array<{ code: string; name: string; oldest: string | null; status: string }>;
}

export interface NamedKey { key: string; name: string; }
export interface Option { value: string; label: string; }
export interface BureauRef { code: string; name: string; short?: string; isPlanCity?: boolean; }

export interface Kpi {
  /** 已成功采集且有文章入库的局数（与分类进度无关）。 */
  collectedBureaus?: number | null;
  /** 已有有效业务动态的局数。 */
  profiledBureaus?: number | null;
  /** 已采集但尚无有效业务动态的局名，用于解释两个数字的差额。 */
  pendingBureaus?: string[];
  totalBureaus?: number | null;
  validArticles?: number | null;
  recent7d?: number | null;
  activeTopics?: number | null;
}

/** 热力矩阵聚焦口径（默认只展示重点局 × 重点主类；heat=all 展开全量）。 */
export interface HeatFocus {
  active?: boolean;
  shownBureaus?: number;
  totalBureaus?: number;
  shownCategories?: number;
  totalCategories?: number;
  rule?: string;
}

export type HeatState = "value" | "zero" | "uncovered" | "failed";
export interface HeatCell {
  bureau?: string;
  category?: string;
  state?: HeatState;
  count?: number | null;
  failReason?: string | null;
}
export interface HeatData {
  bureaus?: BureauRef[];
  categories?: NamedKey[];
  cells?: HeatCell[];
  max?: number | null;
}
export interface Hotspot {
  key?: string;
  name?: string;
  /** 业务 / 政策 / 监管方法：热点榜按这三类切换，不混排。 */
  kind?: "business" | "policy" | "method";
  /** 近 30 天涉及该专题的监管局数量（热点榜排序口径）。 */
  bureauCount?: number | null;
  /** 前 30 天涉及局数，用于计算环比。 */
  prevBureauCount?: number | null;
  /** 近 30 天该专题下的有效动态篇数。 */
  articles?: number | null;
  last30?: number | null;
  prev30?: number | null;
}
export interface TrendData {
  weeks?: string[];
  categories?: NamedKey[];
  /** 每个主类一条周序列，key 与主类 key 对应。 */
  series?: Record<string, number[]>;
}
/** 热点榜环比是否可比：上期没有已分类有效动态时必须标「不可比」，不得把 0 基数渲染成涨幅。 */
export interface HotspotComparison {
  available?: boolean;
  priorValidArticles?: number | null;
  priorWindow?: { from?: string; to?: string } | null;
  note?: string | null;
}

/** 月度演进矩阵：主类 × 自然月，气泡大小取该月篇数。 */
export interface MonthlyTrendData {
  months?: string[];
  /** 首尾非完整月（'YYYY-MM'），图中标注为浅色，避免把不完整月当拐点解读。 */
  partialMonths?: string[];
  /** 完全不在采集覆盖区间内的月份：折线断开、气泡标「缺失」，绝不当成 0 篇。 */
  missingMonths?: string[];
  categories?: NamedKey[];
  series?: Record<string, Array<number | null>>;
}

/** 近期监管风向：一条 = 一个有量级变化且能追到原文的业务线。 */
export interface WindVane {
  key?: string;
  name?: string;
  kind?: "business" | "policy" | "method";
  bureausRecent?: number | null;
  bureausPrior?: number | null;
  delta?: number | null;
  changePct?: number | null;
  articlesRecent?: number | null;
  meaning?: string | null;
  evidence?: Array<{ id?: string; title?: string; date?: string | null; url?: string }>;
}
export interface WindVaneResult {
  items?: WindVane[];
  comparable?: boolean;
  note?: string | null;
  recentWindow?: { start?: string; end?: string };
  priorWindow?: { start?: string; end?: string };
}
/** 监管局名片：只呈现该局的特色重点业务，不呈现采集状态/更新时间等运维元信息。 */
export interface BureauCard {
  code?: string;
  name?: string;
  short?: string;
  region?: string;
  /** 归纳所依据的已分类有效业务动态篇数（样本量，必须展示，避免以偏概全）。 */
  sampleSize?: number | null;
  focus?: Array<{ name?: string; count?: number | null }>;
  topics?: string[];
  highlight?: { title?: string; date?: string | null; url?: string | null } | null;
}
export interface CaseBrief {
  id?: string;
  title?: string;
  bureau?: string;
  bureauCode?: string;
  date?: string;
  category?: string;
  topics?: string[];
  originalUrl?: string;
}
export interface ArticleBrief {
  id?: string;
  title?: string;
  bureau?: string;
  bureauCode?: string;
  category?: string;
  topics?: string[];
  publishedAt?: string;
  collectedAt?: string;
  originalUrl?: string;
}

export interface OverviewData {
  coverage?: Coverage;
  kpi?: Kpi;
  categories?: NamedKey[];
  bureaus?: BureauRef[];
  heat?: HeatData;
  heatFocus?: HeatFocus;
  hotspots?: Hotspot[];
  /** 业务热点：按八个主类统计，与专题热点并列但分开切换。 */
  hotspotCategories?: Hotspot[];
  /** 近期监管风向：最多 3 条，每条带业务含义与支撑原文。 */
  windVanes?: WindVaneResult;
  hotspotComparison?: HotspotComparison;
  trend?: TrendData;
  trendMonthly?: MonthlyTrendData;
  featuredCases?: CaseBrief[];
  bureauCards?: BureauCard[];
}

export interface WeeklyTrend { weeks?: string[]; counts?: number[]; }
export interface NamedCount { key?: string; name?: string; count?: number | null; }
export interface WorkItem { title?: string; date?: string; url?: string | null; }
export interface Benchmark {
  code?: string;
  name?: string;
  total?: number | null;
  categories?: NamedCount[];
  /** 逐周篇数（与 profile.weeklyTrend.weeks 同序同长），仅任意对标局会返回。 */
  weekly?: number[];
  /** 高频专题（与 profile.topTopics 同口径），仅任意对标局会返回。 */
  topTopics?: NamedCount[];
}
export interface BureauProfile {
  code?: string;
  name?: string;
  categories?: NamedCount[];
  weeklyTrend?: WeeklyTrend;
  topTopics?: NamedCount[];
  recentWork?: WorkItem[];
  selectedCases?: CaseBrief[];
  latestArticles?: ArticleBrief[];
  benchmarks?: Benchmark[];
  /** 雷达对标局（任意一家监管局，由 URL 参数 compare 决定；缺省时后端给默认配对）。 */
  peer?: Benchmark | null;
}
export interface BureauData {
  coverage?: Coverage;
  bureaus?: BureauRef[];
  profile?: BureauProfile;
}

export interface TopicDef {
  id?: string;
  slug?: string;
  name?: string;
  preset?: boolean;
  keywords?: string[];
  logic?: "and" | "or";
  tags?: string[];
}
export interface TopicDetail {
  bureauCount?: number | null;
  weeklyTrend?: WeeklyTrend;
  /** 该专题实际生效的检索关键词（来自 fiscal_tags.rule_expr_json），与代表案例同一口径。 */
  keywords?: string[];
  relatedArticles?: ArticleBrief[];
  representativeCases?: CaseBrief[];
}
export interface TopicsData {
  coverage?: Coverage;
  topics?: TopicDef[];
  customTopics?: TopicDef[];
  activeSlug?: string | null;
  /** 当前生效专题（名称 + 真实关键词）；null 表示 URL 指定的专题不存在，此时 detail 也为空。 */
  active?: TopicDef | null;
  detail?: TopicDetail | null;
  /** 全国按周发布趋势（从总览移来的明细视图）。 */
  nationalWeekly?: TrendData;
}

export interface Insight {
  label?: string;
  text?: string;
  evidenceQuotes?: string[];
}
export interface FiscalCase extends CaseBrief {
  /** 三级准入：general 一般动态（不进案例库）/ practice 经验做法 / innovation 重点创新。 */
  tier?: "general" | "practice" | "innovation";
  admissionReason?: string | null;
  qualityScore?: number | null;
  /** 原文事实摘录；兼容 facts / factQuotes 两种命名。 */
  facts?: string[];
  factQuotes?: string[];
  insights?: Insight[];
  /** 接口若把归纳拆成独立字段也可展示。 */
  background?: string;
  approach?: string;
  innovation?: string;
  lessons?: string;
}
export interface FilterOptions {
  regions?: Option[];
  categories?: Option[];
  topics?: Option[];
  bureaus?: Option[];
}
export interface CasesData {
  coverage?: Coverage;
  cases?: FiscalCase[];
  filterOptions?: FilterOptions;
  total?: number | null;
  /** 精确定位模式：接口按 id 返回单条案例，前端置顶并高亮。 */
  focus?: string | null;
  tierCounts?: Record<string, number> | null;
}

export interface FiscalArticle extends ArticleBrief {
  cleanText?: string;
  body?: string;
  aiSummary?: string;
  sourceUrls?: string[];
}
export interface ArticlesData {
  page?: number;
  limit?: number;
  coverage?: Coverage;
  articles?: FiscalArticle[];
  filterOptions?: FilterOptions;
  total?: number | null;
  /** 精确定位模式：接口按 id 返回单条案例，前端置顶并高亮。 */
  focus?: string | null;
  tierCounts?: Record<string, number> | null;
  sort?: string | null;
}

export type SiteStatus = "ok" | "warning" | "failed" | "uncovered";
export interface SiteHealth {
  code?: string;
  name?: string;
  columns?: number | null;
  lastSuccessAt?: string | null;
  articles90d?: number | null;
  status?: SiteStatus;
  failReason?: string | null;
  /** 主栏目覆盖状态：complete 已翻到窗口起点 / partial 未到 / failed / uncovered 无记录。 */
  coverageStatus?: string;
  coverageOldest?: string | null;
  coverageRunAt?: string | null;
  coverageErrors?: number | null;
  coverageEvidence?: string | null;
  columnList?: Array<{ name?: string; status?: string; pages?: number; items?: number; oldest?: string | null }>;
}
export interface CollectionStats {
  targetSites?: number | null;
  recentlySucceeded?: number | null;
  pendingClassify?: number | null;
  failedTasks?: number | null;
  reviewQueue?: number | null;
  excludedArticles?: number | null;
  validArticles?: number | null;
  coverageComplete?: number | null;
  coverageColumns?: number | null;
}
export interface CollectionData {
  coverage?: Coverage;
  stats?: CollectionStats;
  sites?: SiteHealth[];
}

export interface AuthInfo { loggedIn: boolean; csrf: string | null; }
export interface ApiErrorInfo { status: number; message: string; }

/** URL 驱动的状态构造：所有可分享的筛选、视图、下钻都经它生成链接。 */
export interface FiscalNav {
  view: ViewKey;
  params: Record<string, string>;
  /** 在当前查询串上应用覆盖（null/undefined 删除该键），返回 /fiscal?... */
  href: (overrides: Record<string, string | null | undefined>) => string;
  /** 切换视图并清除视图内临时筛选（保留全局时间范围）。 */
  viewHref: (view: ViewKey) => string;
}
/** 传给每个视图的公共上下文。 */
export interface ViewCtx {
  nav: FiscalNav;
  coverage: Coverage | null;
  error: ApiErrorInfo | null;
  auth: AuthInfo;
  csrf: string | null;
  revalidate: () => void;
}

/** 各视图响应类型，仅用于把 loader 的 unknown 安全地断言给视图组件。 */
export interface FiscalDataMap {
  overview: OverviewData;
  bureau: BureauData;
  topics: TopicsData;
  cases: CasesData;
  articles: ArticlesData;
  collection: CollectionData;
}

// ---------------------------------------------------------------------------
// 纯 UI / 领域配置（不含任何统计值）
// ---------------------------------------------------------------------------

export const VIEWS: Array<{ key: ViewKey; label: string }> = [
  { key: "overview", label: "全国总览" },
  { key: "bureau", label: "单局画像" },
  { key: "topics", label: "专题追踪" },
  { key: "cases", label: "特色案例" },
  { key: "articles", label: "动态信息库" },
  { key: "collection", label: "采集管理" },
];

export const VIEW_LABEL: Record<ViewKey, string> = {
  overview: "全国总览",
  bureau: "单局画像",
  topics: "专题追踪",
  cases: "特色案例",
  articles: "动态信息库",
  collection: "采集管理",
};

export const DEFAULT_VIEW: ViewKey = "overview";
export const DEFAULT_RANGE = "90";
export const DEFAULT_BUREAU = "xiamen";

export const RANGE_OPTIONS: Array<{ key: string; label: string }> = [
  { key: "30", label: "近 30 天" },
  { key: "90", label: "近 90 天" },
  { key: "180", label: "近 180 天" },
  { key: "365", label: "近 365 天" },
  { key: "custom", label: "自定义" },
];

/** 8 类主业务的叠加配色（语义 token，深浅主题自适应）；超出 8 类时循环取用。 */
export const CATEGORY_PALETTE: string[] = [
  "var(--accent)",
  "var(--ok)",
  "var(--amber)",
  "var(--hot)",
  "var(--note)",
  "var(--rank-1)",
  "var(--rank-2)",
  "var(--rank-3)",
];

export function categoryColor(i: number): string {
  return CATEGORY_PALETTE[i % CATEGORY_PALETTE.length]!;
}

/** 8 大主类的固定顺序（与 taxonomy.json 的 id 一致），用于让同一主类在各图里始终同色。 */
export const CATEGORY_ORDER: string[] = [
  "central_budget",
  "local_fiscal",
  "local_debt",
  "accounting_supervision",
  "fiscal_financial",
  "policy_funds",
  "performance",
  "other_business",
];

/** 按主类 code 取固定配色；未知 code 落到最后一个色位，不参与排序推断。 */
export function categoryColorOf(code: string | undefined): string {
  const i = CATEGORY_ORDER.indexOf(String(code ?? ""));
  return categoryColor(i < 0 ? CATEGORY_ORDER.length - 1 : i);
}

/** 4 个预设专题定义（名称/关键词/逻辑是配置，统计数据一律来自接口）。 */
export const PRESET_TOPICS: TopicDef[] = [
  { id: "acc", slug: "acc", name: "财会监督", preset: true, keywords: ["财会监督", "会计监督", "财务监督"], logic: "or", tags: [] },
  { id: "debt", slug: "debt", name: "地方政府债务及专项债", preset: true, keywords: ["地方政府债务", "专项债", "隐性债务"], logic: "or", tags: [] },
  { id: "fin", slug: "fin", name: "财政金融协同促内需", preset: true, keywords: ["财政金融协同", "促内需", "扩大内需"], logic: "or", tags: [] },
  { id: "ai", slug: "ai", name: "AI 赋能监管", preset: true, keywords: ["人工智能", "AI", "智能监管"], logic: "or", tags: [] },
];

/** 计划单列市对标对象；对比数据（总量、结构）来自接口 profile.benchmarks。 */
/** code 必须与 fiscal_sources.bureau_code 一致（项目用全称，不是两字母缩写）。 */
export const PLAN_CITIES: BureauRef[] = [
  { code: "xiamen", name: "厦门", isPlanCity: true },
  { code: "shenzhen", name: "深圳", isPlanCity: true },
  { code: "qingdao", name: "青岛", isPlanCity: true },
  { code: "ningbo", name: "宁波", isPlanCity: true },
  { code: "dalian", name: "大连", isPlanCity: true },
];

/** 对标面板底部客观解读声明（按要求固定文案；该面板只呈现总量与结构占比，不引入任何评价性措辞）。 */
export const BENCHMARK_DISCLAIMER = "公开文章数量仅反映各监管局公开宣传与业务关注度，不代表实际监管工作量或履职质量";

/**
 * 单局雷达图的 6 个轴（固定顺序，顺时针：顶部起）。
 * key 必须与 fiscal_articles 主类 code 一致；只取 6 个核心主类，
 * 「重大财税政策及资金监管」「其他财政监管业务」两类不进雷达，改由环形图与表格呈现。
 */
export const RADAR_AXES: Array<{ code: string; label: string }> = [
  { code: "accounting_supervision", label: "财会监督" },
  { code: "local_debt", label: "政府债务" },
  { code: "fiscal_financial", label: "财政金融" },
  { code: "local_fiscal", label: "财政运行" },
  { code: "performance", label: "绩效管理" },
  { code: "central_budget", label: "预算监管" },
];

/**
 * 热点榜状态标签的判定阈值（纯展示规则，不是统计数据）。
 * 依据「近 30 天涉及局数」及其「相对前 30 天的变化」共同判定，避免小基数产生虚高涨幅。
 * - 持续热点：涉及 ≥ MIN_BUREAUS 局且环比变化在 ±STABLE_PCT 内
 * - 快速升温：涉及 ≥ MIN_BUREAUS 局且环比 > +STABLE_PCT
 * - 新兴热点：涉及局数不足 MIN_BUREAUS 但环比 > +SURGE_PCT（基数小、增长快）
 * - 有所回落：环比 < -STABLE_PCT
 */
export const HOTSPOT_RULE = { MIN_BUREAUS: 8, STABLE_PCT: 10, SURGE_PCT: 30 } as const;

/** 特色案例「AI 归纳提炼」四段的标准标签，用于把独立字段补成洞察条目。 */
export const INSIGHT_LABELS: Array<{ key: "background" | "approach" | "innovation" | "lessons"; label: string }> = [
  { key: "background", label: "背景问题" },
  { key: "approach", label: "核心做法" },
  { key: "innovation", label: "创新点" },
  { key: "lessons", label: "可借鉴经验" },
];

// ---------------------------------------------------------------------------
// 管理动作 / 写接口端点（集中定义，便于与后端联调时统一调整）
// ---------------------------------------------------------------------------

export type ManageActionKey = "recollect" | "incremental" | "retryFailed" | "reclassify" | "backup";
export const MANAGE_GLOBAL: Array<{ key: ManageActionKey; label: string; endpoint: string }> = [
  { key: "incremental", label: "全量增量更新", endpoint: "/api/fiscal/collection/incremental" },
  { key: "retryFailed", label: "失败重试", endpoint: "/api/fiscal/collection/retry-failed" },
  { key: "reclassify", label: "重新分类", endpoint: "/api/fiscal/collection/reclassify" },
  { key: "backup", label: "备份", endpoint: "/api/fiscal/collection/backup" },
];
export const RECOLLECT_ENDPOINT = (code: string) => `/api/fiscal/collection/sites/${encodeURIComponent(code)}/recollect`;
export const SAVE_TOPIC_ENDPOINT = "/api/fiscal/topics";
export const CLASSIFY_ENDPOINT = (id: string) => `/api/fiscal/articles/${encodeURIComponent(id)}/classify`;
