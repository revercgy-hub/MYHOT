// Fiscal supervision business profile: read-only SQL over the fiscal_* tables (migration 0040).
// Nothing here writes, publishes, analyses, or calls a model. Every statistic counts only
// is_business_valid = true, non-excluded articles; main-category shares are mutually exclusive
// (the denominator is classified valid articles). Windows are Asia/Shanghai calendar dates.
import { addDays, beijingDate, isValidDate, isoWeekLabel } from "@aihot/contracts/time";
import { sql } from "../db.ts";

// --- shared window / coverage ----------------------------------------------

export interface WindowParams {
  days?: number;
  start_date?: string;
  end_date?: string;
}

export interface FiscalWindow {
  start: string;
  end: string;
}

export interface CoverageConfig {
  bureauCount: number;
  supplementSources: number;
  windowDays: number;
  backfillDays: number;
  timezone: string;
}

/** Describes the requested window and the data that actually exists inside it. */
export interface Coverage {
  windowStart: string;
  windowEnd: string;
  dataStart: string | null;
  dataEnd: string | null;
  /** AI 分类已完成的数据范围；与采集覆盖范围分开，避免把「未标注」误报成「未采集」。 */
  classifiedStart: string | null;
  classifiedEnd: string | null;
  complete: boolean;
  note: string;
  /** 逐站覆盖举证：多少个机构的主栏目的确翻到了窗口起点（来自 fiscal_crawl_coverage）。 */
  bureausCovered: number;
  bureausTotal: number;
  /** 最近一次覆盖作业时间（Asia/Shanghai，YYYY-MM-DD HH:mm）。 */
  coverageRunAt: string | null;
  /** 数据最近一次入库时间（Asia/Shanghai），用于「更新于」而不是页面生成时间。 */
  dataUpdatedAt: string | null;
  /** 没有翻到窗口起点的机构（用于数据质量面板逐条列出）。 */
  incompleteBureaus: Array<{ code: string; name: string; oldest: string | null; status: string }>;
  /** backfill=有补采举证；inferred=只有文章日期推断；none=无任何覆盖记录。 */
  evidenceLevel: "backfill" | "inferred" | "none";
}

export interface FiscalCtx {
  window: FiscalWindow;
  coverage: Coverage;
  config: CoverageConfig;
}

// Fresh fragments per call (matching the repo's condition-builder style). Alias `a` is fiscal_articles.
function valid() {
  return sql`a.is_business_valid IS TRUE AND a.classification_status <> 'excluded'`;
}
function classified() {
  return sql`${valid()} AND a.primary_category_id IS NOT NULL`;
}

function escapeLike(s: string): string {
  return s.replace(/[\\%_]/g, (m) => `\\${m}`);
}

