// Frontend-shaped read views for /fiscal (/api/fiscal/view/*), plus the management POST paths the
// page calls. This is a thin adapter over packages/backend/src/fiscal/queries.ts: it reuses the
// existing read functions and only reshapes their results into the field names declared in
// apps/web/app/components/fiscal/types.ts (OverviewData / BureauData / TopicsData / CasesData /
// ArticlesData / CollectionData). It does not change the 12 §5.3 endpoints, does not touch the
// database schema, and never fabricates a statistic: an empty fiscal_* set produces empty arrays
// and a coverage note.
//
// Auth trade-off (same as fiscal.ts): GETs are anonymous, read-only and ETag-cached, consistent
// with the site's existing /api/site/* and /api/v1/* reads. Every write goes through adminHandler
// (live session + CSRF) and is audited.
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { isValidDate } from "@aihot/contracts/time";
import { actorOf, audit } from "@aihot/backend/admin/auth";
import { sql } from "@aihot/backend/db";
import {
  loadBureauProfile, loadBureauPeer, loadCaseById, loadCases, loadCategories, loadCompare, loadCustomTopicTrends,
  loadHeatmap, loadHotCategories, loadHotTopics, loadMonthlyTrend, loadOverviewKpi, loadPendingClassification,
  loadSiteHealth, loadTopicList, loadWeeklyTrend, loadWindVanes, prepareFiscalCtx, searchArticles, beijingStamp,
  type ArticleRow, type CaseItem, type FiscalCategory, type FiscalCtx, type HeatBureau, type WindowParams,
} from "@aihot/backend/fiscal/queries";
import { applyPublicHeaders, QueryError, sendJsonWithEtag, sendProblem, strictQuery } from "../http/respond.ts";
import { adminHandler } from "./admin-auth.ts";

type Handler = (req: FastifyRequest, reply: FastifyReply) => Promise<unknown>;

/** Generous whitelist: the /fiscal loader forwards every URL param except `view`, so never 400 on any of them. */
const VIEW_QUERY_KEYS = [
  "range", "from", "to", "days", "start_date", "end_date",
  "bureau", "code", "topic", "q", "category", "region", "date", "sort",
  "limit", "page", "format", "scope", "tag", "work_stage", "view", "heat",
  "compare", "axis", "id",
] as const;

function viewHandler(fn: Handler): Handler {
  return async (req, reply) => {
    applyPublicHeaders(reply);
    try {
      return await fn(req, reply);
    } catch (error) {
      if (error instanceof QueryError) {
        return sendProblem(req, reply, { status: 400, code: "invalid_request", title: "Invalid request", detail: error.message });
      }
      req.log.error({ err: error, path: req.url.split("?")[0] }, "fiscal view api error");
      return sendProblem(req, reply, { status: 503, code: "temporarily_unavailable", detail: "The service is temporarily unavailable; retry later.", retryAfter: 30 });
    }
  };
}

function sendView(req: FastifyRequest, reply: FastifyReply, body: unknown, prefix: string) {
  return sendJsonWithEtag(req, reply, body, { etagPrefix: prefix, cacheControl: "public, max-age=60, s-maxage=60" });
}

// --- window / coverage ------------------------------------------------------

/** range (30/90/180/365/custom) + from/to/days/start_date/end_date -> queries.ts WindowParams. */
function toWindowParams(q: Record<string, string>): WindowParams {
  const p: WindowParams = {};
  if (q.from !== undefined) {
    if (!isValidDate(q.from)) throw new QueryError("from must be a real YYYY-MM-DD calendar date.");
    p.start_date = q.from;
  }
  if (q.to !== undefined) {
    if (!isValidDate(q.to)) throw new QueryError("to must be a real YYYY-MM-DD calendar date.");
    p.end_date = q.to;
  }
  if (q.start_date !== undefined) {
    if (!isValidDate(q.start_date)) throw new QueryError("start_date must be a real YYYY-MM-DD calendar date.");
    p.start_date = q.start_date;
  }
  if (q.end_date !== undefined) {
    if (!isValidDate(q.end_date)) throw new QueryError("end_date must be a real YYYY-MM-DD calendar date.");
    p.end_date = q.end_date;
  }
  if (p.start_date && p.end_date && p.start_date > p.end_date) throw new QueryError("start_date must not be after end_date.");
  const range = q.range;
  if (range && /^\d+$/.test(range) && range !== "custom") p.days = Number(range);
  if (q.days !== undefined && /^\d+$/.test(q.days)) p.days = Number(q.days);
  return p;
}

/** Map queries.ts Coverage to the frontend Coverage {from,to,expectedFrom,complete,updatedAt,note}. */
function toViewCoverage(ctx: FiscalCtx) {
  const c = ctx.coverage;
  return {
    from: c.dataStart,
    to: c.dataEnd,
    expectedFrom: c.windowStart,
    expectedTo: c.windowEnd,
    complete: c.complete,
    // 北京时间：此前直接给 toISOString()，页面「更新于 06:47」其实是 UTC（第二轮整改 14）。
    updatedAt: c.dataUpdatedAt,
    generatedAt: new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 16).replace("T", " "),
    note: c.note,
    bureausCovered: c.bureausCovered,
    bureausTotal: c.bureausTotal,
    coverageRunAt: c.coverageRunAt,
    evidenceLevel: c.evidenceLevel,
    incompleteBureaus: c.incompleteBureaus,
  };
}

function pageLimit(q: Record<string, string>, defaultLimit: number, maxLimit: number) {
  const page = q.page !== undefined && /^\d+$/.test(q.page) ? Math.max(1, Number(q.page)) : 1;
  const limit = q.limit !== undefined && /^\d+$/.test(q.limit)
    ? Math.min(Math.max(1, Number(q.limit)), maxLimit)
    : defaultLimit;
  return { page, limit };
}

// --- small domain helpers ---------------------------------------------------

const PLAN_CITY_CODES = new Set(["xiamen", "shenzhen", "qingdao", "ningbo", "dalian"]);
// Frontend PRESET_TOPICS uses these slugs; resolve them to the fiscal_tags names stored in the DB.
const PRESET_SLUG_NAME: Record<string, string> = {
  acc: "财会监督",
  debt: "地方政府债务及专项债",
  fin: "财政金融协同促内需",
  ai: "AI 赋能监管",
};

