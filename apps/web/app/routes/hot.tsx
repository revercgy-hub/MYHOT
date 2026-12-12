import { SITE, withSubject } from "@aihot/industry/site";
import { Link, useLoaderData } from "react-router";
import type { HotEntryView, HotResponse, PolicySpecialSummary } from "@aihot/contracts/site";
import { apiGet, loadOr404 } from "../lib/api.server";
import { pageMeta } from "../lib/seo";
import { beijingDate, monthDayTime, shortSourceName } from "../lib/format";
import { PolicySpecialLinks } from "../components/PolicySpecialLinks";
import { Badge } from "../components/ui/Badge";
import { EmptyState } from "../components/ui/Page";
import { IconChevronDown, IconInfo } from "../components/icons";
import { Sparkline } from "../features/hot/Sparkline";
import { Faces } from "../features/hot/Faces";
import { Delta } from "../features/hot/Delta";

export async function loader({ request }: { request: Request }) {
  const today = beijingDate(new Date().toISOString());
  const [hot, specialResponse] = await Promise.all([
    loadOr404<HotResponse>("/api/site/hot", { signal: request.signal }),
    apiGet<{ specials: PolicySpecialSummary[] }>("/api/site/specials", { signal: AbortSignal.any([request.signal, AbortSignal.timeout(2000)]) })
      .catch((): { specials: PolicySpecialSummary[] } => ({ specials: [] })),
  ]);
  return { hot, specials: specialResponse.specials, today };
}

export function meta() {
  return pageMeta({
    title: withSubject("热点榜"),
    description: `近期${SITE.subject}政策与监管热点，按公开稿件的重要性、时效性、来源和相关报道综合排序。`,
    path: "/hot",
    image: "/og/pages/hot.png",
  });
}

export function headers() {
  return { "Cache-Control": "public, max-age=0, s-maxage=120, stale-while-revalidate=60" };
}

const BADGES: Record<HotEntryView["badges"][number], { label: string; tone: "hot" | "accent" | "amber"; hint: string }> = {
  surge: { label: "爆", tone: "hot", hint: "近 6 小时监测到的相关来源明显增加" },
  new: { label: "新", tone: "accent", hint: "首次报道时间在 6 小时内" },
  rising: { label: "发酵中", tone: "amber", hint: "可比监测范围内的排序分上升" },
};

const RANK_COLOR = ["text-rank-1", "text-rank-2", "text-rank-3"];
const rankColor = (rank: number) => RANK_COLOR[rank - 1] ?? "text-rank-rest";
const pad = (rank: number) => String(rank).padStart(2, "0");

/** "财政部、央行等 4 个来源 · 8 篇报道". */
function Voices({ e }: { e: HotEntryView }) {
  const names = e.sourceNames.slice(0, 2).map(shortSourceName);
  return (
    <span className="min-w-0 text-[12.5px] leading-snug text-ink-4">
      {/* Lines break between the phrases, never inside one. */}
      <span className="whitespace-nowrap">
        {names.length > 0 && <span className="text-ink-3">{names.join("、")}</span>}
        {e.sourceCount > names.length ? ` 等 ${e.sourceCount} 个来源` : names.length ? " 报道" : `${e.sourceCount} 个来源`}
      </span>
      <span className="mx-1.5 text-line-strong">·</span>
      <span className="whitespace-nowrap">
        <span className="num">{e.reportCount}</span> 篇报道
      </span>
    </span>
  );
}

function Badges({ e }: { e: HotEntryView }) {
  return e.badges.map((b) => (
    <Badge key={b} tone={BADGES[b].tone} title={BADGES[b].hint}>
      {BADGES[b].label}
    </Badge>
  ));
}

/** The whole card opens the event; the title carries the link and stretches over the card. */
function StoryLink({ e, className }: { e: HotEntryView; className: string }) {
  return (
    <Link to={e.story.publicId ? `/story/${e.story.publicId}` : `/items/${e.representative?.id}`} prefetch="intent" className={`transition-colors after:absolute after:inset-0 after:content-[''] ${className}`}>
      {e.story.title}
    </Link>
  );
}

/**
 * The lead card's picture slot when the story has no picture of its own: its day of heat, drawn large
 * on a faint wash, with where it peaked. Without enough comparable hours the text takes the width.
 */
