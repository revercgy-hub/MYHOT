// 财政监管业务画像 /fiscal。
// SSR loader 只经 HTTP 读 /api/fiscal/*（读者打开页面不触发任何模型调用），按 ?view= 分派到对应接口，
// 把接口返回的 coverage 显示在页首；接口空数据 / 报错时返回真实错误态，绝不编造统计值。
// 管理动作所需的 x-csrf-token 通过 /api/admin/me 读取（仅转发本请求 cookie，不跳登录、不假装权限）。
import { useMemo, type ReactNode } from "react";
import { useLoaderData, useNavigation, useRevalidator, useSearchParams } from "react-router";
import { apiGet, ApiError } from "../lib/api.server";
import { pageMeta } from "../lib/seo";
import { PillTabs } from "../components/ui/Tabs";
import { CoverageBanner, ErrorBlock, RangePicker } from "../components/fiscal/ui";
import { OverviewView, BureauView, TopicsView, CasesView, CollectionView } from "../components/fiscal/Views";
import { ArticlesView } from "../components/fiscal/ArticleTable";
import {
  VIEWS, DEFAULT_VIEW, DEFAULT_RANGE,
  type ViewKey, type Coverage, type AuthInfo, type ApiErrorInfo, type FiscalNav, type ViewCtx,
  type OverviewData, type BureauData, type TopicsData, type CasesData, type ArticlesData, type CollectionData,
} from "../components/fiscal/types";

const API_BASE = process.env.API_BASE_URL || "http://127.0.0.1:3001";

const API_PATH: Record<ViewKey, string> = {
  overview: "/api/fiscal/view/overview",
  bureau: "/api/fiscal/view/bureau",
  topics: "/api/fiscal/view/topics",
  cases: "/api/fiscal/view/cases",
  articles: "/api/fiscal/view/articles",
  collection: "/api/fiscal/view/collection",
};

const VIEW_SET = new Set<string>(VIEWS.map((v) => v.key));

function parseView(v: string | null): ViewKey {
  return v && VIEW_SET.has(v) ? (v as ViewKey) : DEFAULT_VIEW;
}

/** 转发访问者自身 cookie 读管理会话，拿 csrf；401 / 任何异常都当作未登录，绝不重定向、不抛错。 */
async function readAuth(request: Request): Promise<AuthInfo> {
  try {
    const res = await fetch(`${API_BASE}/api/admin/me`, {
      headers: { accept: "application/json", cookie: request.headers.get("cookie") ?? "", "user-agent": request.headers.get("user-agent") ?? "" },
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(8000)]),
    });
    if (!res.ok) return { loggedIn: false, csrf: null };
    const j = (await res.json()) as { csrf?: unknown };
    const csrf = typeof j?.csrf === "string" && j.csrf ? j.csrf : null;
    return { loggedIn: csrf !== null, csrf };
  } catch {
    return { loggedIn: false, csrf: null };
  }
}

export async function loader({ request }: { request: Request }) {
  const url = new URL(request.url);
  const view = parseView(url.searchParams.get("view"));
  // 地区速览和矩阵排序是前端状态，不属于接口查询条件。
  const q = new URLSearchParams(url.search);
  for (const key of ["view", "heatCategory", "heatSort", "previewBureau"]) q.delete(key);
  if (!q.has("range")) q.set("range", DEFAULT_RANGE);
  const qs = q.toString();
  const path = `${API_PATH[view]}${qs ? `?${qs}` : ""}`;

  const [result, auth] = await Promise.all([
    apiGet<unknown>(path, { signal: request.signal }).then(
      (data) => ({ ok: true as const, data }),
      (e: unknown) => ({ ok: false as const, e }),
    ),
    readAuth(request),
  ]);

  if (!result.ok) {
    const message = result.e instanceof ApiError
      ? `接口 ${path} 返回 ${result.e.status}${result.e.code ? `（${result.e.code}）` : ""}。请检查后端服务与接口是否已实现。`
      : `无法连接数据接口 ${path}，请稍后再试或检查后端服务。`;
    return { view, coverage: null as Coverage | null, error: { status: result.e instanceof ApiError ? result.e.status : 0, message } as ApiErrorInfo, raw: null as unknown, auth };
  }

  const obj = result.data !== null && typeof result.data === "object" && !Array.isArray(result.data)
    ? (result.data as { coverage?: Coverage })
    : {};
  return { view, coverage: obj.coverage ?? null, error: null as ApiErrorInfo | null, raw: result.data as unknown, auth };
}