interface ViewTopic { id: string; slug: string; name: string; keywords: string[]; logic: "or" | "and" }

/**
 * 把 URL 的 topic 参数解析成库里的真实专题定义。
 * - 空参数 → 第一个预设专题（列表顺序即库内 id 顺序，稳定）
 * - 命中不了 → 返回 null，由调用方显式降级（返回空的 detail 并告知前端）
 * 支持三种写法：标签 id、标签名、以及前端旧链接用的 acc/debt/fin/ai 短码。
 */
function resolveActiveTopic(requested: string, presets: ViewTopic[], customs: ViewTopic[]): ViewTopic | null {
  if (!requested) return presets[0] ?? customs[0] ?? null;
  const custom = customs.find((t) => t.id === requested || t.slug === requested || t.name === requested);
  if (custom) return custom;
  const legacyName = PRESET_SLUG_NAME[requested];
  const preset = presets.find((t) => t.id === requested || t.slug === requested || t.name === requested)
    ?? (legacyName ? presets.find((t) => t.name === legacyName) : undefined);
  return preset ?? null;
}

function escapeLike(s: string): string {
  return s.replace(/[\\%_]/g, (m) => `\\${m}`);
}

/** Same predicate as queries.ts: only valid, non-excluded business dynamics. */
function validA() {
  return sql`a.is_business_valid IS TRUE AND a.classification_status <> 'excluded'`;
}

function keywordMatch(keywords: string[]) {
  return keywords.reduce(
    (acc, k) => sql`${acc} OR a.search_text ILIKE ${"%" + escapeLike(k) + "%"}`,
    sql`FALSE`,
  );
}

function anyKeywords(v: unknown): string[] {
  const raw = (v as { any?: unknown } | null)?.any;
  return Array.isArray(raw)
    ? raw.filter((k): k is string => typeof k === "string" && k.trim().length > 0).map((k) => k.trim())
    : [];
}

/** Normalize jsonb evidence/innovation arrays into a string list without inventing content. */
function toStringArray(v: unknown): string[] {
  if (typeof v === "string") return v.trim() ? [v] : [];
  if (!Array.isArray(v)) return [];
  const out: string[] = [];
  for (const item of v) {
    if (typeof item === "string" && item.trim()) out.push(item);
    else if (item && typeof item === "object") {
      const o = item as Record<string, unknown>;
      const s = o.text ?? o.quote ?? o.content ?? o.sentence;
      if (typeof s === "string" && s.trim()) out.push(s);
    }
  }
  return out;
}

function shortName(name: string, code: string): string {
  const s = name.replace(/^财政部/, "").replace(/监管局$/, "").trim();
  return s || name || code;
}

function bureauRefs(bureaus: HeatBureau[]) {
  return bureaus.map((b) => ({
    code: b.bureau_code,
    name: b.bureau_name,
    short: shortName(b.bureau_name, b.bureau_code),
    isPlanCity: PLAN_CITY_CODES.has(b.bureau_code),
  }));
}

/** heat.cells[].category uses the Chinese category NAME so the drill-down category param matches article.category. */
function heatNamedKeys(cats: FiscalCategory[]) {
  return cats.map((c) => ({ key: c.name, name: c.name }));
}
/** trend.series is keyed by the main-category CODE (frontend contract). */
function trendNamedKeys(cats: FiscalCategory[]) {
  return cats.map((c) => ({ key: c.code, name: c.name }));
}

function categoryNameById(cats: FiscalCategory[], id: number | null): string | null {
  if (id === null) return null;
  return cats.find((c) => c.id === id)?.name ?? null;
}
function categoryIdByKey(cats: FiscalCategory[], key: string | undefined): number | undefined {
  if (!key) return undefined;
  return cats.find((c) => c.name === key || c.code === key)?.id;
}

function siteStatus(status: string): "ok" | "warning" | "failed" | "uncovered" {
  if (status === "ok") return "ok";
  if (status === "partial") return "warning";
  if (status === "failed") return "failed";
  return "uncovered";
}

/** One batched enrichment query set for a page of article ids: category name, topic tags, source urls, clean body. */
async function loadArticleMeta(ids: string[], cats: FiscalCategory[]) {
  const meta = new Map<string, { category: string | null; topics: string[]; sourceUrls: string[] }>();
  for (const id of ids) meta.set(id, { category: null, topics: [], sourceUrls: [] });
  if (ids.length === 0) return meta;
  const [catRows, tagRows, srcRows] = await Promise.all([
    sql<{ id: string; primary_category_id: number | null }[]>`
      SELECT id, primary_category_id FROM fiscal_articles WHERE id = ANY(${ids}::text[])`,
    // 只把真正的专题标签暴露给前端；「整改问责」等常规动作已在 0041 降级为 secondary。
    sql<{ article_id: string; name: string }[]>`
      SELECT DISTINCT at.article_id, t.name FROM fiscal_article_tags at
      JOIN fiscal_tags t ON t.id = at.tag_id AND t.tag_type IN ('topic','custom_topic')
      WHERE at.article_id = ANY(${ids}::text[])`,
    sql<{ article_id: string; raw_url: string }[]>`
      SELECT article_id, raw_url FROM fiscal_article_sources WHERE article_id = ANY(${ids}::text[])
      ORDER BY crawled_at DESC`,
  ]);
  for (const r of catRows) meta.get(r.id)!.category = categoryNameById(cats, r.primary_category_id);
  for (const r of tagRows) {
    const m = meta.get(r.article_id);
    if (m && !m.topics.includes(r.name)) m.topics.push(r.name);
  }
  for (const r of srcRows) {
    const m = meta.get(r.article_id);
    if (m && !m.sourceUrls.includes(r.raw_url)) m.sourceUrls.push(r.raw_url);
  }
  return meta;
}

// --- 监管局名片墙：只讲业务重点，不展示采集状态 / 更新时间 --------------------

export interface BureauHighlight {
  code: string;
  name: string;
  short: string;
  region: string;
  sampleSize: number;
  focus: Array<{ name: string; count: number }>;
  topics: string[];
  highlight: { title: string; date: string | null; url: string | null } | null;
}