function HeatPanel({ e }: { e: HotEntryView }) {
  const seen = e.spark.filter((v): v is number => v !== null);
  const peak = Math.max(...seen);
  const peakAt = e.spark.findIndex((v) => v === peak);
  return (
    <div className="order-first flex aspect-[2/1] flex-col rounded-panel bg-accent-softer p-4 ring-1 ring-inset ring-line-soft xl:order-none xl:aspect-[16/10] dark:bg-accent-soft">
      <div className="flex items-baseline justify-between text-[11.5px] text-ink-4">
        <span className="font-semibold text-ink-3">24 小时排序分</span>
        <span>
          峰值 <span className="mono text-ink-2">{Math.round(peak)}</span>
          {peakAt >= 0 && <span> · {peakAt === e.spark.length - 1 ? "当前" : `${e.spark.length - 1 - peakAt} 小时前`}</span>}
        </span>
      </div>
      <Sparkline values={e.spark} area stretch className="mt-2 min-h-0 w-full flex-1 text-accent" />
      <div className="mt-2 flex justify-between text-[11px] text-ink-4">
        <span>24 小时前</span>
        <span>现在</span>
      </div>
    </div>
  );
}

/** No. 1: the leading policy or regulatory story, with its picture, digest, latest turn and recent score trend. */
function Lead({ e }: { e: HotEntryView }) {
  const panel = !e.cover && e.spark.filter((v) => v !== null).length >= 3;
  return (
    <article className="card card-hover group relative flex flex-col overflow-hidden p-5 sm:p-6">
      <div className="flex items-center gap-2.5">
        <span className={`mono text-[12px] font-bold tracking-[0.16em] ${rankColor(e.rank)}`}>NO.{pad(e.rank)}</span>
        <Badges e={e} />
        {e.trend !== "unknown" && <Delta trend={e.trend} pct={e.trendPct} className="ml-auto" />}
      </div>
      <div className={`mt-4 grid gap-5 ${e.cover || panel ? "xl:grid-cols-[minmax(0,1fr)_minmax(0,0.72fr)] xl:gap-7" : ""}`}>
        <div className="min-w-0">
          <h2 className="text-[21px] font-bold leading-[1.4] tracking-[-0.01em] text-ink sm:text-[23px] lg:text-[25px] lg:leading-[1.38]">
            <StoryLink e={e} className="group-hover:text-accent" />
          </h2>
          {e.summary && <p className="mt-3 line-clamp-3 text-[14px] leading-[1.75] text-ink-3">{e.summary}</p>}
        </div>
        {e.cover ? (
          <div className="order-first overflow-hidden well rounded-panel xl:order-none">
            <img src={e.cover.url} srcSet={e.cover.srcSet} sizes="(min-width: 1280px) calc(28vw - 96px), (min-width: 1024px) calc(58vw - 180px), (min-width: 640px) 568px, calc(100vw - 74px)" width={e.cover.width ?? undefined} height={e.cover.height ?? undefined} alt="" loading="eager" fetchPriority="high" decoding="async" className="aspect-[16/9] size-full object-cover transition-transform duration-500 group-hover:scale-[1.02] xl:aspect-[16/10]" />
          </div>
        ) : (
          panel && <HeatPanel e={e} />
        )}
      </div>
      {/* Side by side while the card is wide enough; on a narrow card the day of heat and the index
          move under the voices, to the right, instead of squeezing them into a column. */}
      <div className="mt-auto flex flex-wrap items-end gap-x-6 gap-y-4 pt-5">
        <div className="min-w-0 flex-[1_1_18rem] space-y-2.5">
          {e.latest && (
            <p className="line-clamp-2 text-[13px] leading-[1.7] text-ink-2">
              <span className="mr-2 text-[12px] font-semibold text-accent">最新进展</span>
              {e.latest}
            </p>
          )}
          <div className="flex items-center gap-3">
            <Faces participants={e.participants} total={e.participantCount} size={24} />
            <Voices e={e} />
          </div>
        </div>
        <div className="flex w-full shrink-0 items-end justify-between gap-5 sm:ml-auto sm:w-auto sm:justify-end">
          {!panel && (e.spark.filter((v) => v !== null).length >= 3
            ? <Sparkline values={e.spark} area className="h-10 w-[140px] text-accent" />
            : <span className="w-[140px] text-right text-[11px] text-ink-4" title="最近一篇报道的日期">{monthDayTime(e.latestAt).split(" ")[0]}</span>)}
          <div className="text-right">
            <div className="mono text-[34px] font-semibold leading-none tracking-[-0.03em] text-ink">{Math.round(e.heat)}</div>
            <div className="mt-1 text-[11.5px] text-ink-4">综合排序分</div>
          </div>
        </div>
      </div>
    </article>
  );
}

