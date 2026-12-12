import { SITE, withSubject } from "@aihot/industry/site";
import { Link, useLoaderData, useNavigation, useSearchParams } from "react-router";
import type { Route } from "./+types/all";
import { parsePoolDates, type PoolResponse } from "@aihot/contracts/site";
import { isCategoryKey, isChannelKey } from "@aihot/contracts/taxonomy";
import { loadOr404, queryString } from "../lib/api.server";
import { listPath, pageMeta } from "../lib/seo";
import { CategoryTabs, DateRangeFilter, SearchField } from "../features/feed/Filters";
import { PillTabs } from "../components/ui/Tabs";
import { DayList, Pagination } from "../features/feed/DayList";
import { EmptyState } from "../components/ui/Page";
import { RingMark } from "../components/Logo";

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const channelParam = url.searchParams.get("channel") ?? "all";
  const categoryParam = url.searchParams.get("category");
  const channel = isChannelKey(channelParam) ? channelParam : "all";
  const category = categoryParam && isCategoryKey(categoryParam) ? categoryParam : null;
  const tag = url.searchParams.get("tag")?.trim() || null;
  const q = url.searchParams.get("q")?.trim().slice(0, 200) || null;
  const tab = url.searchParams.get("tab") === "relevance" ? "relevance" : null;
  const rawDates = { from: url.searchParams.get("from"), to: url.searchParams.get("to") };
  const dates = parsePoolDates(rawDates.from, rawDates.to);
  const duplicateDate = url.searchParams.getAll("from").length > 1 || url.searchParams.getAll("to").length > 1;
  if (!dates || duplicateDate) return { data: null, invalidDateRange: true, dateMismatch: false, dates: rawDates };
  // Legacy deep-paging parameters (deep, anchorAt) still open a normal page.
  const page = Math.min(Math.max(Number.parseInt(url.searchParams.get("page") ?? "1", 10) || 1, 1), 50);
  const query = queryString({ channel: channel === "all" ? null : channel, category, tag, q, tab, ...dates, page: page > 1 ? page : null });
  const data = await loadOr404<PoolResponse>(
    `/api/site/pool${query}`,
    { signal: request.signal, busyRedirect: q ? `/all/search-busy${query}` : undefined },
  );
  if ((data.filters.from ?? null) !== dates.from || (data.filters.to ?? null) !== dates.to) {
    return { data: null, invalidDateRange: false, dateMismatch: true, dates };
  }
  return { data, invalidDateRange: false, dateMismatch: false, dates };
}

export function meta({ loaderData }: Route.MetaArgs) {
  const f = loaderData?.data?.filters;
  const q = f?.q;
  const page = loaderData?.data?.page ?? 1;
  return pageMeta({
    title: q ? `搜索：${q}` : `全部${withSubject("动态")}`,
    description: `${SITE.name} 收录的全部${withSubject("动态")}，可按类别与标签筛选，支持中英文搜索。`,
    path: listPath("/all", { channel: f && f.channel !== "all" ? f.channel : null, category: f?.category, tag: f?.tag, from: f?.from, to: f?.to, q, tab: f?.tab === "relevance" ? "relevance" : null, page: page > 1 ? page : null }),
    noindex: !!q || !!loaderData?.dates?.from || !!loaderData?.dates?.to || !!loaderData?.invalidDateRange || !!loaderData?.dateMismatch,
  });
}

export function headers() {
  return { "Cache-Control": "public, max-age=0, s-maxage=60, stale-while-revalidate=30" };
}

function pageHref(params: URLSearchParams, page: number) {
  const sp = new URLSearchParams(params);
  sp.delete("deep");
  sp.delete("anchorAt");
  sp.delete("search");
  if (page <= 1) sp.delete("page");
  else sp.set("page", String(page));
  const s = sp.toString();
  return s ? `/all?${s}` : "/all";
}