/** 每局的特色重点业务：Top2 主类 + Top2 专题 + 一篇代表事项，全部来自已分类有效动态。 */
async function loadBureauHighlights(ctx: FiscalCtx, cats: FiscalCategory[], sources: HeatBureau[]): Promise<BureauHighlight[]> {
  const w = ctx.window;
  const [catRows, topicRows, sampleRows, latestRows] = await Promise.all([
    sql<{ bureau_code: string; category_id: number; n: number }[]>`
      SELECT a.bureau_code, a.primary_category_id AS category_id, count(*)::int AS n
      FROM fiscal_articles a
      WHERE ${validA()} AND a.primary_category_id IS NOT NULL
        AND a.publish_date BETWEEN ${w.start} AND ${w.end}
      GROUP BY 1, 2`,
    sql<{ bureau_code: string; name: string; n: number }[]>`
      SELECT a.bureau_code, t.name, count(DISTINCT a.id)::int AS n
      FROM fiscal_article_tags at
      JOIN fiscal_tags t ON t.id = at.tag_id AND t.tag_type IN ('topic','custom_topic')
      JOIN fiscal_articles a ON a.id = at.article_id AND ${validA()}
      WHERE a.publish_date BETWEEN ${w.start} AND ${w.end}
      GROUP BY 1, 2`,
    sql<{ bureau_code: string; n: number }[]>`
      SELECT a.bureau_code, count(*)::int AS n
      FROM fiscal_articles a
      WHERE ${validA()} AND a.primary_category_id IS NOT NULL
        AND a.publish_date BETWEEN ${w.start} AND ${w.end}
      GROUP BY 1`,
    sql<{ bureau_code: string; title: string; publish_date: string | null; canonical_url: string | null }[]>`
      -- 代表事项优先选有业务实质的篇目：纯学习培训、民族团结宣传、文体活动不作为默认代表事项
      -- （第二轮整改 12）。同等条件下再按发布日期取最新。
      SELECT DISTINCT ON (a.bureau_code)
        a.bureau_code, a.title, a.publish_date::text AS publish_date, a.canonical_url
      FROM fiscal_articles a
      WHERE ${validA()} AND a.publish_date BETWEEN ${w.start} AND ${w.end}
        AND a.title !~ '(民族团结|党课|主题党日|警示教育|参观学习|联欢|运动会|志愿服务|走访慰问|离退休|青年干部|读书班|文艺)'
        AND a.title !~ '(深入学习贯彻.*(精神|思想)|专题学习|集中学习|理论学习)'
      ORDER BY a.bureau_code,
        (a.title ~ '(检查|核查|审核|监管|调研|评价|约谈|通报|办法|机制|风险|防范|整改|试点|穿透|协同|绩效|债务|预算执行|专项)') DESC,
        a.publish_date DESC NULLS LAST, a.crawled_at DESC`,
  ]);
  const catName = new Map(cats.map((c) => [Number(c.id), c.name]));
  const catByBureau = new Map<string, Array<{ name: string; count: number }>>();
  for (const r of catRows) {
    const name = catName.get(Number(r.category_id));
    if (!name) continue;
    const list = catByBureau.get(r.bureau_code) ?? [];
    list.push({ name, count: Number(r.n) });
    catByBureau.set(r.bureau_code, list);
  }
  const topicByBureau = new Map<string, Array<{ name: string; count: number }>>();
  for (const r of topicRows) {
    const list = topicByBureau.get(r.bureau_code) ?? [];
    list.push({ name: r.name, count: Number(r.n) });
    topicByBureau.set(r.bureau_code, list);
  }
  const latest = new Map(latestRows.map((r) => [r.bureau_code, r]));
  const realBureaus = sources.filter((s) => !s.is_supplement);
  const sample = new Map(sampleRows.map((r) => [r.bureau_code, Number(r.n)]));
  const byCount = (a: { count: number }, b: { count: number }) => b.count - a.count;
  return realBureaus
    .filter((s) => (sample.get(s.bureau_code) ?? 0) > 0)
    .map((s) => {
      const l = latest.get(s.bureau_code);
      return {
        code: s.bureau_code,
        name: s.bureau_name,
        short: shortName(s.bureau_name, s.bureau_code),
        region: s.region_group,
        sampleSize: sample.get(s.bureau_code) ?? 0,
        focus: (catByBureau.get(s.bureau_code) ?? []).slice().sort(byCount).slice(0, 2),
        topics: (topicByBureau.get(s.bureau_code) ?? []).slice().sort(byCount).slice(0, 2).map((t) => t.name),
        highlight: l ? { title: l.title, date: l.publish_date, url: l.canonical_url } : null,
      };
    })
    .sort((a, b) => b.sampleSize - a.sampleSize || a.code.localeCompare(b.code));
}

// --- 热力矩阵聚焦：只保留业务重点集中的局与重点主类 --------------------------

// 全国矩阵固定「35 家 × 8 类」：不再按发文量截断，否则债务、财政运行、绩效这些
// 发文少但关键的类别会被隐藏（第二轮整改 11）。
const FOCUS_BUREAUS = 35;
const FOCUS_CATEGORIES = 8;

function focusHeatmap(heatmap: Awaited<ReturnType<typeof loadHeatmap>>, cats: FiscalCategory[], showAll: boolean) {
  const realBureaus = heatmap.bureaus.filter((b) => !b.is_supplement);
  const totalBureaus = realBureaus.length;
  // showAll 保留为兼容参数：两种模式都返回完整矩阵，差别只在于是否按数量排序。
  const byBureau = new Map<string, number>();
  for (const c of heatmap.cells) {
    if (c.state !== "value" || !c.count) continue;
    byBureau.set(c.bureau_code, (byBureau.get(c.bureau_code) ?? 0) + Number(c.count));
  }
  const bureaus = realBureaus
    .slice()
    .sort((a, b) => (showAll
      ? a.bureau_code.localeCompare(b.bureau_code)
      : (byBureau.get(b.bureau_code) ?? 0) - (byBureau.get(a.bureau_code) ?? 0) || a.bureau_code.localeCompare(b.bureau_code)))
    .slice(0, FOCUS_BUREAUS);
  const categories = cats.slice(0, FOCUS_CATEGORIES);
  const catIds = new Set(categories.map((c) => Number(c.id)));
  const bureauCodes = new Set(bureaus.map((b) => b.bureau_code));
  return {
    bureaus,
    categories,
    cells: heatmap.cells.filter((c) => catIds.has(Number(c.category_id)) && bureauCodes.has(c.bureau_code)),
    focus: {
      active: false, shownBureaus: bureaus.length, totalBureaus,
      shownCategories: categories.length, totalCategories: cats.length,
      rule: `全国矩阵：全部 ${bureaus.length} 家监管局 × ${categories.length} 个主类，未按发文量截断。未完成分类的文章不计入任何格子，零值不代表该局未开展该项业务。`,
    },
  };
}

