import { SITE } from "@aihot/industry/site";
import type { PolicySpecialPage } from "@aihot/contracts/site";
import { Form, Link, useLoaderData } from "react-router";
import type { Route } from "./+types/policy-special";
import { loadOr404 } from "../lib/api.server";
import { beijingDate } from "../lib/format";
import { breadcrumbLd, pageMeta, titled } from "../lib/seo";
import { EmptyState } from "../components/ui/Page";
import { IconExternal } from "../components/icons";

type Stage = PolicySpecialPage["items"][number]["stage"];

const STAGES: Array<{ key: Stage; label: string }> = [
  { key: "original", label: "会议原文" },
  { key: "department", label: "部门部署" },
  { key: "interpretation", label: "政策解读" },
  { key: "local", label: "地方落实" },
];

export async function loader({ params, request }: Route.LoaderArgs) {
  const { searchParams } = new URL(request.url);
  const value = searchParams.get("stage");
  const stage = STAGES.some((item) => item.key === value) ? value as Stage : null;
  const page = await loadOr404<PolicySpecialPage>(`/api/site/specials/${encodeURIComponent(params.slug)}`, { signal: request.signal });
  const source = searchParams.get("source");
  return { page, stage, source };
}

export function meta({ loaderData }: Route.MetaArgs) {
  if (!loaderData) return [{ title: titled("专题不存在") }, { name: "robots", content: "noindex" }];
  const { page } = loaderData;
  return pageMeta({
    title: page.name,
    description: page.description,
    path: `/specials/${page.slug}`,
    jsonLd: breadcrumbLd([{ name: SITE.name, path: "/" }, { name: "热点榜", path: "/hot" }, { name: page.name, path: `/specials/${page.slug}` }]),
  });
}

export function headers() {
  return { "Cache-Control": "public, max-age=0, s-maxage=300, stale-while-revalidate=120" };
}

function stageLabel(stage: Stage): string {
  return STAGES.find((item) => item.key === stage)?.label ?? "政策动态";
}

function sourceLink(url: string, label: string) {
  if (!/^https?:\/\//i.test(url)) return null;
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-accent hover:text-accent-ink">
      {label}<IconExternal size={13} />
    </a>
  );
}

