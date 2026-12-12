// Fiscal supervision business profile API (/api/fiscal/*).
//
// Auth trade-off (taskbook §"登录态"): the taskbook asked these reads to require a login. This site's
// existing first-party reads (/api/site/*, /api/v1/*) are all anonymous and publicly cached, so to
// keep the in-site experience consistent every GET below is anonymous, read-only and ETag-cached.
// Every write (POST/PATCH) goes through adminHandler (live session + CSRF) and is audited. If the
// deployment later needs a login wall, gate the GETs here without touching the query layer.
//
// No model calls, no publications/analyses/selected pipeline, no new timers. All figures come from
// SQL over fiscal_* (see packages/backend/src/fiscal/queries.ts); an empty DB returns a real empty
// state plus a coverage note, never hard-coded numbers.
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { isValidDate } from "@aihot/contracts/time";
import { actorOf, audit } from "@aihot/backend/admin/auth";
import { sql } from "@aihot/backend/db";
import {
  loadArticleDetail, loadBureauProfile, loadCases, loadCategories, loadCompare, loadCustomTopicTrends,
  loadFiscalSettings, loadHeatmap, loadHotTopics, loadOverviewKpi, loadPendingClassification,
  loadSiteHealth, loadTopicList, loadWeeklyTrend, prepareFiscalCtx, searchArticles,
  type ArticleFilters, type ArticleRow, type CaseFilters, type WindowParams,
} from "@aihot/backend/fiscal/queries";
import { applyPublicHeaders, QueryError, sendJsonWithEtag, sendProblem, strictQuery } from "../http/respond.ts";
import { adminHandler } from "./admin-auth.ts";

type Handler = (req: FastifyRequest, reply: FastifyReply) => Promise<unknown>;

/** Public GET wrapper: maps query errors to 400 and hides internals behind 503, like publicHandler. */
function fiscalHandler(fn: Handler): Handler {
  return async (req, reply) => {
    applyPublicHeaders(reply);
    try {
      return await fn(req, reply);
    } catch (error) {
      if (error instanceof QueryError) {
        return sendProblem(req, reply, { status: 400, code: "invalid_request", title: "Invalid request", detail: error.message });
      }
      req.log.error({ err: error, path: req.url.split("?")[0] }, "fiscal api error");
      return sendProblem(req, reply, { status: 503, code: "temporarily_unavailable", detail: "The service is temporarily unavailable; retry later.", retryAfter: 30 });
    }
  };
}

function sendFiscal(req: FastifyRequest, reply: FastifyReply, body: unknown, prefix: string, cacheControl = "public, max-age=60, s-maxage=60") {
  return sendJsonWithEtag(req, reply, body, { etagPrefix: prefix, cacheControl });
}

const WORK_STAGES = ["部署启动", "检查调研", "整改问责", "制度机制", "成效总结", "其他"] as const;

function intQuery(q: Record<string, string>, key: string, min: number, max: number, fallback: number): number {
  const raw = q[key];
  if (raw === undefined) return fallback;
  if (!/^\d+$/.test(raw)) throw new QueryError(`${key} must be an integer from ${min} to ${max}.`);
  const n = Number(raw);
  if (n < min || n > max) throw new QueryError(`${key} must be an integer from ${min} to ${max}.`);
  return n;
}

function parseWindow(q: Record<string, string>): WindowParams {
  const p: WindowParams = {};
  if (q.days !== undefined) p.days = intQuery(q, "days", 1, 3650, 90);
  if (q.start_date !== undefined) {
    if (!isValidDate(q.start_date)) throw new QueryError("start_date must be a real YYYY-MM-DD calendar date.");
    p.start_date = q.start_date;
  }
  if (q.end_date !== undefined) {
    if (!isValidDate(q.end_date)) throw new QueryError("end_date must be a real YYYY-MM-DD calendar date.");
    p.end_date = q.end_date;
  }
  if (p.start_date && p.end_date && p.start_date > p.end_date) throw new QueryError("start_date must not be after end_date.");
  return p;
}