function buildFilterOptions(cats: FiscalCategory[], bureaus: HeatBureau[], topicNames: string[]) {
  return {
    regions: bureaus.map((b) => ({ value: b.bureau_code, label: b.bureau_name })),
    categories: cats.map((c) => ({ value: c.name, label: c.name })),
    topics: topicNames.map((t) => ({ value: t, label: t })),
    bureaus: bureaus.map((b) => ({ value: b.bureau_code, label: b.bureau_name })),
  };
}

function caseBrief(item: CaseItem, meta: { category: string | null; topics: string[] }) {
  return {
    id: item.original.article_id,
    title: item.original.title,
    bureau: item.original.bureau_name,
    bureauCode: item.original.bureau_code,
    date: item.original.publish_date,
    category: meta.category,
    topics: meta.topics,
    originalUrl: item.original.canonical_url,
  };
}

function articleBrief(row: ArticleRow, meta: { category: string | null; topics: string[] }) {
  return {
    id: row.id,
    title: row.title,
    bureau: row.bureau_name,
    bureauCode: row.bureau_code,
    category: meta.category ?? row.category_name,
    topics: meta.topics,
    publishedAt: row.publish_date,
    collectedAt: row.crawled_at,
    originalUrl: row.canonical_url,
  };
}

/** cases[]: original facts (article evidence quotes / original text) are kept separate from AI insights. */
function toFiscalCase(item: CaseItem, meta: { category: string | null; topics: string[] }) {
  const facts = toStringArray(item.original.evidence_quotes);
  if (facts.length === 0 && item.original.content_excerpt) facts.push(item.original.content_excerpt);
  const evidenceQuotes = toStringArray(item.ai.evidence_quotes);
  const aiEntries: Array<{ label: string; text: string | null }> = [
    { label: "背景问题", text: item.ai.background },
    { label: "核心做法", text: item.ai.core_practices },
    { label: "创新点", text: toStringArray(item.ai.innovation_points).join("；") || null },
    { label: "可借鉴经验", text: item.ai.reference_value },
  ];
  const insights = aiEntries
    .filter((e) => typeof e.text === "string" && (e.text as string).trim().length > 0)
    .map((e) => ({ label: e.label, text: e.text as string, evidenceQuotes }));
  return {
    ...caseBrief(item, meta),
    facts,
    factQuotes: facts,
    insights,
    tier: item.ai.tier,
    admissionReason: item.ai.admission_reason,
    qualityScore: item.ai.quality_score,
    background: item.ai.background,
    approach: item.ai.core_practices,
    innovation: toStringArray(item.ai.innovation_points).join("；") || null,
    lessons: item.ai.reference_value,
  };
}

interface CoverageRow {
  bureau_code: string; column_name: string; status: string; oldest: string | null;
  reached_boundary: boolean; run_at: string; pages: number; items: number; articles: number;
  errors: number; last_error: string | null;
}

// --- routes -----------------------------------------------------------------