/** Monday of the ISO week containing a YYYY-MM-DD date. */
function weekMonday(date: string): string {
  const dow = (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7;
  return addDays(date, -dow);
}

/** Every ISO week whose Monday..Sunday window overlaps [start, end]. */
export function weeksInWindow(start: string, end: string): string[] {
  const out: string[] = [];
  let monday = weekMonday(start);
  for (let i = 0; monday <= end && i < 600; i += 1) {
    out.push(isoWeekLabel(monday));
    monday = addDays(monday, 7);
  }
  return out;
}

export async function loadCoverageConfig(): Promise<CoverageConfig> {
  const rows = await sql<{ value_json: Record<string, unknown> }[]>`
    SELECT value_json FROM fiscal_settings WHERE key = 'coverage'`;
  const v = rows[0]?.value_json ?? {};
  return {
    bureauCount: Number(v.bureau_count ?? 35),
    supplementSources: Number(v.supplement_sources ?? 1),
    windowDays: Number(v.window_days ?? 90),
    backfillDays: Number(v.backfill_days ?? 365),
    timezone: String(v.timezone ?? "Asia/Shanghai"),
  };
}

function resolveWindow(p: WindowParams, config: CoverageConfig, today: string): FiscalWindow {
  if (p.start_date !== undefined || p.end_date !== undefined) {
    const end = p.end_date ?? today;
    const start = p.start_date ?? addDays(end, -(config.windowDays - 1));
    if (!isValidDate(start) || !isValidDate(end) || start > end) throw new Error("invalid date window");
    return { start, end };
  }
  const days = Math.min(Math.max(Math.trunc(p.days ?? config.windowDays), 1), 3650);
  return { start: addDays(today, -(days - 1)), end: today };
}

/** 把 timestamptz 统一格式化成北京时间字符串，避免页面出现 UTC 时间（第二轮整改 14）。 */
export function beijingStamp(v: string | Date | null | undefined): string | null {
  if (!v) return null;
  const t = typeof v === "string" ? new Date(v) : v;
  if (Number.isNaN(t.getTime())) return null;
  return new Date(t.getTime() + 8 * 3600 * 1000).toISOString().slice(0, 16).replace("T", " ");
}

async function loadCoverage(window: FiscalWindow, config: CoverageConfig): Promise<Coverage> {
  // 采集覆盖范围取全部 fiscal_articles（含待标注、已排除），AI 分类范围单独统计。
  // 未标注文章不是「没采集」，不能在 coverage 里显示成数据缺口。
  const [rows, covRows] = await Promise.all([
    sql<{
      data_start: string | null; data_end: string | null;
      classified_start: string | null; classified_end: string | null;
      pending_count: number | string | null; crawled_max: string | null;
    }[]>`
      SELECT min(a.publish_date)::text AS data_start,
             max(a.publish_date)::text AS data_end,
             min(a.publish_date) FILTER (WHERE a.classification_status = 'done')::text AS classified_start,
             max(a.publish_date) FILTER (WHERE a.classification_status = 'done')::text AS classified_end,
             count(*) FILTER (WHERE a.classification_status = 'pending') AS pending_count,
             max(a.crawled_at)::text AS crawled_max
      FROM fiscal_articles a
      WHERE a.publish_date BETWEEN ${window.start} AND ${window.end}`,
    // 逐站覆盖举证：每个机构每个栏目取「窗口起点不晚于本次请求窗口」的最近一次作业记录。
    sql<{
      bureau_code: string; bureau_name: string | null; column_name: string;
      is_primary: boolean; status: string; oldest: string | null; run_at: string; end_reason: string | null;
    }[]>`
      WITH latest AS (
        SELECT DISTINCT ON (bureau_code, column_name)
          bureau_code, column_name, is_primary, status, oldest_date, run_at, end_reason
        FROM fiscal_crawl_coverage
        WHERE window_start <= ${window.start}
        ORDER BY bureau_code, column_name, run_at DESC
      )
      SELECT l.bureau_code, s.bureau_name, l.column_name, l.is_primary, l.status,
             l.oldest_date::text AS oldest, l.run_at, l.end_reason
      FROM latest l LEFT JOIN fiscal_sources s ON s.bureau_code = l.bureau_code
      ORDER BY l.bureau_code, l.column_name`,
  ]);

  const dataStart = rows[0]?.data_start ?? null;
  const dataEnd = rows[0]?.data_end ?? null;
  const classifiedStart = rows[0]?.classified_start ?? null;
  const classifiedEnd = rows[0]?.classified_end ?? null;

  const primary = covRows.filter((r) => r.is_primary);
  const covered = primary.filter((r) => r.status === "complete");
  const incompleteBureaus = primary
    .filter((r) => r.status !== "complete")
    .map((r) => ({ code: r.bureau_code, name: r.bureau_name ?? r.bureau_code, oldest: r.oldest, status: r.status }));
  const coverageRunAt = covRows.length
    ? beijingStamp(covRows.reduce((m, r) => (r.run_at > m ? r.run_at : m), covRows[0]!.run_at))
    : null;
  const bureausCovered = covered.length;
  const bureausTotal = config.bureauCount;
  const evidenceLevel: Coverage["evidenceLevel"] = covRows.length === 0 ? "none" : covered.length > 0 ? "backfill" : "inferred";
  const complete = bureausCovered >= bureausTotal && dataStart !== null && dataStart <= window.start;

  const pendingCount = Number(rows[0]?.pending_count ?? 0);
  const classifyNote = classifiedStart
    ? pendingCount > 0
      ? ` 已完成分类的数据起止 ${classifiedStart} ~ ${classifiedEnd}，其余 ${pendingCount} 篇待分类，统计时不计入。`
      : ` 该窗口内文章已完成分类（${classifiedStart} ~ ${classifiedEnd}）。`
    : pendingCount > 0
      ? ` 该窗口 ${pendingCount} 篇尚未分类，统计为空态而非零值。`
      : " 该窗口暂无已完成分类的文章，统计为空态而非零值。";

  let note: string;
  if (evidenceLevel === "none") {
    note = dataStart === null
      ? "该窗口内没有采集数据，返回真实空态（统计数字均为 SQL 实际值，未覆盖/失败不会补 0）。"
      : `尚无逐站覆盖作业记录：当前只能按文章日期推断数据区间（${dataStart} ~ ${dataEnd}），不能宣称已完整采集 ${window.start} ~ ${window.end}。`;
  } else if (complete) {
    note = `逐站覆盖举证：${bureausCovered}/${bureausTotal} 家主栏目已翻到窗口起点 ${window.start}（采集作业 ${coverageRunAt}）；窗口内实际文章 ${dataStart} ~ ${dataEnd}。`;
  } else {
    const names = incompleteBureaus.slice(0, 6).map((b) => b.name.replace(/^财政部/, "")).join("、");
    note = `覆盖未完整：${bureausCovered}/${bureausTotal} 家主栏目已翻到窗口起点 ${window.start}`
      + (incompleteBureaus.length ? `；未到起点：${names}${incompleteBureaus.length > 6 ? ` 等 ${incompleteBureaus.length} 家` : ""}` : "")
      + (dataStart ? `。窗口内实际文章 ${dataStart} ~ ${dataEnd}` : "。该窗口内没有文章")
      + "。缺失区间不补 0，趋势图按缺失断开。";
  }
  return {
    windowStart: window.start, windowEnd: window.end, dataStart, dataEnd,
    classifiedStart, classifiedEnd, complete, note: note + classifyNote,
    bureausCovered, bureausTotal, coverageRunAt, dataUpdatedAt: beijingStamp(rows[0]?.crawled_max ?? null),
    incompleteBureaus, evidenceLevel,
  };
}

/** Resolve a request's window + coverage once, then share it across the dashboard's queries. */
export async function prepareFiscalCtx(p: WindowParams): Promise<FiscalCtx> {
  const config = await loadCoverageConfig();
  const window = resolveWindow(p, config, beijingDate(new Date()));
  const coverage = await loadCoverage(window, config);
  return { window, coverage, config };
}

// --- taxonomy ---------------------------------------------------------------

export interface FiscalCategory {
  id: number;
  code: string;
  name: string;
  sort_order: number;
  meaning?: string | null;
}

export async function loadCategories(): Promise<FiscalCategory[]> {
  return sql<FiscalCategory[]>`SELECT id, code, name, sort_order, meaning FROM fiscal_categories ORDER BY sort_order`;
}

// --- overview KPI -----------------------------------------------------------

export interface OverviewKpi {
  /** 已成功采集且有文章入库的监管局数（与 AI 分类进度无关）。 */
  coveredBureaus: number;
  /** 已有有效业务动态的局数；未分类 / 全部被排除的局不在此列。 */
  profiledBureaus: number;
  /** 已采集但尚无有效业务动态的局名，用于向读者解释两个数字的差额。 */
  pendingBureaus: string[];
  bureauTarget: number;
  validArticles: number;
  newLast7Days: number;
  activeTopics: number;
}

export async function loadOverviewKpi(ctx: FiscalCtx): Promise<OverviewKpi> {
  const today = beijingDate(new Date());
  const last7 = addDays(today, -6);
  const [coveredRows, profiledRows, pendingRows, kpiRows, topicRows] = await Promise.all([
    // 采集覆盖：站点状态 ok/partial 且确实有文章入库。不能用「有有效业务文章」代替，
    // 否则标注积压会把已采集成功的局误报成「未采集」。
    sql<{ n: number }[]>`
      SELECT count(DISTINCT s.bureau_code)::int AS n
      FROM fiscal_sources s
      WHERE s.is_supplement = false AND s.status IN ('ok','partial')
        AND EXISTS (SELECT 1 FROM fiscal_articles a WHERE a.bureau_code = s.bureau_code)`,
    sql<{ n: number }[]>`
      SELECT count(DISTINCT a.bureau_code)::int AS n
      FROM fiscal_articles a
      JOIN fiscal_sources s ON s.bureau_code = a.bureau_code AND s.is_supplement = false
      WHERE ${valid()}`,
    sql<{ bureau_name: string }[]>`
      SELECT s.bureau_name FROM fiscal_sources s
      WHERE s.is_supplement = false AND s.status IN ('ok','partial')
        AND NOT EXISTS (
          SELECT 1 FROM fiscal_articles a
          WHERE a.bureau_code = s.bureau_code AND ${valid()}
        )
      ORDER BY s.bureau_code`,
    sql<{ valid: number; new7: number }[]>`
      SELECT count(*)::int AS valid,
             (count(*) FILTER (WHERE a.publish_date BETWEEN ${last7} AND ${today}))::int AS new7
      FROM fiscal_articles a
      WHERE ${valid()} AND a.publish_date BETWEEN ${ctx.window.start} AND ${ctx.window.end}`,
    sql<{ n: number }[]>`
      SELECT count(DISTINCT at.tag_id)::int AS n
      FROM fiscal_article_tags at
      JOIN fiscal_tags t ON t.id = at.tag_id AND t.tag_type IN ('topic','custom_topic')
      JOIN fiscal_articles a ON a.id = at.article_id AND ${valid()}
      WHERE a.publish_date BETWEEN ${ctx.window.start} AND ${ctx.window.end}`,
  ]);
  const k = kpiRows[0];
  return {
    coveredBureaus: Number(coveredRows[0]?.n ?? 0),
    profiledBureaus: Number(profiledRows[0]?.n ?? 0),
    pendingBureaus: pendingRows.map((r) => r.bureau_name),
    bureauTarget: ctx.config.bureauCount,
    validArticles: Number(k?.valid ?? 0),
    newLast7Days: Number(k?.new7 ?? 0),
    activeTopics: Number(topicRows[0]?.n ?? 0),
  };
}

// --- 36 x 8 heatmap (four states) -------------------------------------------

export type HeatState = "value" | "zero" | "uncovered" | "failed";

export interface HeatBureau {
  bureau_code: string;
  bureau_name: string;
  region_group: string;
  status: string;
  is_supplement: boolean;
}

export interface HeatCell {
  bureau_code: string;
  category_id: number;
  state: HeatState;
  /** null for uncovered/failed: those states must NEVER be reported as 0. */
  count: number | null;
}

export interface Heatmap {
  bureaus: HeatBureau[];
  categories: FiscalCategory[];
  cells: HeatCell[];
  stateCounts: Record<HeatState, number>;
  coverage: Coverage;
}

export async function loadHeatmap(ctx: FiscalCtx): Promise<Heatmap> {
  const [sources, categories, counts] = await Promise.all([
    sql<HeatBureau[]>`
      SELECT bureau_code, bureau_name, region_group, status, is_supplement
      FROM fiscal_sources ORDER BY is_supplement, bureau_code`,
    loadCategories(),
    sql<{ bureau_code: string; category_id: number; n: number }[]>`
      SELECT a.bureau_code, a.primary_category_id AS category_id, count(*)::int AS n
      FROM fiscal_articles a
      WHERE ${classified()} AND a.publish_date BETWEEN ${ctx.window.start} AND ${ctx.window.end}
      GROUP BY 1, 2`,
  ]);
  const byCell = new Map<string, number>();
  for (const c of counts) byCell.set(`${c.bureau_code}:${c.category_id}`, Number(c.n));

  const stateCounts: Record<HeatState, number> = { value: 0, zero: 0, uncovered: 0, failed: 0 };
  const cells: HeatCell[] = [];
  for (const s of sources) {
    for (const c of categories) {
      const n = byCell.get(`${s.bureau_code}:${c.id}`) ?? 0;
      let state: HeatState;
      let count: number | null;
      if (n > 0) {
        state = "value";
        count = n;
      } else if (s.status === "failed") {
        state = "failed";
        count = null;
      } else if (s.status === "pending" || s.status === "disabled") {
        state = "uncovered";
        count = null;
      } else {
        // ok / partial: the site was crawled but has no valid article in this bucket => a real zero.
        state = "zero";
        count = 0;
      }
      cells.push({ bureau_code: s.bureau_code, category_id: c.id, state, count });
      stateCounts[state] += 1;
    }
  }
  return { bureaus: sources, categories, cells, stateCounts, coverage: ctx.coverage };
}

// --- hot topics (distinct bureaus, 30d vs prior 30d) ------------------------

export interface HotTopic {
  tag_id: number;
  name: string;
  /** 业务 / 政策 / 监管方法：热点榜按这三类切换，不混排。 */
  kind: "business" | "policy" | "method";
  bureausRecent: number;
  bureausPrior: number;
  articlesRecent: number;
  articlesPrior: number;
  /** 环比 on the ranking metric (distinct bureaus); null when the prior window has no data. */
  changeRatio: number | null;
}

export interface HotTopicsResult {
  topics: HotTopic[];
  recentWindow: FiscalWindow;
  priorWindow: FiscalWindow;
  coverage: Coverage;
}

export async function loadHotTopics(ctx: FiscalCtx): Promise<HotTopicsResult> {
  const recentEnd = ctx.window.end;
  const recentStart = addDays(recentEnd, -29);
  const priorEnd = addDays(recentStart, -1);
  const priorStart = addDays(priorEnd, -29);
  const rows = await sql<{
    tag_id: number;
    name: string;
    hot_kind: string | null;
    bureaus_recent: number;
    bureaus_prior: number;
    articles_recent: number;
    articles_prior: number;
  }[]>`
    SELECT t.id AS tag_id, t.name, t.hot_kind,
      (count(DISTINCT a.bureau_code) FILTER (WHERE a.publish_date BETWEEN ${recentStart} AND ${recentEnd}))::int AS bureaus_recent,
      (count(DISTINCT a.bureau_code) FILTER (WHERE a.publish_date BETWEEN ${priorStart} AND ${priorEnd}))::int AS bureaus_prior,
      (count(DISTINCT a.id) FILTER (WHERE a.publish_date BETWEEN ${recentStart} AND ${recentEnd}))::int AS articles_recent,
      (count(DISTINCT a.id) FILTER (WHERE a.publish_date BETWEEN ${priorStart} AND ${priorEnd}))::int AS articles_prior
    FROM fiscal_tags t
    JOIN fiscal_article_tags at ON at.tag_id = t.id
    JOIN fiscal_articles a ON a.id = at.article_id AND ${valid()}
    WHERE t.tag_type IN ('topic','custom_topic')
      AND a.publish_date BETWEEN ${priorStart} AND ${recentEnd}
    GROUP BY t.id, t.name, t.hot_kind
    -- 并列排序规则固定：局数 → 篇数 → 名称，避免同一数字时顺序随机。
    ORDER BY bureaus_recent DESC, articles_recent DESC, t.name`;
  const topics = rows.map((r) => {
    const br = Number(r.bureaus_recent);
    const bp = Number(r.bureaus_prior);
    return {
      tag_id: Number(r.tag_id),
      name: r.name,
      kind: (r.hot_kind ?? "business") as "business" | "policy" | "method",
      bureausRecent: br,
      bureausPrior: bp,
      articlesRecent: Number(r.articles_recent),
      articlesPrior: Number(r.articles_prior),
      // 涨幅只在「上期有可靠基数」且「两期覆盖可比」时给出；这里交给前端按四舍五入后的整数判定状态。
      changeRatio: bp > 0 ? Number(((br - bp) / bp).toFixed(4)) : null,
    };
  });
  return {
    topics,
    recentWindow: { start: recentStart, end: recentEnd },
    priorWindow: { start: priorStart, end: priorEnd },
    coverage: ctx.coverage,
  };
}

export interface HotCategory {
  code: string;
  name: string;
  bureausRecent: number;
  bureausPrior: number;
  articlesRecent: number;
  articlesPrior: number;
}

/** 业务热点：按八个主类统计近 30 天 / 前 30 天的涉及局数与篇数（与专题同窗口同口径）。 */
export async function loadHotCategories(ctx: FiscalCtx): Promise<HotCategory[]> {
  const recentEnd = ctx.window.end;
  const recentStart = addDays(recentEnd, -29);
  const priorEnd = addDays(recentStart, -1);
  const priorStart = addDays(priorEnd, -29);
  const rows = await sql<{
    code: string; name: string;
    bureaus_recent: number; bureaus_prior: number; articles_recent: number; articles_prior: number;
  }[]>`
    SELECT c.code, c.name,
      (count(DISTINCT a.bureau_code) FILTER (WHERE a.publish_date BETWEEN ${recentStart} AND ${recentEnd}))::int AS bureaus_recent,
      (count(DISTINCT a.bureau_code) FILTER (WHERE a.publish_date BETWEEN ${priorStart} AND ${priorEnd}))::int AS bureaus_prior,
      (count(DISTINCT a.id) FILTER (WHERE a.publish_date BETWEEN ${recentStart} AND ${recentEnd}))::int AS articles_recent,
      (count(DISTINCT a.id) FILTER (WHERE a.publish_date BETWEEN ${priorStart} AND ${priorEnd}))::int AS articles_prior
    FROM fiscal_categories c
    LEFT JOIN fiscal_articles a ON a.primary_category_id = c.id AND ${valid()}
      AND a.publish_date BETWEEN ${priorStart} AND ${recentEnd}
    GROUP BY c.code, c.name, c.sort_order
    ORDER BY bureaus_recent DESC, articles_recent DESC, c.sort_order`;
  return rows.map((r) => ({
    code: r.code, name: r.name,
    bureausRecent: Number(r.bureaus_recent), bureausPrior: Number(r.bureaus_prior),
    articlesRecent: Number(r.articles_recent), articlesPrior: Number(r.articles_prior),
  }));
}

export interface WindVane {
  key: string;
  name: string;
  kind: "business" | "policy" | "method";
  bureausRecent: number;
  bureausPrior: number;
  delta: number;
  changePct: number | null;
  articlesRecent: number;
  /** 一句话业务含义（来自 fiscal_categories.meaning）。 */
  meaning: string | null;
  /** 支撑原文（近 30 天该类别最新 2 篇），没有原文就不生成这条结论。 */
  evidence: Array<{ id: string; title: string; date: string | null; url: string }>;
}

export interface WindVaneResult {
  items: WindVane[];
  comparable: boolean;
  note: string | null;
  recentWindow: { start: string; end: string };
  priorWindow: { start: string; end: string };
}

/**
 * 近期监管风向：最多 3 条，只取「变化有量级差异且能追到原文」的项。
 * - 上期覆盖不可比 → 返回空数组 + note，绝不把覆盖差异解释成业务升温。
 * - 变化幅度按四舍五入后的局数差判定，与卡片上显示的数字完全一致。
 */
export async function loadWindVanes(ctx: FiscalCtx, priorValid: number): Promise<WindVaneResult> {
  const recentEnd = ctx.window.end;
  const recentStart = addDays(recentEnd, -29);
  const priorEnd = addDays(recentStart, -1);
  const priorStart = addDays(priorEnd, -29);
  const comparable = priorValid >= 5;
  const base = { recentWindow: { start: recentStart, end: recentEnd }, priorWindow: { start: priorStart, end: priorEnd } };
  if (!comparable) {
    return {
      items: [], comparable: false, ...base,
      note: `上期（${priorStart} ~ ${priorEnd}）已分类有效动态仅 ${priorValid} 篇，覆盖不可比，本期不生成风向结论。`,
    };
  }

  const [cats, hot] = await Promise.all([loadCategories(), loadHotCategories(ctx)]);
  const meaningOf = new Map(cats.map((c) => [c.code, c.meaning ?? null]));
  const ranked = hot
    .map((c) => ({
      key: c.code, name: c.name, kind: "business" as const,
      bureausRecent: c.bureausRecent, bureausPrior: c.bureausPrior,
      delta: c.bureausRecent - c.bureausPrior,
      changePct: c.bureausPrior > 0 ? Math.round(((c.bureausRecent - c.bureausPrior) / c.bureausPrior) * 100) : null,
      articlesRecent: c.articlesRecent,
      meaning: meaningOf.get(c.code) ?? null,
    }))
    // 只保留「至少 2 家局的变化」且本期确有文章的业务线，小幅波动不叫风向。
    .filter((c) => Math.abs(c.delta) >= 2 && c.bureausRecent >= 3 && c.articlesRecent > 0)
    .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta) || b.bureausRecent - a.bureausRecent)
    .slice(0, 3);

  const evidenceRows = ranked.length
    ? await sql<{ code: string; id: string; title: string; publish_date: string | null; canonical_url: string }[]>`
        SELECT code, id, title, publish_date, canonical_url FROM (
          SELECT c.code, a.id, a.title, a.publish_date::text AS publish_date, a.canonical_url,
                 row_number() OVER (PARTITION BY c.code ORDER BY a.publish_date DESC NULLS LAST, a.crawled_at DESC) AS rn
          FROM fiscal_articles a JOIN fiscal_categories c ON c.id = a.primary_category_id
          WHERE ${valid()} AND a.publish_date BETWEEN ${recentStart} AND ${recentEnd}
            AND c.code = ANY(${ranked.map((r) => r.key)}::text[])
        ) t WHERE rn <= 2`
    : [];
  const byCode = new Map<string, WindVane["evidence"]>();
  for (const r of evidenceRows) {
    const list = byCode.get(r.code) ?? [];
    list.push({ id: r.id, title: r.title, date: r.publish_date, url: r.canonical_url });
    byCode.set(r.code, list);
  }
  const items = ranked
    .map((c) => ({ ...c, evidence: byCode.get(c.key) ?? [] }))
    .filter((c) => c.evidence.length > 0);
  return {
    items, comparable: true, ...base,
    note: items.length ? null : "近 30 天各业务线的涉及局数变化均小于 2 家，本期不生成风向结论。",
  };
}