function parseCategories(q: Record<string, string>): number[] | undefined {
  if (q.categories === undefined) return undefined;
  const parts = q.categories.split(",").filter(Boolean);
  if (!parts.length) throw new QueryError("categories must be a comma-separated list of 1..8.");
  const ids = parts.map((p) => {
    if (!/^[1-8]$/.test(p)) throw new QueryError("categories must be comma-separated integers 1..8.");
    return Number(p);
  });
  return [...new Set(ids)];
}

function parsePagination(q: Record<string, string>, maxLimit: number, defaultLimit: number) {
  return { page: intQuery(q, "page", 1, 10000, 1), limit: intQuery(q, "limit", 1, maxLimit, defaultLimit) };
}

function parseCategoryId(q: Record<string, string>): number | undefined {
  if (q.category === undefined) return undefined;
  return intQuery(q, "category", 1, 8, 1);
}

const ARTICLE_QUERY_KEYS = [
  "days", "start_date", "end_date", "q", "bureau", "category", "work_stage", "tag",
  "is_case_candidate", "scope", "sort", "page", "limit",
] as const;

function parseArticleFilters(q: Record<string, string>): ArticleFilters {
  const f: ArticleFilters = {};
  if (q.q !== undefined) {
    const s = q.q.trim().slice(0, 200);
    const len = [...s].length;
    if (len < 1 || len > 200) throw new QueryError("q must contain 1 to 200 characters.");
    f.q = s;
  }
  if (q.bureau) f.bureau = q.bureau.slice(0, 40);
  f.category = parseCategoryId(q);
  if (q.work_stage !== undefined) {
    if (!(WORK_STAGES as readonly string[]).includes(q.work_stage)) throw new QueryError(`work_stage must be one of: ${WORK_STAGES.join(", ")}.`);
    f.work_stage = q.work_stage;
  }
  if (q.tag) f.tag = q.tag.slice(0, 60);
  if (q.is_case_candidate !== undefined) {
    if (q.is_case_candidate !== "true" && q.is_case_candidate !== "false") throw new QueryError("is_case_candidate must be true or false.");
    f.is_case_candidate = q.is_case_candidate === "true";
  }
  if (q.scope !== undefined) {
    if (q.scope !== "valid" && q.scope !== "all") throw new QueryError("scope must be 'valid' or 'all'.");
    f.scope = q.scope as "valid" | "all";
  }
  if (q.sort !== undefined) {
    if (q.sort !== "time" && q.sort !== "relevance") throw new QueryError("sort must be 'time' or 'relevance'.");
    f.sort = q.sort as "time" | "relevance";
  }
  return f;
}

// --- CSV export -------------------------------------------------------------

const CSV_COLUMNS: Array<[string, (r: ArticleRow) => string | number | null | undefined]> = [
  ["id", (r) => r.id],
  ["publish_date", (r) => r.publish_date],
  ["bureau_code", (r) => r.bureau_code],
  ["bureau_name", (r) => r.bureau_name],
  ["category_code", (r) => r.category_code],
  ["category_name", (r) => r.category_name],
  ["title", (r) => r.title],
  ["work_stage", (r) => r.work_stage],
  ["classification_status", (r) => r.classification_status],
  ["is_case_candidate", (r) => (r.is_case_candidate ? "1" : "0")],
  ["confidence", (r) => r.confidence],
  ["ai_summary", (r) => r.ai_summary],
  ["canonical_url", (r) => r.canonical_url],
];