/** No. 2 and 3: the same card, smaller, without the picture. */
function Runner({ e }: { e: HotEntryView }) {
  return (
    <article className="card card-hover group relative flex flex-col px-5 py-4">
      <div className="flex items-center gap-2.5">
        <span className={`mono text-[12px] font-bold tracking-[0.16em] ${rankColor(e.rank)}`}>NO.{pad(e.rank)}</span>
        <Badges e={e} />
        {e.trend !== "unknown" && <Delta trend={e.trend} pct={e.trendPct} className="ml-auto" />}
      </div>
      <h2 className="mt-2.5 line-clamp-2 text-[16px] font-[650] leading-[1.5] text-ink">
        <StoryLink e={e} className="group-hover:text-accent" />
      </h2>
      {e.summary && <p className="mt-1.5 line-clamp-2 text-[13px] leading-[1.7] text-ink-3 lg:line-clamp-1">{e.summary}</p>}
      <div className="mt-auto flex items-end justify-between gap-4 pt-3">
        <div className="flex min-w-0 flex-col gap-1.5">
          <Faces participants={e.participants} total={e.participantCount} size={20} />
          <span className="text-[12px] text-ink-4">
            <span className="whitespace-nowrap"><span className="num">{e.sourceCount}</span> 个来源</span> ·{" "}
            <span className="whitespace-nowrap"><span className="num">{e.reportCount}</span> 篇报道</span>
          </span>
        </div>
        <div className="flex items-end gap-3">
          {e.spark.filter((v) => v !== null).length >= 3
            ? <Sparkline values={e.spark} className="h-7 w-[92px] text-accent" />
            : <span className="w-[92px] text-right text-[10px] text-ink-4" title="最近一篇报道的日期">{monthDayTime(e.latestAt).split(" ")[0]}</span>}
          <span className="mono text-[24px] font-semibold leading-none tracking-[-0.02em] text-ink">{Math.round(e.heat)}</span>
        </div>
      </div>
    </article>
  );
}

/** No. 4–10: a row each, with a line of the digest, faces, recent score trend and rank score. */
function Row({ e }: { e: HotEntryView }) {
  return (
    <li className="group relative grid grid-cols-[30px_minmax(0,1fr)] items-start gap-x-3 px-4 py-3 transition-colors hover:bg-bg-sunk/70 sm:px-5 lg:grid-cols-[44px_minmax(0,1fr)_auto_104px_76px] lg:items-center lg:gap-x-6 lg:px-6 lg:py-3.5 dark:hover:bg-bg-muted/40">
      <span className={`mono text-[16px] font-semibold leading-[24px] lg:text-[17px] ${rankColor(e.rank)}`} aria-label={`综合排序第 ${e.rank} 位`}>
        {pad(e.rank)}
      </span>
      <div className="min-w-0">
        <h3 className="text-[15px] font-[650] leading-[1.55] text-ink">
          <StoryLink e={e} className="group-hover:text-accent" />
          {e.badges.length > 0 && (
            <span className="ml-2 inline-flex translate-y-[-2px] gap-1 align-middle">
              <Badges e={e} />
            </span>
          )}
        </h3>
        {e.summary && <p className="mt-0.5 line-clamp-2 text-[13px] leading-[1.65] text-ink-4 lg:line-clamp-1">{e.summary}</p>}
        <div className="mt-2 flex items-center gap-2.5 lg:hidden">
          <Faces participants={e.participants} total={e.participantCount} size={20} />
          <span className="text-[12px] text-ink-4">
            <span className="num">{e.sourceCount}</span> 个报道来源 · <span className="num">{e.reportCount}</span> 篇报道
          </span>
          <span className="ml-auto flex items-center gap-2">
            <span className="mono text-[17px] font-semibold leading-none text-ink">{Math.round(e.heat)}</span>
            {e.trend !== "unknown" && <Delta trend={e.trend} pct={e.trendPct} />}
          </span>
        </div>
      </div>
      <div className="hidden items-center gap-2.5 lg:flex">
        <Faces participants={e.participants} total={e.participantCount} size={20} />
      </div>
      <div className="hidden lg:block">
        {e.spark.filter((v) => v !== null).length >= 3
          ? <Sparkline values={e.spark} className="h-7 w-[104px] text-accent" />
          : <span className="block w-[104px] text-center text-[10px] text-ink-4" title="最近一篇报道的日期">{monthDayTime(e.latestAt).split(" ")[0]}</span>}
      </div>
      <div className="hidden flex-col items-end gap-1 lg:flex">
        <span className="mono text-[20px] font-semibold leading-none tracking-[-0.02em] text-ink">{Math.round(e.heat)}</span>
        {e.trend !== "unknown" && <Delta trend={e.trend} pct={e.trendPct} />}
      </div>
    </li>
  );
}