export function meta() {
  return pageMeta({ title: "财政监管业务画像", description: "全国 35 家财政部监管局及主站转载补充的业务动态、专题与特色案例监测；数据覆盖范围与统计数字均来自实时接口。", path: "/fiscal" });
}

/** 页面内嵌会话的 x-csrf-token，禁止共享缓存，避免令牌进入 CDN / 代理缓存。 */
export function headers() {
  return { "Cache-Control": "private, no-store" };
}

export default function FiscalPage() {
  const { view, coverage, error, raw, auth } = useLoaderData<typeof loader>();
  const [searchParams] = useSearchParams();
  const revalidator = useRevalidator();
  const navigation = useNavigation();

  const liveParams = useMemo(() => {
    const o: Record<string, string> = {};
    searchParams.forEach((v, k) => { o[k] = v; });
    return o;
  }, [searchParams]);

  const nav: FiscalNav = useMemo(() => {
    const href = (overrides: Record<string, string | null | undefined>) => {
      const sp = new URLSearchParams(searchParams);
      for (const [k, v] of Object.entries(overrides)) {
        if (v === null || v === undefined || v === "") sp.delete(k);
        else sp.set(k, v);
      }
      if (!sp.has("view")) sp.set("view", view);
      if (sp.get("view") !== "overview") {
        for (const key of ["heat", "heatCategory", "heatSort", "previewBureau"]) sp.delete(key);
      }
      return `/fiscal?${sp.toString()}`;
    };
    // 切换视图时清掉视图内临时筛选，保留全局时间范围 range/from/to，使链接可分享。
    const viewHref = (v: ViewKey) => href({ view: v, page: null, limit: null, bureau: null, category: null, region: null, topic: null, q: null, date: null, sort: null });
    return { view, params: liveParams, href, viewHref };
  }, [searchParams, view, liveParams]);

  const ctx: ViewCtx = {
    nav,
    coverage: coverage ?? null,
    error: error ?? null,
    auth,
    csrf: auth.csrf,
    revalidate: () => revalidator.revalidate(),
  };

  let body: ReactNode;
  switch (view) {
    case "overview": body = <OverviewView data={(raw ?? {}) as OverviewData} ctx={ctx} />; break;
    case "bureau": body = <BureauView data={(raw ?? {}) as BureauData} ctx={ctx} />; break;
    case "topics": body = <TopicsView data={(raw ?? {}) as TopicsData} ctx={ctx} />; break;
    case "cases": body = <CasesView data={(raw ?? {}) as CasesData} ctx={ctx} />; break;
    case "articles": body = <ArticlesView key={searchParams.toString()} data={(raw ?? {}) as ArticlesData} ctx={ctx} />; break;
    case "collection": body = <CollectionView data={(raw ?? {}) as CollectionData} ctx={ctx} />; break;
  }

  const busy = navigation.state === "loading" && navigation.location?.pathname === "/fiscal";

  return (
    <div className="pb-10">
      <header className="pb-4 pt-5 lg:pt-1">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          <div>
            <h1 className="text-[24px] font-semibold leading-[1.3] text-ink lg:text-[26px]">财政监管业务画像</h1>
            <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed text-ink-3">
              查看全国 35 家监管局的公开动态与业务分布。发文量不代表实际工作量或履职质量。
            </p>
          </div>
        </div>
        <div className="mt-4"><CoverageBanner coverage={coverage ?? null} /></div>
      </header>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <PillTabs
          items={VIEWS.map((v) => ({ key: v.key, label: v.label, to: nav.viewHref(v.key) }))}
          active={view}
          layoutId="fiscal-views"
          size="md"
          label="视图切换"
          className="min-w-0"
        />
        <RangePicker nav={nav} />
      </div>

      {error && <div className="mb-4"><ErrorBlock status={error.status} message={error.message} /></div>}

      {!error && <div aria-busy={busy} className={`transition-opacity duration-200 ${busy ? "opacity-50" : ""}`}>{body}</div>}
    </div>
  );
}