export function registerFiscalViews(app: FastifyInstance) {
  // 1) OverviewData
  app.get("/api/fiscal/view/overview", viewHandler(async (req, reply) => {
    const q = strictQuery(req, VIEW_QUERY_KEYS);
    const ctx = await prepareFiscalCtx(toWindowParams(q));
    const [kpi, heatmap, hot, trend, monthly, cases, health, cats] = await Promise.all([
      loadOverviewKpi(ctx),
      loadHeatmap(ctx),
      loadHotTopics(ctx),
      loadWeeklyTrend(ctx),
      loadMonthlyTrend(ctx),
      loadCases(ctx, {}, 1, 6),
      loadSiteHealth(),
      loadCategories(),
    ]);

    const highlights = await loadBureauHighlights(ctx, cats, heatmap.bureaus);
    const focused = focusHeatmap(heatmap, cats, q.heat === "all");

    // 环比闸门：上期（前 30 天）若没有任何已分类有效动态，百分比涨幅没有意义，
    // 必须显式标「不可比」，不能把「上期 0 篇」渲染成「+100%」或「新增」。
    const priorWindow = hot.priorWindow;
    const priorRows = await sql<{ n: number }[]>`
      SELECT count(*)::int AS n FROM fiscal_articles a
      WHERE ${validA()} AND a.publish_date BETWEEN ${priorWindow.start} AND ${priorWindow.end}`;
    const priorValid = Number(priorRows[0]?.n ?? 0);

    // 业务热点（按主类）与「近期监管风向」：与专题热点同一 30 天/前 30 天口径。
    const [hotCats, wind] = await Promise.all([loadHotCategories(ctx), loadWindVanes(ctx, priorValid)]);

    const bureaus = bureauRefs(heatmap.bureaus);
    const cells = focused.cells.map((c) => ({
      bureau: c.bureau_code,
      category: categoryNameById(cats, c.category_id) ?? String(c.category_id),
      state: c.state,
      count: c.count,
      failReason: c.state === "failed" ? (health.sources.find((s) => s.bureau_code === c.bureau_code)?.last_error ?? null) : null,
    }));
    const max = cells.reduce((m, c) => Math.max(m, c.count ?? 0), 0);

    const series: Record<string, number[]> = {};
    for (const s of trend.series) series[s.code] = s.weekly;
    const caseIds = cases.items.map((it) => it.original.article_id);
    const meta = await loadArticleMeta(caseIds, cats);

    return sendView(req, reply, {
      coverage: toViewCoverage(ctx),
      kpi: {
        collectedBureaus: kpi.coveredBureaus,
        profiledBureaus: kpi.profiledBureaus,
        pendingBureaus: kpi.pendingBureaus,
        totalBureaus: kpi.bureauTarget,
        validArticles: kpi.validArticles,
        recent7d: kpi.newLast7Days,
        activeTopics: kpi.activeTopics,
      },
      categories: trendNamedKeys(cats),
      bureaus,
      heat: { bureaus: bureauRefs(focused.bureaus), categories: heatNamedKeys(focused.categories), cells, max },
      heatFocus: focused.focus,
      hotspots: hot.topics.map((t) => ({
        key: String(t.tag_id),
        name: t.name,
        // 业务/政策/方法三分：前端按标签切换，不再混在一个排行里（第二轮整改 §5）。
        kind: t.kind,
        bureauCount: t.bureausRecent,
        prevBureauCount: t.bureausPrior,
        articles: t.articlesRecent,
        prevArticles: t.articlesPrior,
        last30: t.bureausRecent,
        prev30: t.bureausPrior,
      })),
      hotspotCategories: hotCats.map((c) => ({
        key: c.code,
        name: c.name,
        kind: "business" as const,
        bureauCount: c.bureausRecent,
        prevBureauCount: c.bureausPrior,
        articles: c.articlesRecent,
        prevArticles: c.articlesPrior,
      })),
      windVanes: wind,
      hotspotComparison: {
        // 上期有效动态少于 5 篇时，任何百分比都会被小基数放大，一律不展示涨幅（阈值是展示规则，不是统计结论）。
        available: priorValid >= 5,
        priorValidArticles: priorValid,
        priorWindow: { from: priorWindow.start, to: priorWindow.end },
        note: priorValid === 0
          ? `上期（${priorWindow.start} 至 ${priorWindow.end}）没有已分类的有效动态，环比不可比；历史文章分类回填后自动恢复。`
          : priorValid < 5
            ? `上期（${priorWindow.start} 至 ${priorWindow.end}）仅 ${priorValid} 篇已分类有效动态，基数过小，不展示环比涨幅；分类回填后自动恢复。`
            : null,
      },
      trend: { weeks: trend.weeks, categories: trendNamedKeys(cats), series },
      trendMonthly: {
        months: monthly.months,
        partialMonths: monthly.partialMonths,
        missingMonths: monthly.missingMonths,
        categories: monthly.series.map((s) => ({ key: s.code, name: s.name })),
        series: Object.fromEntries(monthly.series.map((s) => [s.code, s.months])),
      },
      featuredCases: cases.items.map((it) => caseBrief(it, meta.get(it.original.article_id)!)),
      bureauCards: highlights,
    }, "fiscal-view-overview");
  }));

  // 2) BureauData (accept `code` and the frontend's `bureau` param; default 厦门，code 用全称)
  app.get("/api/fiscal/view/bureau", viewHandler(async (req, reply) => {
    const q = strictQuery(req, VIEW_QUERY_KEYS);
    const ctx = await prepareFiscalCtx(toWindowParams(q));
    const code = (q.code || q.bureau || "xiamen").slice(0, 40);
    // 对标局不再限定计划单列市：任意 code 都允许。缺省、或与目标局相同时，走默认配对
    // （厦门↔深圳，其余局↔厦门），避免出现「自己跟自己比」的空雷达。
    const rawPeer = (q.compare || "").slice(0, 40);
    const peerCode = rawPeer && rawPeer !== code ? rawPeer : (code === "xiamen" ? "shenzhen" : "xiamen");
    const [profile, compare, heatmap, cats, peerRow] = await Promise.all([
      loadBureauProfile(code, ctx),
      loadCompare(ctx),
      loadHeatmap(ctx),
      loadCategories(),
      peerCode && peerCode !== code ? loadBureauPeer(peerCode, ctx) : Promise.resolve(null),
    ]);

    const bureaus = bureauRefs(heatmap.bureaus);
    if (!profile) {
      return sendView(req, reply, { coverage: toViewCoverage(ctx), bureaus, profile: null }, "fiscal-view-bureau");
    }
    const weeklyCounts = profile.weekly.weeks.map((_, i) =>
      profile.weekly.series.reduce((sum, s) => sum + (s.weekly[i] ?? 0), 0));
    const caseIds = profile.cases.map((c) => c.article_id);
    const articleIds = profile.latestArticles.map((a) => a.id);
    const meta = await loadArticleMeta([...caseIds, ...articleIds], cats);

    const benchmarks = compare.cities.map((c) => ({
      code: c.bureau_code,
      name: shortName(c.bureau_name ?? c.bureau_code, c.bureau_code),
      total: c.total,
      categories: Object.entries(c.byCategory).map(([key, count]) => ({
        key,
        name: cats.find((x) => x.code === key)?.name ?? key,
        count,
      })),
    }));

    return sendView(req, reply, {
      coverage: toViewCoverage(ctx),
      bureaus,
      profile: {
        code: profile.bureau.bureau_code,
        name: profile.bureau.bureau_name,
        categories: profile.donut.slices.map((s) => ({ key: s.code, name: s.name, count: s.count })),
        weeklyTrend: { weeks: profile.weekly.weeks, counts: weeklyCounts },
        topTopics: profile.topTopics.map((t) => ({ key: String(t.tag_id), name: t.name, count: t.count })),
        recentWork: profile.latestArticles.map((a) => ({ title: a.title, date: a.publish_date, url: a.canonical_url })),
        selectedCases: profile.cases.map((c) => ({
          id: c.article_id,
          title: c.title,
          bureau: profile.bureau.bureau_name,
          bureauCode: profile.bureau.bureau_code,
          date: c.publish_date,
          category: meta.get(c.article_id)?.category ?? null,
          topics: meta.get(c.article_id)?.topics ?? [],
          originalUrl: c.canonical_url,
        })),
        latestArticles: profile.latestArticles.map((a) => ({
          id: a.id,
          title: a.title,
          bureau: profile.bureau.bureau_name,
          bureauCode: profile.bureau.bureau_code,
          category: meta.get(a.id)?.category ?? categoryNameById(cats, a.primary_category_id),
          topics: meta.get(a.id)?.topics ?? [],
          publishedAt: a.publish_date,
          originalUrl: a.canonical_url,
        })),
        benchmarks,
        // 对标局：任意一家监管局，口径与 profile.categories / weeklyTrend / topTopics 完全一致。
        peer: peerRow ? {
          code: peerRow.code,
          name: shortName(peerRow.name ?? peerRow.code, peerRow.code),
          total: peerRow.total,
          categories: Object.entries(peerRow.byCategory).map(([key, count]) => ({
            key,
            name: cats.find((x) => x.code === key)?.name ?? key,
            count,
          })),
          weekly: peerRow.weekly,
          topTopics: peerRow.topTopics.map((t) => ({ key: String(t.tag_id), name: t.name, count: t.count })),
        } : null,
      },
    }, `fiscal-view-bureau-${code}-${peerCode}`);
  }));

  // 3) TopicsData
  app.get("/api/fiscal/view/topics", viewHandler(async (req, reply) => {
    const q = strictQuery(req, VIEW_QUERY_KEYS);
    const ctx = await prepareFiscalCtx(toWindowParams(q));
    const [list, hot, cats] = await Promise.all([loadTopicList(), loadHotTopics(ctx), loadCategories()]);

    const topics = list.preset.map((t) => ({
      id: String(t.id), slug: String(t.id), name: t.name, preset: t.is_preset,
      keywords: anyKeywords(t.rule_expr_json), logic: "or" as const, tags: [] as string[],
    }));
    const customTopics = list.custom.map((t) => ({
      id: String(t.id), slug: String(t.id), name: t.name, preset: false,
      keywords: anyKeywords(t.keywords_json), logic: "or" as const, tags: [] as string[],
    }));

    // 当前专题只认接口返回的真实标签定义：关键词一律用 fiscal_tags.rule_expr_json，
    // 不再让前端硬编码文案与后端筛选条件各说各话。
    const requestedTopic = (q.topic || "").slice(0, 80);
    const active = resolveActiveTopic(requestedTopic, topics.filter((t) => t.preset), customTopics);
    // null = URL 指定的专题不存在（或库里没有任何专题）。绝不静默回退到第一个专题，
    // 否则页面标题写着一个专题、数据却是另一个，属于编造。
    const keys = active?.keywords ?? [];
    const activeSlug = active?.id ?? (requestedTopic || null);

    const [trend, bureauCount, relatedRows, repRows, national] = await Promise.all([
      loadCustomTopicTrends(ctx, [{ id: 0, name: active?.name ?? "", keywords_json: { any: keys } }]),
      sql<{ n: number }[]>`
        SELECT count(DISTINCT a.bureau_code)::int AS n FROM fiscal_articles a
        WHERE ${validA()} AND a.publish_date BETWEEN ${ctx.window.start} AND ${ctx.window.end} AND (${keywordMatch(keys)})`,
      sql<{ id: string; title: string; bureau_code: string; bureau_name: string | null; publish_date: string | null; canonical_url: string; primary_category_id: number | null }[]>`
        SELECT a.id, a.title, a.bureau_code, s.bureau_name, a.publish_date::text AS publish_date,
               a.canonical_url, a.primary_category_id
        FROM fiscal_articles a LEFT JOIN fiscal_sources s ON s.bureau_code = a.bureau_code
        WHERE ${validA()} AND a.publish_date BETWEEN ${ctx.window.start} AND ${ctx.window.end} AND (${keywordMatch(keys)})
        ORDER BY a.publish_date DESC NULLS LAST, a.crawled_at DESC LIMIT 10`,
      sql<{ article_id: string; title: string; bureau_code: string; bureau_name: string | null; publish_date: string | null; canonical_url: string; primary_category_id: number | null }[]>`
        SELECT c.article_id, a.title, a.bureau_code, s.bureau_name, a.publish_date::text AS publish_date,
               a.canonical_url, a.primary_category_id
        FROM fiscal_cases c JOIN fiscal_articles a ON a.id = c.article_id
        LEFT JOIN fiscal_sources s ON s.bureau_code = a.bureau_code
        WHERE ${validA()} AND a.publish_date BETWEEN ${ctx.window.start} AND ${ctx.window.end} AND (${keywordMatch(keys)})
        ORDER BY a.publish_date DESC NULLS LAST LIMIT 6`,
      // 全国按周趋势从总览移到本页（第二轮整改 §5：首页保留月度演进，周度明细进二级页面）。
      loadWeeklyTrend(ctx),
    ]);
    const ids = [...relatedRows.map((r) => r.id), ...repRows.map((r) => r.article_id)];
    const meta = await loadArticleMeta(ids, cats);
    const wt = trend[0];

    return sendView(req, reply, {
      coverage: toViewCoverage(ctx),
      topics,
      customTopics,
      activeSlug,
      // 当前生效的专题定义（名称 + 真实关键词）。前端只展示这一份，避免同一页出现两套关键词。
      active: active ? { id: active.id, slug: active.slug, name: active.name, keywords: active.keywords, logic: active.logic } : null,
      nationalWeekly: {
        weeks: national.weeks,
        categories: trendNamedKeys(cats),
        series: Object.fromEntries(national.series.map((x) => [x.code, x.weekly])),
      },
      detail: active ? {
        bureauCount: Number(bureauCount[0]?.n ?? 0),
        weeklyTrend: { weeks: wt?.weeks ?? [], counts: wt?.counts ?? [] },
        keywords: keys,
        relatedArticles: relatedRows.map((r) => ({
          id: r.id,
          title: r.title,
          bureau: r.bureau_name,
          bureauCode: r.bureau_code,
          category: meta.get(r.id)?.category ?? categoryNameById(cats, r.primary_category_id),
          topics: meta.get(r.id)?.topics ?? [],
          publishedAt: r.publish_date,
          originalUrl: r.canonical_url,
        })),
        representativeCases: repRows.map((r) => ({
          id: r.article_id,
          title: r.title,
          bureau: r.bureau_name,
          bureauCode: r.bureau_code,
          date: r.publish_date,
          category: meta.get(r.article_id)?.category ?? categoryNameById(cats, r.primary_category_id),
          topics: meta.get(r.article_id)?.topics ?? [],
          originalUrl: r.canonical_url,
        })),
      } : null,
    }, `fiscal-view-topics-${activeSlug}`);
  }));

  // 4) CasesData
  app.get("/api/fiscal/view/cases", viewHandler(async (req, reply) => {
    const q = strictQuery(req, VIEW_QUERY_KEYS);
    const ctx = await prepareFiscalCtx(toWindowParams(q));
    const { page, limit } = pageLimit(q, 100, 500);
    const [cats, heatmap, topics] = await Promise.all([loadCategories(), loadHeatmap(ctx), loadTopicList()]);
    const filterOptions = buildFilterOptions(cats, heatmap.bureaus, topics.preset.map((t) => t.name));

    // 精确定位：?id=<article_id> 直接返回那一条，不受窗口 / 分页影响（第二轮整改 §6）。
    const focusId = (q.id || "").slice(0, 64);
    if (focusId) {
      const item = await loadCaseById(focusId);
      const meta = await loadArticleMeta(item ? [item.original.article_id] : [], cats);
      return sendView(req, reply, {
        coverage: toViewCoverage(ctx),
        cases: item ? [toFiscalCase(item, meta.get(item.original.article_id)!)] : [],
        filterOptions,
        total: item ? 1 : 0,
        focus: focusId,
        tierCounts: null,
      }, `fiscal-view-cases-id-${focusId}`);
    }

    const cases = await loadCases(ctx, {
      bureau: q.region || q.bureau || undefined,
      category: categoryIdByKey(cats, q.category),
      q: q.q?.trim().slice(0, 120) || undefined,
    }, page, limit);
    const ids = cases.items.map((it) => it.original.article_id);
    const meta = await loadArticleMeta(ids, cats);
    const tierRows = await sql<{ tier: string; n: number }[]>`
      SELECT c.tier, count(*)::int AS n
      FROM fiscal_cases c JOIN fiscal_articles a ON a.id = c.article_id
      WHERE ${validA()} AND a.publish_date BETWEEN ${ctx.window.start} AND ${ctx.window.end}
      GROUP BY 1`;
    return sendView(req, reply, {
      coverage: toViewCoverage(ctx),
      cases: cases.items.map((it) => toFiscalCase(it, meta.get(it.original.article_id)!)),
      filterOptions,
      total: cases.total,
      focus: null,
      tierCounts: Object.fromEntries(tierRows.map((r) => [r.tier, Number(r.n)])),
    }, "fiscal-view-cases");
  }));

  // 5) ArticlesData
  app.get("/api/fiscal/view/articles", viewHandler(async (req, reply) => {
    const q = strictQuery(req, VIEW_QUERY_KEYS);
    const ctx = await prepareFiscalCtx(toWindowParams(q));
    const { page, limit } = pageLimit(q, 50, 200);
    const cats = await loadCategories();
    const result = await searchArticles(ctx, {
      q: q.q?.trim() || undefined,
      bureau: q.bureau || q.region || undefined,
      category: categoryIdByKey(cats, q.category),
      tag: q.topic || undefined,
      sort: q.sort === "collected" ? "collected" : "time",
    }, page, limit);
    const ids = result.items.map((r) => r.id);
    const [meta, heatmap, topics] = await Promise.all([
      loadArticleMeta(ids, cats),
      loadHeatmap(ctx),
      loadTopicList(),
    ]);
    return sendView(req, reply, {
      coverage: toViewCoverage(ctx),
      articles: result.items.map((r) => {
        const m = meta.get(r.id)!;
        return {
          ...articleBrief(r, m),
          aiSummary: r.ai_summary,
          sourceUrls: m.sourceUrls,
        };
      }),
      filterOptions: buildFilterOptions(cats, heatmap.bureaus, topics.preset.map((t) => t.name)),
      page, limit, total: result.total,
      sort: q.sort ?? null,
    }, "fiscal-view-articles");
  }));

  // 6) CollectionData
  app.get("/api/fiscal/view/collection", viewHandler(async (req, reply) => {
    const q = strictQuery(req, VIEW_QUERY_KEYS);
    const ctx = await prepareFiscalCtx(toWindowParams(q));
    const [health, pending, articleCounts, covRows, qualityRows] = await Promise.all([
      loadSiteHealth(),
      loadPendingClassification(),
      sql<{ bureau_code: string; n: number }[]>`
        SELECT a.bureau_code, count(*)::int AS n FROM fiscal_articles a
        WHERE ${validA()} AND a.publish_date BETWEEN ${ctx.window.start} AND ${ctx.window.end}
        GROUP BY 1`,
      // 逐站覆盖：主栏目最近一次作业记录
      sql<CoverageRow[]>`
        WITH latest AS (
          SELECT DISTINCT ON (bureau_code, column_name)
            bureau_code, column_name, is_primary, status, oldest_date, reached_boundary, run_at, pages, items, articles, errors, last_error_json
          FROM fiscal_crawl_coverage
          WHERE window_start <= ${ctx.window.start}
          ORDER BY bureau_code, column_name, run_at DESC
        )
        SELECT bureau_code, column_name, status, oldest_date::text AS oldest, reached_boundary, run_at,
               pages, items, articles, errors, last_error_json->>'message' AS last_error
        FROM latest ORDER BY bureau_code, column_name`,
      sql<{ pending: number; excluded: number; queued: number; valid: number }[]>`
        SELECT
          count(*) FILTER (WHERE classification_status = 'pending')::int AS pending,
          count(*) FILTER (WHERE classification_status = 'excluded')::int AS excluded,
          count(*) FILTER (WHERE review_status = 'queued')::int AS queued,
          count(*) FILTER (WHERE is_business_valid IS TRUE AND classification_status <> 'excluded')::int AS valid
        FROM fiscal_articles`,
    ]);
    const counts = new Map(articleCounts.map((r) => [r.bureau_code, Number(r.n)]));
    const covByBureau = new Map<string, CoverageRow[]>();
    for (const r of covRows) {
      const list = covByBureau.get(r.bureau_code) ?? [];
      list.push(r);
      covByBureau.set(r.bureau_code, list);
    }
    return sendView(req, reply, {
      coverage: toViewCoverage(ctx),
      stats: {
        targetSites: health.sources.filter((s) => !s.is_supplement).length,
        recentlySucceeded: health.sources.filter((s) => !s.is_supplement && (s.status === "ok" || s.status === "partial")).length,
        pendingClassify: pending.pendingJobs,
        failedTasks: pending.failedJobs,
        reviewQueue: Number(qualityRows[0]?.queued ?? 0),
        excludedArticles: Number(qualityRows[0]?.excluded ?? 0),
        validArticles: Number(qualityRows[0]?.valid ?? 0),
        coverageComplete: covRows.filter((r) => r.status === "complete").length,
        coverageColumns: covRows.length,
      },
      sites: health.sources.filter((s) => !s.is_supplement).map((s) => {
        const cov = covByBureau.get(s.bureau_code) ?? [];
        const primary = cov[0];
        return {
          code: s.bureau_code,
          name: s.bureau_name,
          columns: s.declared_pages,
          columnList: cov.map((c) => ({ name: c.column_name, status: c.status, pages: c.pages, items: c.items, oldest: c.oldest })),
          lastSuccessAt: s.last_success_at,
          articles90d: counts.get(s.bureau_code) ?? 0,
          status: siteStatus(s.status),
          failReason: s.last_error,
          coverageStatus: primary ? primary.status : "uncovered",
          coverageOldest: primary?.oldest ?? null,
          coverageRunAt: primary ? beijingStamp(primary.run_at) : null,
          coverageErrors: cov.reduce((a, c) => a + Number(c.errors ?? 0), 0),
          coverageEvidence: primary
            ? `抓取 ${cov.reduce((a, c) => a + Number(c.pages ?? 0), 0)} 页 / 列表 ${cov.reduce((a, c) => a + Number(c.items ?? 0), 0)} 条 / 最旧 ${primary.oldest ?? "—"}${primary.reached_boundary ? " / 已翻到窗口起点" : ""}`
            : "无覆盖作业记录",
        };
      }),
    }, "fiscal-view-collection");
  }));

  // --- write paths (session + CSRF + audit) ---------------------------------

  // retry-failed: real SQL. Reset failed/pending classification jobs to pending, report real affected rows.
  app.post("/api/fiscal/collection/retry-failed", adminHandler(async (req, reply, admin) => {
    const result = await sql`
      UPDATE fiscal_classification_jobs SET status = 'pending', error_msg = NULL, updated_at = now()
      WHERE status IN ('failed', 'pending')`;
    const affected = result.count;
    await audit(actorOf(admin), "fiscal.collection.retry_failed", "fiscal-collection:retry-failed", null, null, { affected }, req.requestId);
    return reply.header("Cache-Control", "no-store").send({ ok: true, affected, message: `已重置 ${affected} 个失败/待分类任务为 pending。` });
  }));

  // reclassify: real SQL. Reset jobs to pending, skipping articles with manual_override = true.
  app.post("/api/fiscal/collection/reclassify", adminHandler(async (req, reply, admin) => {
    const result = await sql`
      UPDATE fiscal_classification_jobs j SET status = 'pending', error_msg = NULL, updated_at = now()
      WHERE j.status IN ('failed', 'pending', 'done')
        AND NOT EXISTS (SELECT 1 FROM fiscal_articles a WHERE a.id = j.article_id AND a.manual_override = true)`;
    const affected = result.count;
    await audit(actorOf(admin), "fiscal.collection.reclassify", "fiscal-collection:reclassify", null, null, { affected, skippedManualOverride: true }, req.requestId);
    return reply.header("Cache-Control", "no-store").send({ ok: true, affected, message: `已将 ${affected} 个分类任务重置为 pending（跳过人工修正过的文章）。` });
  }));

  // classify: real SQL reuse of the override semantics (category name/code -> primary_category_id).
  app.post("/api/fiscal/articles/:id/classify", adminHandler(async (req, reply, admin) => {
    const id = (req.params as { id: string }).id;
    if (!/^[a-zA-Z0-9_-]{1,120}$/.test(id)) return sendProblem(req, reply, { status: 404, code: "not_found", detail: "article not found" });
    const b = (req.body ?? {}) as Record<string, unknown>;
    const name = typeof b.category === "string" ? b.category.trim() : "";
    const cats = await sql<{ id: number; name: string; code: string }[]>`SELECT id, name, code FROM fiscal_categories`;
    const match = name ? cats.find((c) => c.name === name || c.code === name) : undefined;
    if (name && !match) return sendProblem(req, reply, { status: 400, code: "invalid_request", detail: "unknown category" });
    const result = await sql`UPDATE fiscal_articles SET primary_category_id = ${match ? match.id : null}, manual_override = true WHERE id = ${id}`;
    if (!result.count) return sendProblem(req, reply, { status: 404, code: "not_found", detail: "article not found" });
    await audit(actorOf(admin), "fiscal.article.classify", `fiscal-article:${id}`, null,
      null, { primary_category_id: match ? match.id : null, manual_override: true }, req.requestId);
    return reply.header("Cache-Control", "no-store").send({ ok: true, affected: result.count, message: `分类已修正为${match ? match.name : "未分类"}。` });
  }));

  // The following cannot run safely inside the API container. Point at the 08:20 WorkBuddy
  // automation and the operations manual; never fabricate a run id or a backup path.
  const unimplemented: Record<string, { subject: string; detail: string }> = {
    "/api/fiscal/collection/incremental": {
      subject: "fiscal-collection:incremental",
      detail: "全量增量采集由 08:20 的 WorkBuddy 定时任务（automation）驱动，API 容器内不执行采集脚本；请按运维手册「采集调度」章节手动触发，本接口不返回伪造的 run_id。",
    },
    "/api/fiscal/collection/backup": {
      subject: "fiscal-collection:backup",
      detail: "数据库备份由宿主运维脚本按运维手册「备份与恢复」章节执行，API 容器内不执行 pg_dump，也不返回伪造的备份路径。",
    },
  };
  for (const [path, info] of Object.entries(unimplemented)) {
    app.post(path, adminHandler(async (req, reply, admin) => {
      await audit(actorOf(admin), "fiscal.collection.unimplemented_requested", info.subject, null, null,
        { path, implemented: false }, req.requestId);
      return sendProblem(req, reply, { status: 501, code: "not_implemented", title: "Not Implemented", detail: info.detail });
    }));
  }

  app.post("/api/fiscal/collection/sites/:code/recollect", adminHandler(async (req, reply, admin) => {
    const code = (req.params as { code: string }).code;
    await audit(actorOf(admin), "fiscal.collection.unimplemented_requested", `fiscal-collection:site:${code}`, null, null,
      { path: req.raw.url?.split("?")[0], code, implemented: false }, req.requestId);
    return sendProblem(req, reply, {
      status: 501, code: "not_implemented", title: "Not Implemented",
      detail: `单站重采（${code}）由 08:20 WorkBuddy automation 与运维手册「单站重采」流程执行，API 容器内不触发抓取，也不伪造执行结果。`,
    });
  }));
}
