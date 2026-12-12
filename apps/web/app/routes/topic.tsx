import { SITE } from "@aihot/industry/site";
import { Link, redirect, useLoaderData } from "react-router";
import type { Route } from "./+types/topic";
import type { TopicPage as TopicPageData } from "@aihot/contracts/site";
import { loadOr404 } from "../lib/api.server";
import { breadcrumbLd, pageMeta, titled } from "../lib/seo";
import { DayList, Pagination } from "../features/feed/DayList";
import { EmptyState, MoreLink } from "../components/ui/Page";
import { PillTabs } from "../components/ui/Tabs";

/** Selected items of a topic: shared caches keep the page as long as its api answer (one minute). */
export function headers() {
  return { "Cache-Control": "public, max-age=0, s-maxage=60" };
}

export async function loader({ params, request }: Route.LoaderArgs) {
  const page = params.page ? Number(params.page) : 1;
  if (params.page !== undefined && (!/^\d+$/.test(params.page) || !Number.isSafeInteger(page) || page < 1)) throw new Response("Not found", { status: 404 });
  const queryMode = new URL(request.url).searchParams.get("mode");
  const mode = queryMode === "all" ? "all" : "selected";
  const path = `/topics/${encodeURIComponent(params.slug)}`;
  // Page 1 lives at the topic's own address (308).
  if (params.page !== undefined && page === 1) throw redirect(`${path}${mode === "all" ? "?mode=all" : ""}`, 308);
  const data = await loadOr404<TopicPageData>(`/api/site${path}?page=${page}&mode=${mode}`, { signal: request.signal });
  if (!queryMode && page === 1 && data.topic.total === 0 && data.topic.allTotal > 0) throw redirect(`${path}?mode=all`, 302);
  return { data };
}

export function meta({ loaderData }: Route.MetaArgs) {
  if (!loaderData) return [{ title: titled("主题不存在") }, { name: "robots", content: "noindex" }];
  const { topic, page, mode } = loaderData.data;
  const path = page > 1 ? `/topics/${topic.slug}/page/${page}` : `/topics/${topic.slug}`;
  return pageMeta({
    title: page > 1 ? `${topic.name} · 第 ${page} 页` : topic.name,
    description: topic.definition,
    path,
    image: `/og/topics/${topic.slug}.png`,
    noindex: mode === "all" || !topic.indexable,
    jsonLd: breadcrumbLd([{ name: SITE.name, path: "/" }, { name: "主题", path: "/topics" }, { name: topic.name, path: `/topics/${topic.slug}` }]),
  });
}

export default function TopicPage() {
  const { data } = useLoaderData<typeof loader>();
  const { topic, items, mode, page, pageCount } = data;
  const root = `/topics/${topic.slug}`;
  const href = (p: number) => `${p <= 1 ? root : `${root}/page/${p}`}${mode === "all" ? "?mode=all" : ""}`;
  const total = mode === "all" ? topic.allTotal : topic.total;
  const first = (page - 1) * 20 + 1;
  const last = first + items.length - 1;
  return (
    <div className="pb-6">
      <header className="pb-4 pt-5 lg:pt-1">
        <div className="flex items-start justify-between gap-4">
          <h1 className="text-[22px] font-bold leading-[1.35] text-ink">{topic.name}</h1>
          <span className="hidden pt-2 lg:block">
            <MoreLink to="/topics">全部主题</MoreLink>
          </span>
        </div>
        <p className="mt-1 max-w-[640px] text-[13px] leading-relaxed text-ink-3">{topic.definition}</p>
        <div className="mt-3 flex flex-wrap items-baseline gap-x-5 gap-y-1">
          {topic.related.length > 0 && (
            <span className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
              <span className="text-ink-4">相关主题</span>
              {topic.related.map((r) => (
                <Link key={r.slug} to={`/topics/${r.slug}`} className="chip">
                  {r.name}
                </Link>
              ))}
            </span>
          )}
        </div>
      </header>

      {topic.total > 0 && topic.allTotal > topic.total && (
        <PillTabs className="mb-4" layoutId="topic-mode" label="主题内容范围" active={mode} size="sm" items={[
          { key: "selected", label: "精选", to: root, count: topic.total },
          { key: "all", label: "全部动态", to: `${root}?mode=all`, count: topic.allTotal },
        ]} />
      )}
      <div className="mb-1 mt-2 flex items-baseline justify-between">
        <h2 className="text-[18px] font-bold text-ink">{mode === "all" ? "全部相关动态" : "最新精选"}</h2>
        {items.length > 0 && (
          <span className="num text-[12px] text-ink-4">
            第 {first}–{last} 条 · 共 {total.toLocaleString("zh-CN")} 条
          </span>
        )}
      </div>
      {items.length === 0 ? (
        <div className="lg:card">
          <EmptyState title={mode === "selected" && topic.allTotal > 0 ? "这个主题暂时还没有精选" : "这个主题暂时还没有公开内容"}>
            <MoreLink to={mode === "selected" && topic.allTotal > 0 ? `${root}?mode=all` : "/topics"}>
              {mode === "selected" && topic.allTotal > 0 ? "查看全部相关动态" : "浏览其他主题"}
            </MoreLink>
          </EmptyState>
        </div>
      ) : (
        <DayList items={items} />
      )}
      <Pagination page={page} pageCount={pageCount} href={href} />
    </div>
  );
}