export default function PolicySpecialRoute() {
  const { page, stage, source } = useLoaderData<typeof loader>();
  const counts = Object.fromEntries(STAGES.map(({ key }) => [key, page.items.filter((item) => item.stage === key).length])) as Record<Stage, number>;
  const scoped = stage ? page.items.filter((item) => item.stage === stage) : page.items;
  const sources = new Map<string, number>();
  for (const item of scoped) sources.set(item.source, (sources.get(item.source) ?? 0) + 1);
  const chosen = sources.size > 2 && source && sources.has(source) ? source : "";
  const visible = chosen ? scoped.filter((item) => item.source === chosen) : scoped;
  const featured = !stage && visible.find((item) => item.stage === "original");
  const base = `/specials/${page.slug}`;

  return (
    <main className="mx-auto max-w-[var(--page-max-reading)] pb-10">
      <header className="relative overflow-hidden rounded-2xl border border-line bg-surface px-5 py-7 sm:px-8 sm:py-9">
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-24 size-64 rounded-full border-[36px] border-accent/10" />
        <div className="relative">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold tracking-[0.12em] text-accent">
            <Link to="/hot" className="hover:underline">← 热点榜</Link><span aria-hidden="true">·</span><span>重大政策专题</span>
          </div>
          <h1 className="mt-3 max-w-3xl text-[25px] font-bold leading-[1.35] tracking-[-0.02em] text-ink sm:text-[34px]">{page.name}</h1>
          <p className="mt-3 max-w-2xl text-[14px] leading-[1.8] text-ink-3 sm:text-[15px]">{page.description}</p>
          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-[12px] text-ink-4">
            <span>收录 <b className="num font-semibold text-ink-2">{page.items.length.toLocaleString("zh-CN")}</b> 条公开动态</span>
            {page.items.length > 0 && <span>最近更新 {beijingDate(page.items[0]!.timelineAt)}</span>}
          </div>
        </div>
      </header>

      <section className="mt-8" aria-labelledby="timeline-heading">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.12em] text-ink-4">政策时间线</p>
            <h2 id="timeline-heading" className="mt-1 text-[20px] font-bold text-ink">专题进展</h2>
          </div>
          <span className="num text-[12px] text-ink-4">{visible.length.toLocaleString("zh-CN")} 条</span>
        </div>

        <nav aria-label="按政策阶段筛选" className="mt-4 flex gap-2 overflow-x-auto pb-1">
          <Link to={base} aria-current={!stage ? "page" : undefined} className={`shrink-0 rounded-full border px-3.5 py-2 text-[12px] font-medium transition-colors ${!stage ? "border-accent bg-accent text-white" : "border-line bg-surface text-ink-3 hover:border-line-strong hover:text-ink"}`}>
            全部 <span className={!stage ? "ml-1 text-white/75" : "ml-1 text-ink-4"}>{page.items.length}</span>
          </Link>
          {STAGES.filter(({ key }) => counts[key] > 0).map(({ key, label }) => (
            <Link key={key} to={`${base}?stage=${key}`} aria-current={stage === key ? "page" : undefined} className={`shrink-0 rounded-full border px-3.5 py-2 text-[12px] font-medium transition-colors ${stage === key ? "border-accent bg-accent text-white" : "border-line bg-surface text-ink-3 hover:border-line-strong hover:text-ink"}`}>
              {label} <span className={stage === key ? "ml-1 text-white/75" : "ml-1 text-ink-4"}>{counts[key]}</span>
            </Link>
          ))}
        </nav>

        {sources.size > 2 && (
          <Form method="get" action={base} preventScrollReset className="mt-3 flex flex-wrap items-center gap-2 text-[13px]">
            {stage && <input type="hidden" name="stage" value={stage} />}
            <label htmlFor="policy-source" className="text-ink-3">稿件来源</label>
            <select id="policy-source" name="source" key={JSON.stringify([stage, chosen])} defaultValue={chosen}
              className="min-w-0 max-w-full rounded-lg border border-line bg-surface px-2 py-2 text-ink">
              <option value="">全部来源（{sources.size}）</option>
              {Array.from(sources, ([name, count]) => <option key={name} value={name}>{name}（{count}）</option>)}
            </select>
            <button type="submit" className="rounded-lg bg-accent px-3 py-2 font-medium text-white">筛选</button>
            {chosen && <Link preventScrollReset className="text-accent" to={stage ? `${base}?stage=${stage}` : base}>清除来源</Link>}
          </Form>
        )}

        {featured && (
          <section aria-labelledby="special-featured" className="mt-5 rounded-2xl border border-accent/25 bg-accent/5 p-5 sm:p-7">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-accent">
              <span className="rounded-full bg-accent/10 px-2.5 py-1">从这里读起</span>
              <span>{stageLabel(featured.stage)}</span>
              <time className="mono text-ink-4" dateTime={featured.timelineAt}>{beijingDate(featured.timelineAt)}</time>
            </div>
            <h2 id="special-featured" className="mt-3 text-[19px] font-bold leading-[1.5] text-ink sm:text-[23px]">{featured.title}</h2>
            {featured.summary && <p className="mt-3 max-w-3xl text-[14px] leading-[1.85] text-ink-2 sm:text-[15px]">{featured.summary}</p>}
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
              <span className="text-[12px] text-ink-4">{featured.source}</span>
              {sourceLink(featured.url, "阅读原文")}
              <Link to={`/items/${featured.id}`} className="text-[12.5px] font-semibold text-ink-3 hover:text-accent">站内详情 →</Link>
            </div>
          </section>
        )}

        {visible.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-line bg-surface">
            <EmptyState title={page.items.length === 0 ? "专题内容正在整理" : "这个阶段暂时没有公开内容"}>
              {page.items.length === 0 ? "公开内容发布后会按时间整理在这里。" : "目前没有符合此分类的公开动态。"}
            </EmptyState>
          </div>
        ) : (
          <ol className="relative mt-5 space-y-3 before:absolute before:bottom-5 before:left-[7px] before:top-5 before:w-px before:bg-line">
            {visible.filter((item) => item !== featured).map((item) => (
              <li key={item.id} className="relative pl-7">
                <span aria-hidden="true" className="absolute left-1 top-[19px] size-[7px] rounded-full bg-accent ring-4 ring-bg" />
                <article className="rounded-xl border border-line bg-surface px-4 py-4 transition-colors hover:border-line-strong sm:px-5">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px]">
                    <span className="font-semibold text-accent">{stageLabel(item.stage)}</span><span className="text-line-strong">·</span>
                    <time className="mono text-ink-4" dateTime={item.timelineAt}>{beijingDate(item.timelineAt)}</time>
                    <span className="text-ink-4">· {item.source}</span>
                  </div>
                  <h3 className="mt-2 text-[15px] font-semibold leading-[1.6] text-ink sm:text-[16px]">
                    <Link to={`/items/${item.id}`} className="hover:text-accent">{item.title}</Link>
                  </h3>
                  {item.summary && <p className="mt-1.5 text-[13px] leading-[1.75] text-ink-3">{item.summary}</p>}
                  <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
                    {sourceLink(item.url, "原文链接")}
                    <Link to={`/items/${item.id}`} className="text-[12px] text-ink-4 hover:text-ink-2">查看站内详情 →</Link>
                  </div>
                </article>
              </li>
            ))}
          </ol>
        )}
      </section>
    </main>
  );
}