// --- weekly trend (1-8 selectable categories) -------------------------------

export interface WeeklySeries {
  category_id: number;
  code: string;
  name: string;
  weekly: number[];
}

export interface WeeklyTrend {
  weeks: string[];
  series: WeeklySeries[];
  coverage: Coverage;
}

async function queryWeeklyTrend(ctx: FiscalCtx, categoryIds: number[], bureauCode?: string): Promise<WeeklyTrend> {
  const categories = (await loadCategories()).filter((c) => categoryIds.includes(c.id));
  const ids = categories.map((c) => c.id);
  const rows = await sql<{ week: string; category_id: number; n: number }[]>`
    SELECT to_char(a.publish_date, 'IYYY-"W"IW') AS week, a.primary_category_id AS category_id, count(*)::int AS n
    FROM fiscal_articles a
    WHERE ${classified()}
      AND a.publish_date BETWEEN ${ctx.window.start} AND ${ctx.window.end}
      AND a.primary_category_id = ANY(${ids}::smallint[])
      ${bureauCode ? sql`AND a.bureau_code = ${bureauCode}` : sql``}
    GROUP BY 1, 2 ORDER BY 1`;
  const weeks = weeksInWindow(ctx.window.start, ctx.window.end);
  const weekIndex = new Map(weeks.map((w, i) => [w, i]));
  const series: WeeklySeries[] = categories.map((c) => ({ category_id: c.id, code: c.code, name: c.name, weekly: weeks.map(() => 0) }));
  const byCategory = new Map(series.map((s) => [s.category_id, s]));
  for (const r of rows) {
    const s = byCategory.get(Number(r.category_id));
    const i = weekIndex.get(r.week);
    if (s && i !== undefined) s.weekly[i] = Number(r.n);
  }
  return { weeks, series, coverage: ctx.coverage };
}