export default function AllPage() {
  const { data, dates, invalidDateRange, dateMismatch } = useLoaderData<typeof loader>();
  const [params] = useSearchParams();
  const navigation = useNavigation();
  if (!data) {
    const keep = Object.fromEntries(["channel", "category", "tag", "q", "tab"].map((key) => [key, params.get(key)]));
    return <div className="pb-6">
      <h1 className="pb-3 pt-5 text-[22px] font-bold text-ink lg:pb-0 lg:pt-0 lg:text-[24px]">全部动态</h1>
      <DateRangeFilter from={dates.from} to={dates.to} keep={keep} />
      {invalidDateRange && <div role="alert" className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-[13px] leading-relaxed text-red-800">日期格式无效、重复，或开始日期晚于结束日期。请重新选择日期后应用。</div>}
      {dateMismatch && <div role="alert" className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-[13px] leading-relaxed text-red-800">当前服务未能确认已按所选日期筛选，因此没有显示可能不匹配的结果。请稍后重试。</div>}
    </div>;
  }
  const f = data.filters;
  const busy = navigation.state === "loading" && navigation.location?.pathname === "/all";
  const keep = { channel: f.channel === "all" ? null : f.channel, category: f.category, from: f.from ?? null, to: f.to ?? null };
  const filterKeep = { channel: f.channel === "all" ? null : f.channel, category: f.category, tag: f.tag, q: f.q, tab: f.tab === "relevance" ? f.tab : null };
  const searchTabHref = (tab: "time" | "relevance") => {
    const sp = new URLSearchParams(params);
    sp.delete("page");
    if (tab === "relevance") sp.set("tab", "relevance");
    else sp.delete("tab");
    return `/all?${sp}`;
  };
  const title = f.q ? `搜索“${f.q}”` : f.tag ? `#${f.tag}` : null;
  const updated = new Date(data.freshness).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Shanghai" });

  return (
    <div className="pb-6">
      {/* Desktop, as on 精选: the title, then one filter row with the search field aligned on the right. */}
      <div className="hidden lg:block">
        <h1 className="text-[24px] font-semibold leading-[1.3] text-ink">{title ?? `全部${withSubject("动态")}`}</h1>
        <div className="mb-5 mt-4 flex items-center justify-between gap-4">
          <CategoryTabs base="/all" category={f.category} channel={f.channel} layoutId="all-cat-desk" className="min-w-0" />
          <SearchField variant="track" defaultValue={f.q ?? ""} keep={keep} />
        </div>
      </div>

      {/* Phones: title with today's count, the search bar, then the same filter row as 精选. */}
      <div className="lg:hidden">
        <div className="flex items-baseline justify-between pb-3 pt-5">
          <h1 className="text-[22px] font-bold text-ink">{title ?? "全部动态"}</h1>
          {!f.q && !f.from && !f.to && (
            <span className="text-[12.5px] text-ink-4">
              今日 <span className="num">{data.todayCount}</span> 条
            </span>
          )}
        </div>
        <SearchField variant="bar" defaultValue={f.q ?? ""} keep={keep} autoFocus={params.get("search") === "1"} />
        <div className="-mx-4 mt-3 border-b border-line-soft px-4 pb-3">
          <CategoryTabs base="/all" category={f.category} channel={f.channel} layoutId="all-cat-mobile" size="sm" className="min-w-0" />
        </div>
      </div>

      <DateRangeFilter from={f.from ?? null} to={f.to ?? null} keep={filterKeep} />
      {!f.q && (f.from || f.to) && <p className="mb-3 text-[12px] text-ink-4">{f.from || "不限"} 至 {f.to || "不限"} · 共找到 <span className="num">{data.total >= 2000 ? "2000+" : data.total}</span> 条</p>}

      {f.q && (
        <div className="mb-3 mt-3 flex flex-wrap items-center justify-between gap-2 lg:mt-0">
          <PillTabs
            size="xs"
            layoutId="all-search-sort"
            label="搜索排序"
            active={f.tab}
            items={(["time", "relevance"] as const).map((t) => ({ key: t, label: t === "time" ? "最新（标题与摘要）" : "全文相关", to: searchTabHref(t) }))}
          />
          <span className="text-[12px] text-ink-4">
            找到 <span className="num">{data.total >= 2000 ? "2000+" : data.total}</span> 条 · 更新于 <span className="num">{updated}</span>
          </span>
        </div>
      )}

      <div className={`transition-opacity duration-200 ${busy ? "opacity-50" : ""}`}>
        {data.items.length === 0 ? (
          <div className="mt-2 lg:card">
            <EmptyState
              title="没有找到相关内容"
              action={
                f.q && f.tab === "time" ? (
                  <Link to={searchTabHref("relevance")} className="text-[13px] font-medium text-accent hover:underline">
                    试试“全文相关”，连正文一起搜
                  </Link>
                ) : undefined
              }
            >
              {f.q ? "换个说法，或者去掉筛选再试。" : "这个筛选下暂时没有内容。"}
            </EmptyState>
          </div>
        ) : (
          <DayList items={data.items} todayCount={f.q ? null : data.todayCount} showTags />
        )}
      </div>
      <Pagination page={data.page} pageCount={data.pageCount} href={(p) => pageHref(params, p)} />
      {data.page >= 50 && <p className="mt-4 text-center text-[12px] text-ink-4">最多显示前 50 页（每页 40 条）。缩小日期范围或添加关键词，查找更早的内容。</p>}
    </div>
  );
}

export function SearchBusy() {
  const [params] = useSearchParams();
  const retry = params.get("q") ? `/all?${params}` : null;
  return (
    <div className="mx-auto max-w-sm py-24 text-center">
      <RingMark className="mx-auto mb-5 size-10 text-accent" spinning />
      <h1 className="text-[20px] font-bold text-ink">搜索有点忙</h1>
      <p className="mt-2 text-[14px] leading-relaxed text-ink-3">搜索暂时不可用，请稍等几秒再试。{retry && "已保留搜索词和筛选条件。"}</p>
      <div className="mt-6 flex justify-center gap-2.5">
        <Link to={retry ?? "/all"} replace={!!retry} className="inline-flex h-9 items-center rounded-full bg-accent px-4 text-[13.5px] font-medium text-accent-contrast hover:bg-accent-ink">{retry ? "重试搜索" : "浏览全部动态"}</Link>
        <Link to={retry ? "/all" : "/"} className="inline-flex h-9 items-center rounded-full border border-line-strong bg-surface px-4 text-[13.5px] text-ink-2 hover:border-ink-4">{retry ? "浏览全部动态" : "回到精选"}</Link>
      </div>
    </div>
  );
}
