import { Link, useLoaderData } from "react-router";
import { SITE } from "@aihot/industry/site";
import type { PolicySpecialSummary, TopicSummary } from "@aihot/contracts/site";
import { apiGet } from "../lib/api.server";
import { pageMeta } from "../lib/seo";
import { EmptyState } from "../components/ui/Page";
import { PolicySpecialLinks } from "../components/PolicySpecialLinks";

export async function loader({ request }: { request: Request }) {
  const [topicsResponse, specialResponse] = await Promise.all([
    apiGet<{ topics: TopicSummary[] }>("/api/site/topics", { signal: request.signal }),
    apiGet<{ specials: PolicySpecialSummary[] }>("/api/site/specials", { signal: AbortSignal.any([request.signal, AbortSignal.timeout(2000)]) })
      .catch((): { specials: PolicySpecialSummary[] } => ({ specials: [] })),
  ]);
  return { ...topicsResponse, specials: specialResponse.specials };
}

export function meta() {
  return pageMeta({ title: SITE.topicsPage.title, description: SITE.topicsPage.description, path: "/topics", image: "/og/pages/topics.png" });
}

export function headers() {
  return { "Cache-Control": "public, max-age=0, s-maxage=300, stale-while-revalidate=600" };
}

export default function TopicsPage() {
  const { topics, specials } = useLoaderData<typeof loader>();
  const active = topics.filter((t) => t.allTotal > 0);
  const pending = topics.filter((t) => t.allTotal === 0);
  return (
    <div className="pb-10">
      <header className="pb-2 pt-5 lg:pt-1">
        <h1 className="text-[24px] font-semibold leading-[1.3] text-ink">{SITE.topicsPage.title}</h1>
        <p className="mt-1.5 text-[13px] leading-relaxed text-ink-3">
          {SITE.topicsPage.description} <span className="num">{active.length}</span> 个主题已有内容。
        </p>
      </header>
      <PolicySpecialLinks specials={specials} />
      {active.length === 0 && <EmptyState title="主题陆续更新" />}
      {SITE.topicsPage.groups.filter((g) => active.some((t) => t.group === g.key)).map((g) => (
        <section key={g.key} aria-labelledby={`topics-${g.key}`} className="pt-8">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
            <h2 id={`topics-${g.key}`} className="text-[15px] font-bold text-ink">
              {g.name}
            </h2>
            <p className="text-[12px] text-ink-4">{g.blurb}</p>
          </div>
          <ul className="mt-3.5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {active
              .filter((t) => t.group === g.key)
              .map((t) => (
                <li key={t.slug}>
                  <Link
                    to={`/topics/${t.slug}${t.total ? "" : "?mode=all"}`}
                    prefetch="intent"
                    aria-label={`查看${t.name}${t.total ? "精选" : "相关动态"}`}
                    className="card card-hover group flex h-full flex-col px-5 py-[18px]"
                  >
                    <span className="text-[15px] font-bold text-ink transition-colors group-hover:text-accent">{t.name}</span>
                    <span className="mt-1.5 line-clamp-2 flex-1 text-[12.5px] leading-[1.7] text-ink-3">{t.definition}</span>
                    <span className="mono mt-3 text-[11.5px] text-accent">
                      {t.total ? `${t.total} 条精选` : `${t.allTotal} 条动态`} <span aria-hidden="true" className="inline-block transition-transform duration-200 group-hover:translate-x-0.5">→</span>
                    </span>
                  </Link>
                </li>
              ))}
          </ul>
        </section>
      ))}
      {pending.length > 0 && (
        <details className="mt-8 border-t border-line-soft pt-4 text-[12.5px] text-ink-3">
          <summary className="cursor-pointer">尚无公开内容的主题（{pending.length}）</summary>
          <p className="mt-2 leading-relaxed">{pending.map((t) => t.name).join("、")}</p>
        </details>
      )}
    </div>
  );
}