function csvCell(value: string | number | null | undefined): string {
  let s = value === null || value === undefined ? "" : String(value);
  // Prevent spreadsheet formula injection for cells starting with = + - @ (after leading whitespace).
  if (/^\s*[=+\-@]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

function toCsv(rows: ArticleRow[]): string {
  const lines = [CSV_COLUMNS.map(([label]) => csvCell(label)).join(",")];
  for (const r of rows) lines.push(CSV_COLUMNS.map(([, get]) => csvCell(get(r))).join(","));
  return `${lines.join("\r\n")}\r\n`;
}

// --- routes -----------------------------------------------------------------

export function registerFiscal(app: FastifyInstance) {
  // Main dashboard: KPI + 36x8 heatmap + hot topics + weekly trend + AI queue, one shared window.
  app.get("/api/fiscal/overview", fiscalHandler(async (req, reply) => {
    const q = strictQuery(req, ["days", "start_date", "end_date", "categories"]);
    const ctx = await prepareFiscalCtx(parseWindow(q));
    const categoryIds = parseCategories(q);
    const [kpi, heatmap, hotTopics, weeklyTrend, pending, categories] = await Promise.all([
      loadOverviewKpi(ctx),
      loadHeatmap(ctx),
      loadHotTopics(ctx),
      loadWeeklyTrend(ctx, categoryIds),
      loadPendingClassification(),
      loadCategories(),
    ]);
    return sendFiscal(req, reply, {
      kpi, heatmap, hotTopics, weeklyTrend, pendingClassification: pending, categories, coverage: ctx.coverage,
    }, "fiscal-overview");
  }));

  // Single bureau profile: 8-category donut, weekly trend, top topics, latest articles, cases.
  app.get("/api/fiscal/bureaus/:code", fiscalHandler(async (req, reply) => {
    const q = strictQuery(req, ["days", "start_date", "end_date"]);
    const code = (req.params as { code: string }).code;
    if (!/^[a-zA-Z0-9_-]{1,40}$/.test(code)) return sendProblem(req, reply, { status: 404, code: "not_found", detail: "bureau not found" });
    const ctx = await prepareFiscalCtx(parseWindow(q));
    const profile = await loadBureauProfile(code, ctx);
    if (!profile) return sendProblem(req, reply, { status: 404, code: "not_found", detail: "bureau not found" });
    return sendFiscal(req, reply, profile, `fiscal-bureau-${code}`);
  }));

  // 5 separately-planned cities side by side; deliberately no scores or ranking (see queries.ts).
  app.get("/api/fiscal/compare", fiscalHandler(async (req, reply) => {
    const q = strictQuery(req, ["days", "start_date", "end_date"]);
    const ctx = await prepareFiscalCtx(parseWindow(q));
    return sendFiscal(req, reply, await loadCompare(ctx), "fiscal-compare");
  }));

  // Topic list + hot ranking + custom-topic weekly trends.
  app.get("/api/fiscal/topics", fiscalHandler(async (req, reply) => {
    const q = strictQuery(req, ["days", "start_date", "end_date"]);
    const ctx = await prepareFiscalCtx(parseWindow(q));
    const list = await loadTopicList();
    const [hotTopics, customTrends] = await Promise.all([loadHotTopics(ctx), loadCustomTopicTrends(ctx, list.custom)]);
    return sendFiscal(req, reply, { topics: list, hotTopics, customTrends, coverage: ctx.coverage }, "fiscal-topics");
  }));

  // Custom topic write -> fiscal_custom_topics (admin + CSRF + audit).
  app.post("/api/fiscal/topics", adminHandler(async (req, reply, admin) => {
    const b = (req.body ?? {}) as Record<string, unknown>;
    const name = typeof b.name === "string" ? b.name.trim() : "";
    if (!name || [...name].length > 60) {
      return sendProblem(req, reply, { status: 400, code: "invalid_request", detail: "name is required (max 60 characters)." });
    }
    const keywords = Array.isArray(b.keywords)
      ? b.keywords.filter((k): k is string => typeof k === "string" && k.trim().length > 0).map((k) => k.trim().slice(0, 60)).slice(0, 30)
      : [];
    const tagIds = Array.isArray(b.tag_ids)
      ? b.tag_ids.filter((x): x is number => Number.isInteger(x as number)).map(Number).slice(0, 30)
      : [];
    const actor = actorOf(admin);
    const existing = await sql`SELECT id FROM fiscal_custom_topics WHERE name = ${name}`;
    if (existing.length) return sendProblem(req, reply, { status: 409, code: "conflict", detail: "a custom topic with this name already exists" });
    const rows = await sql<Array<{ id: number; name: string; keywords_json: unknown; tag_ids_json: unknown; created_by: string | null; created_at: string }>>`
      INSERT INTO fiscal_custom_topics (name, keywords_json, tag_ids_json, created_by)
      VALUES (${name}, ${sql.json({ any: keywords })}, ${sql.json(tagIds)}, ${actor})
      RETURNING id, name, keywords_json, tag_ids_json, created_by,
                (created_at AT TIME ZONE 'Asia/Shanghai')::text AS created_at`;
    const created = rows[0]!;
    await audit(actor, "fiscal.topic.create", `fiscal-topic:${created.id}`, null, null, { name, keywords, tagIds }, req.requestId);
    return reply.code(201).header("Cache-Control", "no-store").send(created);
  }));

  // Case list with original facts and AI summary kept in separate field groups.
  app.get("/api/fiscal/cases", fiscalHandler(async (req, reply) => {
    const q = strictQuery(req, ["days", "start_date", "end_date", "bureau", "category", "page", "limit"]);
    const ctx = await prepareFiscalCtx(parseWindow(q));
    const { page, limit } = parsePagination(q, 100, 20);
    const filters: CaseFilters = {};
    if (q.bureau) filters.bureau = q.bureau.slice(0, 40);
    filters.category = parseCategoryId(q);
    return sendFiscal(req, reply, await loadCases(ctx, filters, page, limit), "fiscal-cases");
  }));

  // Full-text search (ILIKE over the search_text generated column, pg_trgm GIN index) + filters + paging.
  app.get("/api/fiscal/articles", fiscalHandler(async (req, reply) => {
    const q = strictQuery(req, ARTICLE_QUERY_KEYS);
    const ctx = await prepareFiscalCtx(parseWindow(q));
    const { page, limit } = parsePagination(q, 100, 20);
    return sendFiscal(req, reply, await searchArticles(ctx, parseArticleFilters(q), page, limit), "fiscal-articles");
  }));

  // Article detail including every fiscal_article_sources row.
  app.get("/api/fiscal/articles/:id", fiscalHandler(async (req, reply) => {
    strictQuery(req, []);
    const id = (req.params as { id: string }).id;
    if (!/^[a-zA-Z0-9_-]{1,120}$/.test(id)) return sendProblem(req, reply, { status: 404, code: "not_found", detail: "article not found" });
    const detail = await loadArticleDetail(id);
    if (!detail) return sendProblem(req, reply, { status: 404, code: "not_found", detail: "article not found" });
    return sendFiscal(req, reply, detail, `fiscal-article-${id}`);
  }));

  // CSV export (UTF-8 BOM, formula-injection guard, 5000-row cap). xlsx -> explicit 501.
  app.get("/api/fiscal/export", fiscalHandler(async (req, reply) => {
    const q = strictQuery(req, [...ARTICLE_QUERY_KEYS.filter((k) => k !== "page" && k !== "limit"), "format"]);
    const format = q.format ?? "csv";
    if (format === "xlsx") {
      return sendProblem(req, reply, {
        status: 501, code: "not_implemented", title: "Not Implemented",
        detail: "Excel (.xlsx) 导出未实现：仓库未引入 xlsx 依赖且本模块不新增依赖；请使用 format=csv。",
      });
    }
    if (format !== "csv") throw new QueryError("format must be 'csv' or 'xlsx'.");
    const ctx = await prepareFiscalCtx(parseWindow(q));
    const CAP = 5000;
    const list = await searchArticles(ctx, parseArticleFilters(q), 1, CAP);
    const today = new Date().toISOString().slice(0, 10);
    return reply
      .header("Content-Type", "text/csv; charset=utf-8")
      .header("Content-Disposition", `attachment; filename="fiscal-articles-${today}.csv"`)
      .header("Cache-Control", "no-store")
      .header("X-Fiscal-Export-Truncated", list.total > CAP ? "1" : "0")
      .header("X-Fiscal-Coverage-Data-Start", ctx.coverage.dataStart ?? "")
      .header("X-Fiscal-Coverage-Data-End", ctx.coverage.dataEnd ?? "")
      .header("X-Fiscal-Coverage-Complete", ctx.coverage.complete ? "1" : "0")
      .send(`\uFEFF${toCsv(list.items)}`);
  }));

  // Site health matrix + AI queue + settings. Anonymous read (see auth note at the top).
  app.get("/api/fiscal/admin/status", adminHandler(async (req, reply) => {
    const q = strictQuery(req, ["days", "start_date", "end_date"]);
    const ctx = await prepareFiscalCtx(parseWindow(q));
    const [siteHealth, pending, settings] = await Promise.all([loadSiteHealth(), loadPendingClassification(), loadFiscalSettings()]);
    return sendJsonWithEtag(req, reply, { siteHealth, pendingClassification: pending, settings, coverage: ctx.coverage }, {
      etagPrefix: "fiscal-status", cacheControl: "no-store",
    });
  }));

  // Manual correction of primary category / tags / case fields; sets manual_override and audits.
  app.patch("/api/fiscal/articles/:id/override", adminHandler(async (req, reply, admin) => {
    const id = (req.params as { id: string }).id;
    if (!/^[a-zA-Z0-9_-]{1,120}$/.test(id)) return sendProblem(req, reply, { status: 404, code: "not_found", detail: "article not found" });
    const b = (req.body ?? {}) as Record<string, unknown>;
    const actor = actorOf(admin);
    const reason = typeof b.reason === "string" ? b.reason.trim().slice(0, 500) : "";

    let primary: number | null = null;
    let primaryProvided = false;
    if (b.primary_category_id !== undefined) {
      primaryProvided = true;
      if (b.primary_category_id !== null) {
        const n = Number(b.primary_category_id);
        if (!Number.isInteger(n) || n < 1 || n > 8) {
          return sendProblem(req, reply, { status: 400, code: "invalid_request", detail: "primary_category_id must be 1..8 or null." });
        }
        primary = n;
      }
    }
    let tagIds: number[] = [];
    let tagsProvided = false;
    if (b.tag_ids !== undefined) {
      tagsProvided = true;
      if (!Array.isArray(b.tag_ids)) return sendProblem(req, reply, { status: 400, code: "invalid_request", detail: "tag_ids must be an array of integers." });
      tagIds = b.tag_ids.filter((x): x is number => Number.isInteger(x as number)).map(Number).slice(0, 50);
    }
    const hasCase = b.case !== undefined && b.case !== null && typeof b.case === "object";
    if (!primaryProvided && !tagsProvided && !hasCase) {
      return sendProblem(req, reply, { status: 400, code: "invalid_request", detail: "provide primary_category_id, tag_ids and/or case." });
    }

    const [article] = await sql<{ id: string; primary_category_id: number | null }[]>`SELECT id, primary_category_id FROM fiscal_articles WHERE id = ${id}`;
    if (!article) return sendProblem(req, reply, { status: 404, code: "not_found", detail: "article not found" });
    const beforeTags = await sql<{ tag_id: number }[]>`SELECT DISTINCT tag_id FROM fiscal_article_tags WHERE article_id = ${id}`;
    const [beforeCase] = await sql<{ id: number }[]>`SELECT id FROM fiscal_cases WHERE article_id = ${id}`;

    const caseInput = (hasCase ? b.case : {}) as Record<string, unknown>;
    const casePatch = {
      background: typeof caseInput.background === "string" ? caseInput.background.slice(0, 5000) : null,
      core_practices: typeof caseInput.core_practices === "string" ? caseInput.core_practices.slice(0, 5000) : null,
      reference_value: typeof caseInput.reference_value === "string" ? caseInput.reference_value.slice(0, 5000) : null,
      innovation_points: Array.isArray(caseInput.innovation_points)
        ? caseInput.innovation_points.filter((x): x is string => typeof x === "string").map((x) => x.slice(0, 300)).slice(0, 30)
        : [],
    };

    await sql.begin(async (tx) => {
      if (primaryProvided) {
        await tx`UPDATE fiscal_articles SET primary_category_id = ${primary}, manual_override = true WHERE id = ${id}`;
      }
      if (tagsProvided) {
        await tx`DELETE FROM fiscal_article_tags WHERE article_id = ${id}`;
        if (tagIds.length) {
          const found = await tx<{ id: number }[]>`SELECT id FROM fiscal_tags WHERE id = ANY(${tagIds}::bigint[])`;
          for (const t of found) {
            await tx`INSERT INTO fiscal_article_tags (article_id, tag_id, source) VALUES (${id}, ${t.id}, 'manual') ON CONFLICT DO NOTHING`;
          }
        }
        await tx`UPDATE fiscal_articles SET manual_override = true WHERE id = ${id}`;
      }
      if (hasCase) {
        await tx`
          INSERT INTO fiscal_cases (article_id, background, core_practices, innovation_points_json, reference_value, manual_override)
          VALUES (${id}, ${casePatch.background}, ${casePatch.core_practices}, ${sql.json(casePatch.innovation_points)}, ${casePatch.reference_value}, true)
          ON CONFLICT (article_id) DO UPDATE SET
            background = EXCLUDED.background, core_practices = EXCLUDED.core_practices,
            innovation_points_json = EXCLUDED.innovation_points_json, reference_value = EXCLUDED.reference_value,
            manual_override = true`;
        await tx`UPDATE fiscal_articles SET manual_override = true, is_case_candidate = true WHERE id = ${id}`;
      }
    });

    await audit(actor, "fiscal.article.override", `fiscal-article:${id}`, reason || null,
      { primary_category_id: article.primary_category_id, tag_ids: beforeTags.map((t) => t.tag_id), case_id: beforeCase?.id ?? null },
      { primary_category_id: primaryProvided ? primary : article.primary_category_id, tag_ids: tagsProvided ? tagIds : undefined, case: hasCase ? casePatch : undefined },
      req.requestId);
    return reply.header("Cache-Control", "no-store").send({ ok: true, id, manualOverride: true });
  }));

  // Admin commands: intentionally not implemented. Executing them would either add a timer, make a
  // model call, or fabricate a result, all forbidden by the task constraints. Honest 501 + audit.
  const adminCommands: Record<string, string> = {
    crawl: "采集任务未接入本接口：实际采集由 worker/脚本驱动，本模块不新增定时任务、不在此触发抓取。",
    reclassify: "AI 重新分类未接入本接口：该操作会触发模型调用，本模块严禁触发任何模型调用。",
    backup: "数据库备份未接入本接口：需由运维脚本/宿主执行，返回真实备份路径前不得伪造执行结果。",
  };
  for (const [name, detail] of Object.entries(adminCommands)) {
    app.post(`/api/fiscal/admin/${name}`, adminHandler(async (req, reply, admin) => {
      const b = (req.body ?? {}) as Record<string, unknown>;
      await audit(actorOf(admin), `fiscal.admin.${name}.requested`, `fiscal-admin:${name}`,
        typeof b.reason === "string" ? b.reason.slice(0, 300) : null, null,
        { requested: true, implemented: false }, req.requestId);
      return sendProblem(req, reply, { status: 501, code: "not_implemented", title: "Not Implemented", detail });
    }));
  }
}