/** categoryIds: which of the 1..8 main categories to include; undefined => all eight. */
export function loadWeeklyTrend(ctx: FiscalCtx, categoryIds?: number[]): Promise<WeeklyTrend> {
  const ids = categoryIds && categoryIds.length ? categoryIds : [1, 2, 3, 4, 5, 6, 7, 8];
  return queryWeeklyTrend(ctx, ids);
}

// --- monthly evolution matrix (category x calendar month) -------------------

export interface MonthlySeries {
  category_id: number;
  code: string;
  name: string;
  /** null = 该月不在采集覆盖区间内（缺失），不是 0 篇。 */
  months: Array<number | null>;
}

export interface MonthlyTrend {
  /** 'YYYY-MM'，窗口内每个自然月各一项（含不完整的首尾月）。 */
  months: string[];
  /** 首/末月不完整、或数据在月内截断时列出，前端据此提示「该月非完整月」。 */
  partialMonths: string[];
  /** 完全不在采集覆盖区间内的月份：折线断开、气泡图标注「缺失」，绝不填 0。 */
  missingMonths: string[];
  series: MonthlySeries[];
  coverage: Coverage;
}

/** 窗口覆盖的自然月列表（'YYYY-MM'，升序，闭区间）。 */
export function monthsInWindow(start: string, end: string): string[] {
  const out: string[] = [];
  const [sy, sm] = start.slice(0, 7).split("-").map(Number);
  const [ey, em] = end.slice(0, 7).split("-").map(Number);
  if (!sy || !sm || !ey || !em) return out;
  let y = sy;
  let m = sm;
  for (let i = 0; i < 240; i += 1) {
    out.push(`${y}-${String(m).padStart(2, "0")}`);
    if (y === ey && m === em) break;
    m += 1;
    if (m > 12) { m = 1; y += 1; }
  }
  return out;
}

/** 月度演进矩阵：8 个主类 × 每个自然月的有效动态篇数，用于「业务风向」气泡图。 */
export async function loadMonthlyTrend(ctx: FiscalCtx, categoryIds?: number[]): Promise<MonthlyTrend> {
  const wanted = categoryIds && categoryIds.length ? categoryIds : [1, 2, 3, 4, 5, 6, 7, 8];
  const categories = (await loadCategories()).filter((c) => wanted.includes(c.id));
  const ids = categories.map((c) => c.id);
  const rows = await sql<{ month: string; category_id: number; n: number }[]>`
    SELECT to_char(a.publish_date, 'YYYY-MM') AS month, a.primary_category_id AS category_id, count(*)::int AS n
    FROM fiscal_articles a
    WHERE ${classified()}
      AND a.publish_date BETWEEN ${ctx.window.start} AND ${ctx.window.end}
      AND a.primary_category_id = ANY(${ids}::smallint[])
    GROUP BY 1, 2 ORDER BY 1`;
  const months = monthsInWindow(ctx.window.start, ctx.window.end);
  const monthIndex = new Map(months.map((m, i) => [m, i]));
  // 采集覆盖区间之外的月份一律 null：0 篇和「没采到」是两件事（第二轮整改 04）。
  const coverStartMonth = ctx.coverage.dataStart ? ctx.coverage.dataStart.slice(0, 7) : null;
  const coverEndMonth = ctx.coverage.dataEnd ? ctx.coverage.dataEnd.slice(0, 7) : null;
  const missing = months.filter((m) => (coverStartMonth && m < coverStartMonth) || (coverEndMonth && m > coverEndMonth));
  const series: MonthlySeries[] = categories.map((c) => ({
    category_id: c.id, code: c.code, name: c.name,
    months: months.map((m) => (missing.includes(m) ? null : 0)),
  }));
  const byCategory = new Map(series.map((s) => [s.category_id, s]));
  for (const r of rows) {
    const s = byCategory.get(Number(r.category_id));
    const i = monthIndex.get(r.month);
    if (s && i !== undefined && s.months[i] !== null) s.months[i] = Number(r.n);
  }
  const first = months[0];
  const last = months[months.length - 1];
  const partial: string[] = [];
  const monthLastDay = (m: string) => {
    const [y, mo] = m.split("-").map(Number);
    return `${m}-${String(new Date(Date.UTC(y!, mo!, 0)).getUTCDate()).padStart(2, "0")}`;
  };
  if (first && ctx.window.start.slice(0, 10) > `${first}-01`) partial.push(first);
  if (last && ctx.window.end.slice(0, 10) < monthLastDay(last) && last !== first) partial.push(last);
  // 数据在月内截断（首月从中间开始、末月到某天为止）同样是不完整月，与窗口截断合并去重。
  if (coverStartMonth && months.includes(coverStartMonth) && ctx.coverage.dataStart!.slice(0, 10) > `${coverStartMonth}-01` && !partial.includes(coverStartMonth)) {
    partial.push(coverStartMonth);
  }
  if (coverEndMonth && months.includes(coverEndMonth) && ctx.coverage.dataEnd!.slice(0, 10) < monthLastDay(coverEndMonth) && !partial.includes(coverEndMonth)) {
    partial.push(coverEndMonth);
  }
  return { months, partialMonths: partial.sort(), missingMonths: missing, series, coverage: ctx.coverage };
}