export default function HotPage() {
  const { hot, specials, today } = useLoaderData<typeof loader>();
  const activeSpecials = specials
    .filter((special) => special.from <= today && today <= special.to)
    .slice(0, 2);
  const [lead, ...rest] = hot.entries;
  const runners = rest.slice(0, 2);
  const others = rest.slice(2);
  return (
    <div className="pb-10">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 pb-5 pt-5 lg:pt-1">
        <div>
          <div className="flex items-center gap-2 text-[12px] font-semibold tracking-[0.08em] text-hot">
            <span className="relative flex size-2" aria-hidden="true">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-hot opacity-30" />
              <span className="relative inline-flex size-2 rounded-full bg-hot" />
            </span>
            近期政策与监管热点
          </div>
          <h1 className="mt-1.5 text-[24px] font-bold leading-[1.3] tracking-[-0.01em] text-ink lg:text-[26px]">{withSubject("热点榜")}</h1>
          <p className="mt-1.5 text-[13.5px] text-ink-3">近 {hot.windowHours % 24 ? `${hot.windowHours} 小时` : `${hot.windowHours / 24} 天`}监测到的相关公开稿件，综合排序前 {hot.entries.length || 10} 条</p>
        </div>
        {hot.computedAt && (
          <p className="text-[12px] text-ink-4">
            <span className="num">{monthDayTime(hot.computedAt)}</span> 更新 · 按稿件综合排序
          </p>
        )}
      </header>

      <PolicySpecialLinks specials={activeSpecials} />
      {!lead ? (
        <div className="card rounded-sheet">
          <EmptyState title="暂时没有热点">当前监测窗口内还没有符合条件的政策与监管稿件。</EmptyState>
        </div>
      ) : (
        <>
          <section aria-label="综合排序前三" className="grid gap-3 lg:grid-cols-12 lg:gap-4">
            <div className="grid lg:col-span-7 lg:row-span-2 xl:col-span-8">
              <Lead e={lead} />
            </div>
            {runners.map((e) => (
              <div key={e.story.publicId ?? e.representative?.id} className="grid lg:col-span-5 xl:col-span-4">
                <Runner e={e} />
              </div>
            ))}
          </section>

          {others.length > 0 && (
            <section aria-label="其余热点" className="mt-6 lg:mt-7">
              <div className="mb-3 flex items-baseline justify-between px-1">
                <h2 className="text-[15px] font-semibold text-ink">
                  继续看 <span className="num font-normal text-ink-4">No.{pad(others[0]!.rank)}–{pad(others[others.length - 1]!.rank)}</span>
                </h2>
                <span className="hidden text-[12px] text-ink-4 lg:block">报道来源 · 最近报道或走势 · 综合排序分</span>
              </div>
              <ol className="card divide-y divide-line-soft overflow-hidden">
                {others.map((e) => (
                  <Row key={e.story.publicId ?? e.representative?.id} e={e} />
                ))}
              </ol>
            </section>
          )}
        </>
      )}

      <details className="disclosure group/method mt-8 text-[12px] text-ink-4">
        <summary className="flex items-center gap-1.5 py-1 transition-colors hover:text-ink-2">
          <IconInfo size={15} />
          排序依据与范围
          <span className="ml-auto inline-flex items-center gap-0.5">
            <span className="group-open/method:hidden">了解榜单</span>
            <span className="hidden group-open/method:inline">收起</span>
            <IconChevronDown size={13} className="transition-transform duration-200 group-open/method:rotate-180" />
          </span>
        </summary>
        <div className="max-w-[760px] space-y-2 pb-2 pl-[21px] pt-2 leading-[1.75] text-ink-3">
          <p>榜单覆盖本期窗口内监测到的政策与监管类公开稿件，按稿件重要性（已放行精选及评分）、时效性、来源和相关报道综合排序。稿件的分值每 5 天减半。同一来源重复发文只取最高分，其他来源合计最多加成 40%。</p>
          <p>窗口为近 {hot.windowHours % 24 ? `${hot.windowHours} 小时` : `${hot.windowHours / 24} 天`}。榜单反映本站公开来源的监测结果，不是全网指数。趋势只在有足够可比历史数据时展示，否则显示最近报道日期。</p>
          <p>
            来源及报道数量根据本站监测到的关联来源和可见公开报道统计，不代表全网发文量。点击事件可查看摘要、相关报道与来源原文。
          </p>
          <dl className="flex flex-wrap gap-x-5 gap-y-1.5 pt-1">
            {Object.values(BADGES).map((b) => (
              <div key={b.label} className="flex items-center gap-1.5">
                <dt>
                  <Badge tone={b.tone}>{b.label}</Badge>
                </dt>
                <dd>{b.hint}</dd>
              </div>
            ))}
          </dl>
        </div>
      </details>
    </div>
  );
}