// --- single bureau profile --------------------------------------------------

export interface DonutSlice {
  category_id: number;
  code: string;
  name: string;
  count: number;
  ratio: number;
}

export interface BureauProfile {
  bureau: HeatBureau & { base_url: string };
  donut: { total: number; slices: DonutSlice[] };
  weekly: WeeklyTrend;
  topTopics: Array<{ tag_id: number; name: string; count: number }>;
  latestArticles: Array<{
    id: string;
    title: string;
    publish_date: string | null;
    primary_category_id: number | null;
    work_stage: string | null;
    ai_summary: string | null;
    canonical_url: string;
  }>;
  cases: Array<{
    id: number; article_id: string; title: string; publish_date: string | null;
    confidence: number | null; canonical_url: string | null;
  }>;
  coverage: Coverage;
}

export async function loadBureauProfile(code: string, ctx: FiscalCtx): Promise<BureauProfile | null> {
  const bureauRows = await sql<(HeatBureau & { base_url: string })[]>`
    SELECT bureau_code, bureau_name, region_group, status, is_supplement, base_url
    FROM fiscal_sources WHERE bureau_code = ${code}`;
  const bureau = bureauRows[0];
  if (!bureau) return null;

  const [categories, donutRows, weekly, topicRows, latestRows, caseRows] = await Promise.all([
    loadCategories(),
    sql<{ category_id: number; n: number }[]>`
      SELECT a.primary_category_id AS category_id, count(*)::int AS n
      FROM fiscal_articles a
      WHERE ${classified()} AND a.bureau_code = ${code}
        AND a.publish_date BETWEEN ${ctx.window.start} AND ${ctx.window.end}
      GROUP BY 1`,
    queryWeeklyTrend(ctx, [1, 2, 3, 4, 5, 6, 7, 8], code),
    sql<{ tag_id: number; name: string; n: number }[]>`
      SELECT t.id AS tag_id, t.name, count(DISTINCT a.id)::int AS n
      FROM fiscal_article_tags at
      JOIN fiscal_tags t ON t.id = at.tag_id AND t.tag_type IN ('topic','custom_topic')
      JOIN fiscal_articles a ON a.id = at.article_id AND ${valid()}
      WHERE a.bureau_code = ${code} AND a.publish_date BETWEEN ${ctx.window.start} AND ${ctx.window.end}
      GROUP BY t.id, t.name ORDER BY n DESC, t.name LIMIT 10`,
    sql<BureauProfile["latestArticles"]>`
      SELECT a.id, a.title, a.publish_date::text AS publish_date, a.primary_category_id, a.work_stage, a.ai_summary, a.canonical_url
      FROM fiscal_articles a
      WHERE ${valid()} AND a.bureau_code = ${code}
      ORDER BY a.publish_date DESC NULLS LAST, a.crawled_at DESC LIMIT 10`,
    sql<BureauProfile["cases"]>`
      SELECT c.id, c.article_id, a.title, a.publish_date::text AS publish_date, c.confidence, a.canonical_url
      FROM fiscal_cases c JOIN fiscal_articles a ON a.id = c.article_id
      WHERE ${valid()} AND a.bureau_code = ${code}
        AND c.tier IN ('practice','innovation')
      ORDER BY a.publish_date DESC NULLS LAST, c.quality_score DESC NULLS LAST LIMIT 10`,
  ]);

  const donutByCategory = new Map(donutRows.map((r) => [Number(r.category_id), Number(r.n)]));
  const total = [...donutByCategory.values()].reduce((a, b) => a + b, 0);
  const slices: DonutSlice[] = categories.map((c) => {
    const count = donutByCategory.get(c.id) ?? 0;
    return { category_id: c.id, code: c.code, name: c.name, count, ratio: total > 0 ? Number((count / total).toFixed(4)) : 0 };
  });

  return {
    bureau,
    donut: { total, slices },
    weekly,
    topTopics: topicRows.map((r) => ({ tag_id: Number(r.tag_id), name: r.name, count: Number(r.n) })),
    latestArticles: latestRows,
    cases: caseRows,
    coverage: ctx.coverage,
  };
}

// --- 5 separately-planned cities (NO scoring / ranking) --------------------

// 必须与 fiscal_sources.bureau_code / industry/fiscal/sources.json 一致：项目用全称 code，
// 不是任务书示例里的两字母缩写。此前写成 xm/sz/qd/nb/dl，导致对标 5 市全部查空。
export const COMPARE_CODES = ["xiamen", "shenzhen", "qingdao", "ningbo", "dalian"] as const;

export interface CompareCity {
  bureau_code: string;
  bureau_name: string | null;
  region_group: string | null;
  status: string | null;
  total: number;
  byCategory: Record<string, number>;
}

export interface CompareResult {
  cities: CompareCity[];
  categories: FiscalCategory[];
  coverage: Coverage;
  note: string;
}

export async function loadCompare(ctx: FiscalCtx): Promise<CompareResult> {
  const codes = [...COMPARE_CODES];
  const [categories, sourceRows, countRows] = await Promise.all([
    loadCategories(),
    sql<{ bureau_code: string; bureau_name: string; region_group: string; status: string }[]>`
      SELECT bureau_code, bureau_name, region_group, status FROM fiscal_sources WHERE bureau_code = ANY(${codes}::text[])`,
    sql<{ bureau_code: string; category_id: number; n: number }[]>`
      SELECT a.bureau_code, a.primary_category_id AS category_id, count(*)::int AS n
      FROM fiscal_articles a
      WHERE ${classified()} AND a.bureau_code = ANY(${codes}::text[])
        AND a.publish_date BETWEEN ${ctx.window.start} AND ${ctx.window.end}
      GROUP BY 1, 2`,
  ]);
  const sources = new Map(sourceRows.map((s) => [s.bureau_code, s]));
  const counts = new Map<string, number>();
  for (const r of countRows) counts.set(`${r.bureau_code}:${r.category_id}`, Number(r.n));

  // Fixed order, never sorted by total: a side-by-side comparison with no score or rank.
  const cities = codes.map((code) => {
    const byCategory: Record<string, number> = {};
    let total = 0;
    for (const c of categories) {
      const n = counts.get(`${code}:${c.id}`) ?? 0;
      byCategory[c.code] = n;
      total += n;
    }
    const s = sources.get(code);
    return {
      bureau_code: code,
      bureau_name: s?.bureau_name ?? null,
      region_group: s?.region_group ?? null,
      status: s?.status ?? null,
      total,
      byCategory,
    };
  });
  return {
    cities,
    categories,
    coverage: ctx.coverage,
    note: "5 个计划单列市并列展示，仅给出各主类有效业务动态数量，不含任何评分、排名或优劣结论。",
  };
}

/**
 * 任意一家监管局的业务结构（雷达对标用）。
 * 雷达不再限定计划单列市，所以这里不能复用 loadCompare 的固定 5 市白名单。
 * 只统计窗口内已分类的有效动态，与目标局口径完全一致，否则两条曲线不可比。
 */
export interface BureauPeer {
  code: string;
  name: string | null;
  total: number;
  byCategory: Record<string, number>;
  /** 与目标局同一窗口、同一周分桶（IYYY-WIW）的逐周篇数，长度与 weeksInWindow 一致。 */
  weekly: number[];
  /** 与目标局同一口径的高频专题（已分类有效动态上的 topic 标签），最多 10 条。 */
  topTopics: Array<{ tag_id: number; name: string; count: number }>;
}

export async function loadBureauPeer(code: string, ctx: FiscalCtx): Promise<BureauPeer | null> {
  const [categories, sourceRows, countRows, weeklyTrend, topicRows] = await Promise.all([
    loadCategories(),
    sql<{ bureau_code: string; bureau_name: string | null }[]>`
      SELECT bureau_code, bureau_name FROM fiscal_sources WHERE bureau_code = ${code} LIMIT 1`,
    sql<{ category_id: number; n: number }[]>`
      SELECT a.primary_category_id AS category_id, count(*)::int AS n
      FROM fiscal_articles a
      WHERE ${classified()} AND a.bureau_code = ${code}
        AND a.publish_date BETWEEN ${ctx.window.start} AND ${ctx.window.end}
      GROUP BY 1`,
    // 与目标局完全相同的周分桶函数与窗口，否则两条折线的横轴对不上。
    queryWeeklyTrend(ctx, [1, 2, 3, 4, 5, 6, 7, 8], code),
    sql<{ tag_id: number; name: string; n: number }[]>`
      SELECT t.id AS tag_id, t.name, count(DISTINCT a.id)::int AS n
      FROM fiscal_article_tags at
      JOIN fiscal_tags t ON t.id = at.tag_id AND t.tag_type IN ('topic','custom_topic')
      JOIN fiscal_articles a ON a.id = at.article_id AND ${valid()}
      WHERE a.bureau_code = ${code} AND a.publish_date BETWEEN ${ctx.window.start} AND ${ctx.window.end}
      GROUP BY t.id, t.name ORDER BY n DESC, t.name LIMIT 10`,
  ]);
  if (!sourceRows.length) return null;
  const byCategory: Record<string, number> = {};
  let total = 0;
  for (const c of categories) {
    const n = Number(countRows.find((r) => Number(r.category_id) === c.id)?.n ?? 0);
    byCategory[c.code] = n;
    total += n;
  }
  const weekly = weeklyTrend.weeks.map((_, i) =>
    weeklyTrend.series.reduce((sum, s) => sum + (s.weekly[i] ?? 0), 0));
  return {
    code,
    name: sourceRows[0]?.bureau_name ?? null,
    total,
    byCategory,
    weekly,
    topTopics: topicRows.map((r) => ({ tag_id: Number(r.tag_id), name: r.name, count: Number(r.n) })),
  };
}

// --- topic list + custom topic trends --------------------------------------
export interface TopicList {
  preset: Array<{ id: number; name: string; tag_type: string; is_preset: boolean; rule_expr_json: unknown }>;
  custom: Array<{ id: number; name: string; keywords_json: unknown; tag_ids_json: unknown; created_by: string | null; created_at: string }>;
}

export async function loadTopicList(): Promise<TopicList> {
  const [preset, custom] = await Promise.all([
    sql<TopicList["preset"]>`
      SELECT id, name, tag_type, is_preset, rule_expr_json
      FROM fiscal_tags WHERE tag_type IN ('topic','custom_topic') ORDER BY is_preset DESC, id`,
    sql<TopicList["custom"]>`
      SELECT id, name, keywords_json, tag_ids_json, created_by,
             (created_at AT TIME ZONE 'Asia/Shanghai')::text AS created_at
      FROM fiscal_custom_topics ORDER BY created_at DESC`,
  ]);
  return { preset, custom };
}

export interface CustomTopicTrend {
  topic_id: number;
  name: string;
  weeks: string[];
  counts: number[];
}

export async function loadCustomTopicTrends(
  ctx: FiscalCtx,
  topics: Array<{ id: number; name: string; keywords_json: unknown }>,
): Promise<CustomTopicTrend[]> {
  const weeks = weeksInWindow(ctx.window.start, ctx.window.end);
  const weekIndex = new Map(weeks.map((w, i) => [w, i]));
  return Promise.all(topics.map(async (t) => {
    const raw = (t.keywords_json as { any?: unknown } | null)?.any;
    const keywords = Array.isArray(raw)
      ? raw.filter((k): k is string => typeof k === "string" && k.trim().length > 0).map((k) => k.trim())
      : [];
    const counts = weeks.map(() => 0);
    if (keywords.length) {
      const anyMatch = keywords.reduce(
        (acc, k) => sql`${acc} OR a.search_text ILIKE ${"%" + escapeLike(k) + "%"}`,
        sql`FALSE`,
      );
      const rows = await sql<{ week: string; n: number }[]>`
        SELECT to_char(a.publish_date, 'IYYY-"W"IW') AS week, count(DISTINCT a.id)::int AS n
        FROM fiscal_articles a
        WHERE ${valid()} AND a.publish_date BETWEEN ${ctx.window.start} AND ${ctx.window.end} AND (${anyMatch})
        GROUP BY 1 ORDER BY 1`;
      for (const r of rows) {
        const i = weekIndex.get(r.week);
        if (i !== undefined) counts[i] = Number(r.n);
      }
    }
    return { topic_id: t.id, name: t.name, weeks, counts };
  }));
}

// --- cases (original facts separated from AI summary) ----------------------

export interface CaseFilters {
  bureau?: string;
  category?: number;
  /** 关键词检索：标题 / 正文 / AI 归纳三段都参与，便于从代表案例精确定位到某一条。 */
  q?: string;
  /** 案例准入层级：只取经验做法 / 重点创新，一般会议学习宣传不进案例库。 */
  tiers?: string[];
}

const CASE_TIER_SQL = sql`c.tier IN ('practice','innovation')`;

interface CaseRow {
  case_id: number;
  background: string | null;
  core_practices: string | null;
  innovation_points_json: unknown;
  reference_value: string | null;
  case_confidence: number | null;
  is_featured: boolean;
  case_manual_override: boolean;
  case_evidence: unknown;
  case_tier: string;
  case_admission: string | null;
  case_quality: number | null;
  article_id: string;
  title: string;
  bureau_code: string;
  bureau_name: string | null;
  publish_date: string | null;
  canonical_url: string;
  column_name: string | null;
  content_excerpt: string | null;
  article_evidence: unknown;
}

export interface CaseItem {
  original: {
    article_id: string;
    title: string;
    bureau_code: string;
    bureau_name: string | null;
    publish_date: string | null;
    canonical_url: string;
    column_name: string | null;
    content_excerpt: string | null;
    evidence_quotes: unknown;
  };
  ai: {
    case_id: number;
    background: string | null;
    core_practices: string | null;
    innovation_points: unknown;
    reference_value: string | null;
    confidence: number | null;
    is_featured: boolean;
    manual_override: boolean;
    evidence_quotes: unknown;
    tier: string;
    admission_reason: string | null;
    quality_score: number | null;
  };
}

export interface CaseList {
  items: CaseItem[];
  total: number;
  page: number;
  limit: number;
  coverage: Coverage;
}

export async function loadCases(ctx: FiscalCtx, filters: CaseFilters, page: number, limit: number): Promise<CaseList> {
  let where = sql`${valid()} AND a.publish_date BETWEEN ${ctx.window.start} AND ${ctx.window.end}`;
  if (filters.bureau) where = sql`${where} AND a.bureau_code = ${filters.bureau}`;
  if (filters.category) where = sql`${where} AND a.primary_category_id = ${filters.category}`;
  // 默认只要经验做法与重点创新；一般业务动态（会议/学习/宣传）不进案例库（第二轮整改 10）。
  where = sql`${where} AND ${filters.tiers && filters.tiers.length
    ? sql`c.tier = ANY(${filters.tiers}::text[])`
    : CASE_TIER_SQL}`;
  if (filters.q) {
    const needle = `%${escapeLike(filters.q)}%`;
    where = sql`${where} AND (
      a.title ILIKE ${needle} OR a.content_text ILIKE ${needle}
      OR c.background ILIKE ${needle} OR c.core_practices ILIKE ${needle} OR c.reference_value ILIKE ${needle}
    )`;
  }
  const offset = (page - 1) * limit;
  const [rows, totalRows] = await Promise.all([
    sql<CaseRow[]>`
      SELECT c.id AS case_id, c.background, c.core_practices, c.innovation_points_json, c.reference_value,
             c.confidence AS case_confidence, c.is_featured, c.manual_override AS case_manual_override, c.evidence_quotes_json AS case_evidence,
           c.tier AS case_tier, c.admission_reason AS case_admission, c.quality_score AS case_quality,
             a.id AS article_id, a.title, a.bureau_code, s.bureau_name, a.publish_date::text AS publish_date,
             a.canonical_url, a.column_name, left(a.content_text, 500) AS content_excerpt, a.evidence_quotes_json AS article_evidence
      FROM fiscal_cases c
      JOIN fiscal_articles a ON a.id = c.article_id
      LEFT JOIN fiscal_sources s ON s.bureau_code = a.bureau_code
      WHERE ${where}
      -- 排序按「发布日期最新」而不是入库时间：批量入库时 created_at 全同一天，
      -- 按它排序会让首页案例集中在某几条，读者看到的是入库顺序而不是时效（第二轮整改 09）。
      ORDER BY a.publish_date DESC NULLS LAST, c.quality_score DESC NULLS LAST, c.id DESC LIMIT ${limit} OFFSET ${offset}`,
    sql<{ n: number }[]>`
      SELECT count(*)::int AS n FROM fiscal_cases c JOIN fiscal_articles a ON a.id = c.article_id WHERE ${where}`,
  ]);
  const items: CaseItem[] = rows.map((r) => ({
    original: {
      article_id: r.article_id,
      title: r.title,
      bureau_code: r.bureau_code,
      bureau_name: r.bureau_name,
      publish_date: r.publish_date,
      canonical_url: r.canonical_url,
      column_name: r.column_name,
      content_excerpt: r.content_excerpt,
      evidence_quotes: r.article_evidence,
    },
    ai: {
      case_id: Number(r.case_id),
      background: r.background,
      core_practices: r.core_practices,
      innovation_points: r.innovation_points_json,
      reference_value: r.reference_value,
      confidence: r.case_confidence,
      is_featured: r.is_featured,
      manual_override: r.case_manual_override,
      evidence_quotes: r.case_evidence,
      tier: r.case_tier ?? "practice",
      admission_reason: r.case_admission ?? null,
      quality_score: r.case_quality ?? null,
    },
  }));
  return { items, total: Number(totalRows[0]?.n ?? 0), page, limit, coverage: ctx.coverage };
}

/**
 * 按文章 ID 直接取一条案例（详情页精确定位）。
 * 不套时间窗口与分页：读者从任何地方点「案例详情」都必须落到同一条，而不是模糊搜索的第一条。
 */
export async function loadCaseById(articleId: string): Promise<CaseItem | null> {
  const rows = await sql<CaseRow[]>`
    SELECT c.id AS case_id, c.background, c.core_practices, c.innovation_points_json, c.reference_value,
           c.confidence AS case_confidence, c.is_featured, c.manual_override AS case_manual_override, c.evidence_quotes_json AS case_evidence,
           c.tier AS case_tier, c.admission_reason AS case_admission, c.quality_score AS case_quality,
           a.id AS article_id, a.title, a.bureau_code, s.bureau_name, a.publish_date::text AS publish_date,
           a.canonical_url, a.column_name, left(a.content_text, 500) AS content_excerpt, a.evidence_quotes_json AS article_evidence
    FROM fiscal_cases c
    JOIN fiscal_articles a ON a.id = c.article_id
    LEFT JOIN fiscal_sources s ON s.bureau_code = a.bureau_code
    WHERE a.id = ${articleId}`;
  const r = rows[0];
  if (!r) return null;
  return {
    original: {
      article_id: r.article_id, title: r.title, bureau_code: r.bureau_code, bureau_name: r.bureau_name,
      publish_date: r.publish_date, canonical_url: r.canonical_url, column_name: r.column_name,
      content_excerpt: r.content_excerpt, evidence_quotes: r.article_evidence,
    },
    ai: {
      case_id: Number(r.case_id), background: r.background, core_practices: r.core_practices,
      innovation_points: r.innovation_points_json, reference_value: r.reference_value,
      confidence: r.case_confidence, is_featured: r.is_featured, manual_override: r.case_manual_override,
      evidence_quotes: r.case_evidence,
      tier: r.case_tier ?? "practice", admission_reason: r.case_admission ?? null, quality_score: r.case_quality ?? null,
    },
  };
}

// --- article full-text search (ILIKE + pg_trgm) + filters + pagination ------

export interface ArticleFilters {
  q?: string;
  bureau?: string;
  category?: number;
  work_stage?: string;
  tag?: string;
  is_case_candidate?: boolean;
  scope?: "valid" | "all";
  sort?: "time" | "relevance" | "collected";
}

export interface ArticleRow {
  id: string;
  title: string;
  bureau_code: string;
  bureau_name: string | null;
  publish_date: string | null;
  primary_category_id: number | null;
  category_code: string | null;
  category_name: string | null;
  work_stage: string | null;
  classification_status: string;
  is_business_valid: boolean | null;
  is_case_candidate: boolean;
  manual_override: boolean;
  confidence: number | null;
  ai_summary: string | null;
  canonical_url: string;
  crawled_at: string;
}

export interface ArticleList {
  items: ArticleRow[];
  total: number;
  page: number;
  limit: number;
  scope: string;
  coverage: Coverage;
}

export async function searchArticles(ctx: FiscalCtx, filters: ArticleFilters, page: number, limit: number): Promise<ArticleList> {
  let where = filters.scope === "all"
    ? sql`a.publish_date BETWEEN ${ctx.window.start} AND ${ctx.window.end}`
    : sql`${valid()} AND a.publish_date BETWEEN ${ctx.window.start} AND ${ctx.window.end}`;
  if (filters.q) where = sql`${where} AND a.search_text ILIKE ${"%" + escapeLike(filters.q) + "%"}`;
  if (filters.bureau) where = sql`${where} AND a.bureau_code = ${filters.bureau}`;
  if (filters.category) where = sql`${where} AND a.primary_category_id = ${filters.category}`;
  if (filters.work_stage) where = sql`${where} AND a.work_stage = ${filters.work_stage}`;
  if (filters.tag) where = sql`${where} AND EXISTS (
    SELECT 1 FROM fiscal_article_tags at JOIN fiscal_tags t ON t.id = at.tag_id
    WHERE at.article_id = a.id AND t.name = ${filters.tag})`;
  if (filters.is_case_candidate !== undefined) where = sql`${where} AND a.is_case_candidate = ${filters.is_case_candidate}`;

  const order = filters.q && filters.sort === "relevance"
    ? sql`similarity(a.search_text, ${filters.q}) DESC, a.publish_date DESC NULLS LAST, a.id`
    : filters.sort === "collected" ? sql`a.crawled_at DESC, a.id` : sql`a.publish_date DESC NULLS LAST, a.crawled_at DESC, a.id`;
  const offset = (page - 1) * limit;

  const [rows, totalRows] = await Promise.all([
    sql<ArticleRow[]>`
      SELECT a.id, a.title, a.bureau_code, s.bureau_name, a.publish_date::text AS publish_date,
             a.primary_category_id, c.code AS category_code, c.name AS category_name,
             a.work_stage, a.classification_status, a.is_business_valid, a.is_case_candidate,
             a.manual_override, a.confidence, a.ai_summary, a.canonical_url,
             (a.crawled_at AT TIME ZONE 'Asia/Shanghai')::text AS crawled_at
      FROM fiscal_articles a
      LEFT JOIN fiscal_sources s ON s.bureau_code = a.bureau_code
      LEFT JOIN fiscal_categories c ON c.id = a.primary_category_id
      WHERE ${where}
      ORDER BY ${order}
      LIMIT ${limit} OFFSET ${offset}`,
    sql<{ n: number }[]>`SELECT count(*)::int AS n FROM fiscal_articles a WHERE ${where}`,
  ]);
  return {
    items: rows,
    total: Number(totalRows[0]?.n ?? 0),
    page,
    limit,
    scope: filters.scope ?? "valid",
    coverage: ctx.coverage,
  };
}

// --- article detail (all sources from fiscal_article_sources) --------------

export interface ArticleDetail {
  article: {
    id: string;
    canonical_url: string;
    title: string;
    publish_date: string | null;
    published_at: string | null;
    crawled_at: string;
    bureau_code: string;
    column_name: string | null;
    content_text: string;
    body_len: number;
    primary_category_id: number | null;
    is_business_valid: boolean | null;
    ai_summary: string | null;
    work_stage: string | null;
    confidence: number | null;
    manual_override: boolean;
    model_version: string | null;
    prompt_version: string | null;
    classification_status: string;
    evidence_quotes_json: unknown;
    is_case_candidate: boolean;
    created_at: string;
  };
  category: { code: string; name: string } | null;
  tags: Array<{ tag_id: number; name: string; tag_type: string; source: string }>;
  sources: Array<{ id: number; source_id: string; raw_url: string; column_name: string | null; published_at: string | null; crawled_at: string }>;
  case: {
    original: { evidence_quotes: unknown; content_text: string };
    ai: {
      case_id: number;
      background: string | null;
      core_practices: string | null;
      innovation_points: unknown;
      reference_value: string | null;
      confidence: number | null;
      is_featured: boolean;
      manual_override: boolean;
    };
  } | null;
}

export async function loadArticleDetail(id: string): Promise<ArticleDetail | null> {
  const rows = await sql<Array<ArticleDetail["article"] & { category_code: string | null; category_name: string | null }>>`
    SELECT a.id, a.canonical_url, a.title, a.publish_date::text AS publish_date,
           (a.published_at AT TIME ZONE 'Asia/Shanghai')::text AS published_at,
           (a.crawled_at AT TIME ZONE 'Asia/Shanghai')::text AS crawled_at,
           a.bureau_code, a.column_name, CASE WHEN EXISTS (
             SELECT 1 FROM publications p JOIN sources src ON src.id = p.source_id
             WHERE p.url = a.canonical_url AND src.site_fulltext AND p.eligible AND p.visibility = 'public'
               AND p.body_mode <> 'summary' AND (NOT p.selected OR p.visible_after <= now())
           ) THEN a.content_text ELSE '' END AS content_text, a.body_len, a.primary_category_id,
           a.is_business_valid, a.ai_summary, a.work_stage, a.confidence, a.manual_override,
           a.model_version, a.prompt_version, a.classification_status, a.evidence_quotes_json,
           a.is_case_candidate, (a.created_at AT TIME ZONE 'Asia/Shanghai')::text AS created_at,
           c.code AS category_code, c.name AS category_name
    FROM fiscal_articles a LEFT JOIN fiscal_categories c ON c.id = a.primary_category_id
    WHERE a.id = ${id}`;
  const row = rows[0];
  if (!row) return null;

  const [tags, sources, caseRows] = await Promise.all([
    sql<ArticleDetail["tags"]>`
      SELECT at.tag_id, t.name, t.tag_type, at.source
      FROM fiscal_article_tags at JOIN fiscal_tags t ON t.id = at.tag_id
      WHERE at.article_id = ${id} ORDER BY at.source, t.name`,
    sql<ArticleDetail["sources"]>`
      SELECT id, source_id, raw_url, column_name,
             (published_at AT TIME ZONE 'Asia/Shanghai')::text AS published_at,
             (crawled_at AT TIME ZONE 'Asia/Shanghai')::text AS crawled_at
      FROM fiscal_article_sources WHERE article_id = ${id} ORDER BY crawled_at DESC`,
    sql<{
      case_id: number; background: string | null; core_practices: string | null; innovation_points_json: unknown;
      reference_value: string | null; confidence: number | null; is_featured: boolean; manual_override: boolean;
      evidence_quotes_json: unknown;
    }[]>`
      SELECT id AS case_id, background, core_practices, innovation_points_json, reference_value,
             confidence, is_featured, manual_override, evidence_quotes_json
      FROM fiscal_cases WHERE article_id = ${id}`,
  ]);
  const { category_code, category_name, ...article } = row;
  const c = caseRows[0];
  return {
    article,
    category: category_code && category_name ? { code: category_code, name: category_name } : null,
    tags,
    sources,
    case: c ? {
      original: { evidence_quotes: c.evidence_quotes_json, content_text: article.content_text },
      ai: {
        case_id: Number(c.case_id),
        background: c.background,
        core_practices: c.core_practices,
        innovation_points: c.innovation_points_json,
        reference_value: c.reference_value,
        confidence: c.confidence,
        is_featured: c.is_featured,
        manual_override: c.manual_override,
      },
    } : null,
  };
}

// --- site health matrix -----------------------------------------------------

export interface SiteHealth {
  sources: Array<{
    bureau_code: string;
    bureau_name: string;
    region_group: string;
    status: string;
    enabled: boolean;
    is_supplement: boolean;
    last_success_at: string | null;
    last_error: string | null;
    declared_pages: number | null;
    notes: string;
  }>;
  statusCounts: Record<string, number>;
  enabledCount: number;
  recentRuns: Array<{
    id: number; trigger_type: string; started_at: string; finished_at: string | null;
    window_start: string | null; window_end: string | null; total_sites: number;
    success_sites: number; new_articles: number; status: string; detail_json: unknown;
  }>;
  recentErrors: Array<{
    id: number; run_id: number | null; source_id: string | null; url: string | null;
    error_type: string; http_status: number | null; message: string | null; created_at: string;
  }>;
}

export async function loadSiteHealth(): Promise<SiteHealth> {
  const [sources, statusRows, runs, errors] = await Promise.all([
    sql<SiteHealth["sources"]>`
      SELECT bureau_code, bureau_name, region_group, status, enabled, is_supplement,
             (last_success_at AT TIME ZONE 'Asia/Shanghai')::text AS last_success_at,
             last_error, declared_pages, notes
      FROM fiscal_sources ORDER BY is_supplement, bureau_code`,
    sql<{ status: string; n: number }[]>`SELECT status, count(*)::int AS n FROM fiscal_sources GROUP BY status`,
    sql<SiteHealth["recentRuns"]>`
      SELECT id, trigger_type, (started_at AT TIME ZONE 'Asia/Shanghai')::text AS started_at,
             (finished_at AT TIME ZONE 'Asia/Shanghai')::text AS finished_at,
             window_start::text AS window_start, window_end::text AS window_end,
             total_sites, success_sites, new_articles, status, detail_json
      FROM fiscal_crawl_runs ORDER BY started_at DESC LIMIT 10`,
    sql<SiteHealth["recentErrors"]>`
      SELECT id, run_id, source_id, url, error_type, http_status, message,
             (created_at AT TIME ZONE 'Asia/Shanghai')::text AS created_at
      FROM fiscal_crawl_errors ORDER BY created_at DESC LIMIT 50`,
  ]);
  const statusCounts: Record<string, number> = {};
  for (const r of statusRows) statusCounts[r.status] = Number(r.n);
  return { sources, statusCounts, enabledCount: sources.filter((s) => s.enabled).length, recentRuns: runs, recentErrors: errors };
}

// --- AI pending classification queue ---------------------------------------

export interface PendingClassification {
  pendingJobs: number;
  runningJobs: number;
  failedJobs: number;
  pendingArticles: number;
  failedArticles: number;
}

export async function loadPendingClassification(): Promise<PendingClassification> {
  const rows = await sql<PendingClassification[]>`
    SELECT (SELECT count(*) FROM fiscal_classification_jobs WHERE status = 'pending')::int AS "pendingJobs",
           (SELECT count(*) FROM fiscal_classification_jobs WHERE status = 'running')::int AS "runningJobs",
           (SELECT count(*) FROM fiscal_classification_jobs WHERE status = 'failed')::int AS "failedJobs",
           (SELECT count(*) FROM fiscal_articles WHERE classification_status = 'pending' AND is_business_valid IS TRUE)::int AS "pendingArticles",
           (SELECT count(*) FROM fiscal_articles WHERE classification_status = 'failed')::int AS "failedArticles"`;
  const r = rows[0];
  return {
    pendingJobs: Number(r?.pendingJobs ?? 0),
    runningJobs: Number(r?.runningJobs ?? 0),
    failedJobs: Number(r?.failedJobs ?? 0),
    pendingArticles: Number(r?.pendingArticles ?? 0),
    failedArticles: Number(r?.failedArticles ?? 0),
  };
}

// --- settings (admin/status) ------------------------------------------------

export interface FiscalSetting {
  key: string;
  value_json: unknown;
  updated_at: string;
}

export async function loadFiscalSettings(): Promise<FiscalSetting[]> {
  return sql<FiscalSetting[]>`
    SELECT key, value_json, (updated_at AT TIME ZONE 'Asia/Shanghai')::text AS updated_at
    FROM fiscal_settings ORDER BY key`;
}
