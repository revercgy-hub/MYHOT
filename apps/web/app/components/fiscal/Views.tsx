// 财政监管六视图中的五个（动态信息库在 ArticleTable.tsx）：全国总览 / 单局画像 / 专题追踪 /
// 特色案例 / 采集管理。所有数字与列表来自接口；接口空数据 / 报错时显示真实空态。
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import { PillTabs } from "../ui/Tabs";
import { Badge } from "../ui/Badge";
import { Button, Select } from "../ui/Controls";
import { IconBookmark } from "../icons";
import { LineChart, MiniTrend, Donut, ShareBars, StackedShareBar, RadarChart, BubbleMatrix, ChartEmpty, type LineSeries, type DonutSegment, type RadarSeries, type BubbleRow } from "./Charts";
import { HeatMatrix } from "./HeatMatrix";
import { CaseCard, CaseBriefLine } from "./CaseCard";
import { Section, KpiCard, StatPill, FilterSelect, EmptyBlock, InlineNotice, Tag, DeltaBadge, ExportButtons, ExternalLink, Disclosure } from "./ui";
import {
  arr, str, finite, fmtNum, fmtDate, fmtDateTime, matches, uniqueStrings,
  toCsv, toXls, downloadFile, useFavorites, postFiscal, delta,
  type ExportColumn, type ExportRow,
} from "./util";
import {
  categoryColor, categoryColorOf, PRESET_TOPICS, PLAN_CITIES, DEFAULT_BUREAU, BENCHMARK_DISCLAIMER, INSIGHT_LABELS,
  RADAR_AXES, HOTSPOT_RULE,
  MANAGE_GLOBAL, RECOLLECT_ENDPOINT, SAVE_TOPIC_ENDPOINT,
  type OverviewData, type BureauData, type TopicsData, type CasesData, type CollectionData,
  type ViewCtx, type NamedKey, type NamedCount, type Hotspot, type CaseBrief, type ArticleBrief,
  type FiscalCase, type SiteHealth, type Option, type TopicDef, type Benchmark, type FilterOptions,
  type BureauCard, type MonthlyTrendData, type BureauProfile, type WindVane,
} from "./types";

// ---------------------------------------------------------------------------
// 复用小组件
// ---------------------------------------------------------------------------

function ArticleBriefRow({ a }: { a: ArticleBrief }) {
  return (
    <li className="flex items-start justify-between gap-3 border-b border-line-soft py-2 last:border-0">
      <div className="min-w-0">
        <div className="line-clamp-1 text-[12.5px] text-ink-2">{str(a.title, "") || "—"}</div>
        <div className="mt-0.5 text-[11px] text-ink-4">{str(a.bureau, "") || "—"} · <span className="num">{fmtDate(a.publishedAt)}</span>{a.category ? ` · ${a.category}` : ""}</div>
      </div>
      {a.originalUrl && <ExternalLink href={a.originalUrl} className="shrink-0 text-[11px]">原文</ExternalLink>}
    </li>
  );
}

function BriefList({ items, empty = "接口暂无数据" }: { items: ArticleBrief[]; empty?: string }) {
  if (items.length === 0) return <p className="py-4 text-center text-[12px] text-ink-4">{empty}</p>;
  return <ul>{items.map((a, i) => <ArticleBriefRow key={str(a.id, "") || `${str(a.title, "")}-${i}`} a={a} />)}</ul>;
}

/**
 * 高频专题对比：把两局的专题按名称取并集，各自篇数并列显示。
 * 条形按「两局的最大值」归一，因此同一行两条的相对长度可直接比较；数字列给出绝对值。
 */
function TopicCompare({ rows, peerRows, selfName, peerName }: { rows: NamedCount[]; peerRows: NamedCount[]; selfName: string; peerName: string }) {
  const merged = new Map<string, { name: string; self: number; peer: number }>();
  for (const r of rows) {
    const name = str(r.name, "") || str(r.key, "");
    if (!name) continue;
    merged.set(name, { name, self: finite(r.count) ?? 0, peer: 0 });
  }
  for (const r of peerRows) {
    const name = str(r.name, "") || str(r.key, "");
    if (!name) continue;
    const cur = merged.get(name);
    if (cur) cur.peer = finite(r.count) ?? 0;
    else merged.set(name, { name, self: 0, peer: finite(r.count) ?? 0 });
  }
  const list = Array.from(merged.values())
    .sort((a, b) => (b.self + b.peer) - (a.self + a.peer) || b.self - a.self)
    .slice(0, 12);
  if (list.length === 0) return <p className="py-6 text-center text-[12.5px] text-ink-4">接口暂无专题数据</p>;
  const max = Math.max(1, ...list.flatMap((x) => [x.self, x.peer]));
  const hasPeer = peerRows.length > 0;
  return (
    <div>
      {hasPeer && (
        <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-ink-4">
          <span className="inline-flex items-center gap-1.5"><span className="inline-block size-2 rounded-full" style={{ background: "var(--accent)" }} />{selfName}</span>
          <span className="inline-flex items-center gap-1.5"><span className="inline-block size-2 rounded-full" style={{ background: "var(--amber)" }} />{peerName}</span>
        </div>
      )}
      <ul className="grid gap-x-8 gap-y-2.5 sm:grid-cols-2">
        {list.map((x) => (
          <li key={x.name} className="grid grid-cols-[minmax(0,128px)_minmax(0,1fr)] items-center gap-3">
            <span className="truncate text-[12.5px] text-ink-2" title={x.name}>{x.name}</span>
            <div className="min-w-0 space-y-[3px]">
              <div className="flex items-center gap-2">
                <div className="h-[6px] flex-1 overflow-hidden rounded-full bg-bg-sunk">
                  <div className="h-full rounded-full" style={{ width: `${(x.self / max) * 100}%`, background: "var(--accent)" }} />
                </div>
                <span className="num w-7 shrink-0 text-right text-[11.5px] text-ink-3">{fmtNum(x.self)}</span>
              </div>
              {hasPeer && (
                <div className="flex items-center gap-2">
                  <div className="h-[6px] flex-1 overflow-hidden rounded-full bg-bg-sunk">
                    <div className="h-full rounded-full" style={{ width: `${(x.peer / max) * 100}%`, background: "var(--amber)" }} />
                  </div>
                  <span className="num w-7 shrink-0 text-right text-[11.5px] text-ink-4">{fmtNum(x.peer)}</span>
                </div>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function derivedCategoryOptions(items: Array<{ category?: string }>, fo: FilterOptions | undefined): Option[] {
  if (fo?.categories?.length) return fo.categories;
  return Array.from(new Set(items.map((x) => str(x.category, "")).filter(Boolean))).sort((a, b) => a.localeCompare(b, "zh-CN")).map((v) => ({ value: v, label: v }));
}
function derivedTopicOptions(items: Array<{ topics?: string[] }>, fo: FilterOptions | undefined): Option[] {
  if (fo?.topics?.length) return fo.topics;
  return Array.from(new Set(items.flatMap((x) => arr<string>(x.topics)).filter((t): t is string => typeof t === "string" && t.length > 0))).sort((a, b) => a.localeCompare(b, "zh-CN")).map((v) => ({ value: v, label: v }));
}
function derivedRegionOptions(items: Array<{ bureauCode?: string; bureau?: string }>, fo: FilterOptions | undefined): Option[] {
  if (fo?.regions?.length) return fo.regions;
  const m = new Map<string, string>();
  for (const x of items) {
    const code = str(x.bureauCode, "") || str(x.bureau, "");
    if (code) m.set(code, str(x.bureau, "") || code);
  }
  return Array.from(m, ([value, label]) => ({ value, label })).sort((a, b) => a.value.localeCompare(b.value));
}

/** 把接口返回的 NamedCount 列表映射成带主题配色的图表分段。 */
function toSegments(rows: NamedCount[], colorOf?: (key: string, i: number) => string): DonutSegment[] {
  return rows.map((r, i) => {
    const key = str(r.key, "") || str(r.name, "") || `cat-${i}`;
    return { label: str(r.name, "") || key, value: finite(r.count) ?? 0, color: colorOf ? colorOf(key, i) : categoryColor(i) };
  });
}

// ---------------------------------------------------------------------------
// 1) 全国总览
// ---------------------------------------------------------------------------

type HotTone = "hot" | "warm" | "steady" | "cool" | "flat";

/**
 * 局数环比百分比：四舍五入到整数。
 * 页面上显示的百分比与状态判定必须取同一个数，否则会出现「显示 +10% 却标持续热点」这种自相矛盾
 * （第二轮整改 08）。
 */
export function hotspotPct(now: number, prev: number): number | null {
  if (prev <= 0) return null;
  return Math.round(((now - prev) / prev) * 100);
}

/** 热点状态标签：纯展示规则（阈值见 HOTSPOT_RULE），统一用四舍五入后的整数百分比判定。 */
function hotspotStatus(h: Hotspot): { label: string; tone: HotTone } {
  const now = finite(h.bureauCount) ?? 0;
  const prev = finite(h.prevBureauCount) ?? finite(h.prev30) ?? 0;
  const pct = hotspotPct(now, prev);
  if (pct === null) return now > 0 ? { label: "新增关注", tone: "warm" } : { label: "暂无动态", tone: "flat" };
  if (pct <= -HOTSPOT_RULE.STABLE_PCT) return { label: "有所回落", tone: "cool" };
  if (now < HOTSPOT_RULE.MIN_BUREAUS && pct >= HOTSPOT_RULE.SURGE_PCT) return { label: "新兴热点", tone: "warm" };
  // 严格大于阈值才算升温：+10% 就是「持续热点」，+11% 才是「快速升温」。
  if (pct > HOTSPOT_RULE.STABLE_PCT) return { label: "快速升温", tone: "hot" };
  return { label: "持续热点", tone: "steady" };
}

const TONE_CLS: Record<HotTone, string> = {
  hot: "text-hot font-semibold",
  warm: "text-amber-ink font-semibold",
  steady: "text-ink-3",
  cool: "text-ok",
  flat: "text-ink-4",
};

const HOT_KINDS = [
  { key: "business", label: "业务热点", hint: "按八个主业务类别统计" },
  { key: "policy", label: "政策专题", hint: "政策主题标签" },
  { key: "method", label: "监管方法", hint: "AI / 穿透 / 协同等方法类标签" },
] as const;
type HotKind = (typeof HOT_KINDS)[number]["key"];

/**
 * 模板三：热点排行榜（序号 / 名称 / 上期→本期局数 / 净变化 / 篇数 / 条形 / 状态）。
 * 三类热点用标签切换，不混在同一个排行里；点击名称按类型下钻到对应视图，且保留当前时间范围。
 */
function HotspotRanking({ rows, comparable, nav }: { rows: Hotspot[]; comparable: boolean; nav: ViewCtx["nav"] }) {
  const [kind, setKind] = useState<HotKind>("business");
  const countOf = (k: HotKind) => rows.filter((r) => (r.kind ?? "business") === k).length;
  const list = rows.filter((r) => (r.kind ?? "business") === kind);
  const max = Math.max(1, ...list.map((h) => finite(h.bureauCount) ?? 0));
  const activeKind = HOT_KINDS.find((k) => k.key === kind)!;
  return (
    <div>
      <PillTabs
        items={HOT_KINDS.map((k) => ({ key: k.key, label: k.label, count: countOf(k.key) }))}
        active={kind}
        onSelect={(k) => setKind(k as HotKind)}
        layoutId="fiscal-hot-kind"
        size="sm"
        label="热点类型"
      />
      <p className="mt-2 text-[11.5px] text-ink-4">{activeKind.hint} · 近 30 天与前 30 天按同一批机构比较</p>
      {list.length === 0 ? (
        <p className="py-8 text-center text-[12.5px] text-ink-4">该类热点在所选窗口内暂无数据</p>
      ) : (
        <ol className="mt-3 space-y-3">
          {list.map((h, i) => {
            const bc = finite(h.bureauCount) ?? 0;
            const prev = finite(h.prevBureauCount) ?? finite(h.prev30) ?? 0;
            const pct = hotspotPct(bc, prev);
            const st = hotspotStatus(h);
            const arts = finite(h.articles);
            const href = kind === "business"
              ? nav.href({ view: "articles", category: str(h.name, "") || null, topic: null })
              : nav.href({ view: "topics", topic: str(h.key, "") || null });
            return (
              <li key={`${h.kind ?? "business"}-${str(h.key, "") || i}`} className="group">
                <div className="flex items-baseline gap-2">
                  <span className="num w-[18px] shrink-0 text-[12px] font-semibold tabular-nums text-ink-4">{String(i + 1).padStart(2, "0")}</span>
                  <Link to={href} className="min-w-0 flex-1 truncate text-[13px] font-medium text-ink hover:text-accent" title={str(h.name, "") || undefined}>
                    {str(h.name, "") || str(h.key, "") || "未命名"}
                  </Link>
                  <span className="num shrink-0 text-[12px] tabular-nums text-ink-4">
                    {comparable ? `${fmtNum(prev)} → ${fmtNum(bc)}` : `${fmtNum(bc)} 家`}
                  </span>
                  <span className={`num w-[52px] shrink-0 text-right text-[12.5px] tabular-nums ${!comparable || pct === null ? "text-ink-4" : pct > 0 ? "text-hot" : pct < 0 ? "text-ok" : "text-ink-4"}`}>
                    {comparable && pct !== null ? `${pct > 0 ? "+" : ""}${pct}%` : "—"}
                  </span>
                </div>
                <div className="mt-1.5 flex items-center gap-2 pl-[26px]">
                  <div className="h-[7px] flex-1 overflow-hidden rounded-full bg-bg-sunk">
                    <div
                      className="h-full rounded-full bg-accent transition-[width] duration-500"
                      style={{ width: `${Math.max(2, (bc / max) * 100)}%`, opacity: Math.max(0.42, 1 - i * 0.08) }}
                    />
                  </div>
                </div>
                <div className="mt-1 flex items-center gap-2 pl-[26px] text-[11px]">
                  <span className={comparable ? TONE_CLS[st.tone] : "text-ink-4"}>{comparable ? st.label : "环比不可比"}</span>
                  {arts !== null && <span className="text-ink-4">· 近 30 天 <span className="num">{fmtNum(arts)}</span> 篇</span>}
                  {comparable && prev !== bc && (
                    <span className="text-ink-4">· 局数净变化 <span className="num">{bc - prev > 0 ? "+" : ""}{bc - prev}</span></span>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

/** 模板五：业务风向月度演进气泡矩阵（行取窗口内总量最高的若干主类）。 */
function MonthlyEvolution({ data }: { data: MonthlyTrendData | undefined }) {
  const [expand, setExpand] = useState(false);
  const months = arr<string>(data?.months).map((m) => (/^\d{4}-\d{2}$/.test(m) ? `${Number(m.slice(5))}月` : m));
  const rawMonths = arr<string>(data?.months);
  const cats = arr<NamedKey>(data?.categories);
  const seriesMap = data?.series ?? {};
  const partialRaw = uniqueStrings(arr<string>(data?.partialMonths));
  const partial = partialRaw.map((m) => `${Number(m.slice(5))}月`);
  // 采集覆盖区间之外的月份：不画 0 值气泡，整列标「缺失」。
  const missingRaw = uniqueStrings(arr<string>(data?.missingMonths));
  const missing = missingRaw.map((m) => `${Number(m.slice(5))}月`);

  const rowsAll: BubbleRow[] = cats
    .map((c) => {
      const vals = months.map((m, i) => (missing.includes(m) ? 0 : finite(seriesMap[c.key]?.[i]) ?? 0));
      return { key: c.key, label: c.name, totals: vals, color: categoryColor(Math.max(0, cats.findIndex((x) => x.key === c.key))) };
    })
    .filter((r) => r.totals.some((v) => v > 0))
    .sort((a, b) => b.totals.reduce((x, y) => x + y, 0) - a.totals.reduce((x, y) => x + y, 0));
  const rows = expand ? rowsAll : rowsAll.slice(0, 6);
  const peak = Math.max(0, ...rowsAll.flatMap((r) => r.totals));
  const activeCols = months.filter((_, i) => rowsAll.some((r) => (r.totals[i] ?? 0) > 0)).length;

  if (rawMonths.length === 0 || rowsAll.length === 0) return <ChartEmpty label="接口暂无月度业务数据（需已有按月分类的有效动态）" />;
  return (
    <div>
      <BubbleMatrix columns={months} rows={rows} partial={partial} missing={missing} />
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-ink-4">
        <span>气泡面积正比于该月有效动态篇数；最大气泡为 <span className="num">{fmtNum(peak)}</span> 篇。</span>
        {missing.length > 0 && <span>「缺失」列不在采集覆盖区间内，显示为 — 而不是 0 篇（{missing.join("、")}）。</span>}
        {partial.length > 0 && <span>淡色底纹列为非完整月（{partial.join("、")}），不宜与整月直接比较。</span>}
        {rowsAll.length > 6 && (
          <button type="button" onClick={() => setExpand((v) => !v)} className="ml-auto font-semibold text-accent hover:text-accent-ink">
            {expand ? "只看总量前 6 类" : `展开全部 ${rowsAll.length} 类`}
          </button>
        )}
      </div>
      {activeCols < 2 && (
        <p className="mt-3 rounded-control bg-bg-sunk px-3 py-2.5 text-[11.5px] leading-relaxed text-ink-3 ring-1 ring-inset ring-line-soft">
          <span className="font-semibold text-ink-2">趋势暂不可读：</span>
          当前时间范围内只有 {activeCols} 个自然月存在已分类的有效动态，月度演进至少需要 2 个月才能看出走向。
          这不是「业务只在一个月开展」，而是历史文章的分类还未回填；分类进度见「采集管理」视图。
        </p>
      )}
    </div>
  );
}

export function OverviewView({ data, ctx }: { data: OverviewData; ctx: ViewCtx }) {
  const kpi = data.kpi;
  const hotspots = useMemo(
    () => arr<Hotspot>(data.hotspots).slice().sort((a, b) => (finite(b.bureauCount) ?? 0) - (finite(a.bureauCount) ?? 0)),
    [data.hotspots],
  );
  const monthly = data.trendMonthly;
  // 环比可比性：接口显式声明优先；接口未声明时，只要有一条热点存在上期基数才按可比处理。
  const comparable = data.hotspotComparison?.available !== false
    && (data.hotspotComparison?.available === true
      || hotspots.some((h) => (finite(h.prevBureauCount) ?? finite(h.prev30) ?? 0) > 0));


  const coverage = data.coverage;
  const wind = data.windVanes;
  const featured = arr<CaseBrief>(data.featuredCases);
  const bureauCards = arr<BureauCard>(data.bureauCards);
  // 首页只放五家计划单列市名片，按固定顺序（厦门优先），其余在「单局画像」里查。
  const planCards = PLAN_CITIES
    .map((p) => bureauCards.find((b) => str(b.code, "") === p.code))
    .filter((b): b is BureauCard => Boolean(b));
  const pendingBureaus = uniqueStrings(arr<string>(kpi?.pendingBureaus));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard
          label={`机构覆盖 / ${fmtNum(kpi?.totalBureaus ?? 35)}`}
          value={kpi?.collectedBureaus ?? "—"}
          sub={`其中 ${fmtNum(kpi?.profiledBureaus)} 局已有有效业务动态`}
          tone="accent"
        />
        <KpiCard label="有效业务动态" value={kpi?.validArticles ?? "—"} sub="所选时间范围内，已分类" tone="ok" />
        <KpiCard label="近 7 天发布" value={kpi?.recent7d ?? "—"} sub="按官网发布日期，非入库时间" tone="amber" />
        <Link to={ctx.nav.viewHref("collection")} className="block text-left">
          <KpiCard
            label="数据质量"
            value={`${fmtNum(coverage?.bureausCovered ?? 0)}/${fmtNum(coverage?.bureausTotal ?? 35)}`}
            sub={str(coverage?.complete, "") ? "逐站覆盖完整 · 查看明细" : "覆盖或分类仍不完整 · 查看明细"}
            tone={coverage?.complete ? "ok" : "amber"}
          />
        </Link>
      </div>

      {!coverage?.complete && (
        <p className="rounded-control bg-bg-sunk px-3 py-2.5 text-[11.5px] leading-relaxed text-ink-3 ring-1 ring-inset ring-line-soft">
          <span className="font-semibold text-ink-2">覆盖说明：</span>
          {str(coverage?.note, "") || "接口未返回覆盖说明。"}
          {pendingBureaus.length > 0 && ` ${pendingBureaus.join("、")} 的文章仍在分类队列，尚未计入业务统计，不代表该局未开展业务。`}
        </p>
      )}

      <Section
        title="近期监管风向"
        hint="近 30 天与前 30 天对比 · 只列变化达到 2 家局以上、且能追到原文的业务线"
      >
        {!wind || arr<WindVane>(wind.items).length === 0 ? (
          <p className="py-6 text-center text-[12.5px] text-ink-4">{str(wind?.note, "") || "数据不足，本期不生成风向结论。"}</p>
        ) : (
          <ul className="grid gap-3 lg:grid-cols-3">
            {arr<WindVane>(wind.items).map((w, i) => {
              const delta = finite(w.delta) ?? 0;
              const pct = finite(w.changePct);
              return (
                <li key={str(w.key, "") || i} className="card p-3.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <Link to={ctx.nav.href({ view: "articles", category: str(w.name, "") || null })} className="truncate text-[13px] font-semibold text-ink hover:text-accent">
                      {str(w.name, "") || str(w.key, "")}
                    </Link>
                    <span className={`num shrink-0 text-[12.5px] ${delta > 0 ? "text-hot" : "text-ok"}`}>
                      {delta > 0 ? "+" : ""}{delta} 家{pct !== null ? `（${pct > 0 ? "+" : ""}${pct}%）` : ""}
                    </span>
                  </div>
                  <div className="num mt-1 text-[11.5px] text-ink-4">
                    涉及局数 {fmtNum(w.bureausPrior)} → {fmtNum(w.bureausRecent)} · 近 30 天 {fmtNum(w.articlesRecent)} 篇
                  </div>
                  {str(w.meaning, "") && <p className="mt-1.5 text-[11.5px] leading-relaxed text-ink-3">{str(w.meaning, "")}</p>}
                  <ul className="mt-2 space-y-1">
                    {arr<{ title?: string; url?: string; date?: string | null }>(w.evidence).map((e, j) => (
                      <li key={j} className="line-clamp-1 text-[11px] leading-snug">
                        <ExternalLink href={str(e.url, "")}>{str(e.title, "")}</ExternalLink>
                      </li>
                    ))}
                  </ul>
                </li>
              );
            })}
          </ul>
        )}
      </Section>

      <HeatMatrix heat={data.heat} nav={ctx.nav} />

      <Section
        title="热点及环比变化"
        hint={`本期近 30 天 vs 上期前 30 天 · 升温 >${HOTSPOT_RULE.STABLE_PCT}%、回落 ≤-${HOTSPOT_RULE.STABLE_PCT}%、覆盖面不足 ${HOTSPOT_RULE.MIN_BUREAUS} 局但涨幅 ≥${HOTSPOT_RULE.SURGE_PCT}% 记新兴热点`}
      >
        {hotspots.length === 0 && arr<Hotspot>(data.hotspotCategories).length === 0 ? (
          <p className="py-8 text-center text-[12.5px] text-ink-4">接口暂无热点数据</p>
        ) : (
          <>
            <HotspotRanking rows={[...arr<Hotspot>(data.hotspotCategories), ...hotspots]} comparable={comparable} nav={ctx.nav} />
            {str(data.hotspotComparison?.note, "") && (
              <p className="mt-4 rounded-control bg-bg-sunk px-3 py-2.5 text-[11.5px] leading-relaxed text-ink-3 ring-1 ring-inset ring-line-soft">
                <span className="font-semibold text-ink-2">环比说明：</span>{str(data.hotspotComparison?.note, "")}
              </p>
            )}
          </>
        )}
      </Section>

      <Section title="业务风向 · 月度演进" hint="行 = 主业务类别，列 = 自然月，气泡面积正比于该月有效动态篇数；缺失月不画气泡">
        <MonthlyEvolution data={monthly} />
      </Section>

      <Section
        title="近期特色案例"
        hint="按官网发布日期最新排序 · 只收经验做法与重点创新，会议学习宣传不进案例库"
        actions={<Link to={ctx.nav.viewHref("cases")} className="text-[12px] font-semibold text-accent hover:text-accent-ink">全部案例 →</Link>}
      >
        {featured.length === 0 ? (
          <p className="py-8 text-center text-[12.5px] text-ink-4">接口暂无符合准入标准的特色案例</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {featured.slice(0, 6).map((c, i) => <CaseBriefLine key={str(c.id, "") || i} c={c} nav={ctx.nav} />)}
          </div>
        )}
      </Section>

      <Section
        title="计划单列市名片"
        hint="五家计划单列市 · 基于已分类有效业务动态归纳，附样本量；其余机构在「单局画像」查询"
        actions={<Link to={ctx.nav.href({ view: "bureau", bureau: PLAN_CITIES[0]?.code ?? null })} className="text-[12px] font-semibold text-accent hover:text-accent-ink">查看全部名片 →</Link>}
      >
        {planCards.length === 0 ? (
          <p className="py-8 text-center text-[12.5px] text-ink-4">接口暂无可归纳的业务重点数据</p>
        ) : (
          <>
            <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
              {planCards.map((b, i) => {
                const code = str(b.code, "");
                const focus = arr<{ name?: string; count?: number | null }>(b.focus);
                const topics = arr<string>(b.topics);
                return (
                  <li key={code || i} className="card flex flex-col gap-2 p-3.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <Link
                        to={ctx.nav.href({ view: "bureau", bureau: code || null })}
                        className="truncate text-[13px] font-semibold text-ink hover:text-accent"
                        title={str(b.name, "") || code}
                      >
                        {str(b.short, "") || str(b.name, "") || code || "—"}
                      </Link>
                      <span className="shrink-0 text-[10.5px] text-ink-4">{str(b.region, "")}</span>
                    </div>
                    <div className="space-y-1 rounded-control bg-bg-sunk px-2 py-1.5">
                      {focus.length === 0 ? (
                        <div className="text-[11px] text-ink-4">接口未返回主类构成</div>
                      ) : focus.map((f, j) => (
                        <div key={j} className="flex items-center justify-between gap-2 text-[11.5px]">
                          <span className="truncate text-ink-2">{str(f.name, "") || "—"}</span>
                          <span className="num shrink-0 text-ink-4">{fmtNum(f.count)} 篇</span>
                        </div>
                      ))}
                    </div>
                    {topics.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {topics.map((t, j) => (
                          <span key={j} className="rounded-control bg-bg-sunk px-1.5 py-0.5 text-[10px] text-ink-3 ring-1 ring-inset ring-line-soft">{t}</span>
                        ))}
                      </div>
                    )}
                    {str(b.highlight?.title, "") && (
                      <Link
                        to={ctx.nav.href({ view: "articles", bureau: code || null, q: str(b.highlight?.title, "") || null })}
                        className="line-clamp-2 text-[11px] leading-snug text-ink-3 hover:text-accent"
                        title={str(b.highlight?.title, "")}
                      >
                        代表事项：{str(b.highlight?.title, "")}
                      </Link>
                    )}
                    <div className="num mt-auto pt-1 text-[10px] text-ink-4">基于 {fmtNum(b.sampleSize)} 篇已分类业务动态</div>
                  </li>
                );
              })}
            </ul>
            {pendingBureaus.length > 0 && (
              <p className="mt-3 text-[11px] leading-relaxed text-ink-4">
                另有 {pendingBureaus.join("、")} 所选时间窗口内的文章仍在 AI 分类队列，暂无可归纳的业务重点，故不列入名片墙；分类完成后自动补齐。
              </p>
            )}
          </>
        )}
      </Section>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 2) 单局画像
// ---------------------------------------------------------------------------

/** 模板一：监管局名片 —— 核心业务标签 / 近期业务布局 / 近期重点工作 / 特色监管做法。 */
function BureauProfileCard({ profile, selected }: { profile: BureauProfile | undefined; selected: string }) {
  const cats = arr<NamedCount>(profile?.categories)
    .map((c) => ({ key: str(c.key, ""), name: str(c.name, "") || str(c.key, ""), n: finite(c.count) ?? 0 }))
    .filter((c) => c.n > 0)
    .sort((a, b) => b.n - a.n);
  const total = cats.reduce((a, c) => a + c.n, 0);
  const topics = arr<NamedCount>(profile?.topTopics).slice(0, 8).map((t) => str(t.name, "") || str(t.key, "")).filter(Boolean);
  const works = arr<{ title?: string; date?: string; url?: string | null }>(profile?.recentWork).slice(0, 5);
  const cases = arr<CaseBrief>(profile?.selectedCases).slice(0, 3);
  const fullName = str(profile?.name, "") || selected;
  const shortName = fullName.replace(/^财政部/, "").replace(/监管局$/, "") || fullName;
  const initial = Array.from(shortName)[0] ?? "监";
  const isPlan = PLAN_CITIES.some((c) => c.code === selected);

  if (cats.length === 0) {
    return (
      <EmptyBlock title="该局在所选时间范围内暂无已分类的有效业务动态">
        名片由已分类有效动态归纳，接口未返回业务结构数据时不做任何推断；待 AI 分类完成后自动补齐。
      </EmptyBlock>
    );
  }

  const big = cats.filter((c) => c.n / total >= 0.08);
  const small = cats.filter((c) => c.n / total < 0.08);
  const legend = cats.slice(0, 5);
  const restCount = cats.length - legend.length;
  const restSum = cats.slice(5).reduce((a, c) => a + c.n, 0);
  const segs: DonutSegment[] = [
    ...legend.map((c) => ({ label: c.name, value: c.n, color: categoryColorOf(c.key) })),
    ...(restCount > 0 ? [{ label: "其他业务", value: restSum, color: "var(--line-strong)" }] : []),
  ];
  const pct = (v: number) => `${Math.round((v / total) * 100)}%`;

  return (
    <div className="card overflow-hidden">
      <header className="flex items-center gap-4 border-b border-line-soft px-5 py-4">
        <div className="grid size-[52px] shrink-0 place-items-center rounded-[14px] bg-accent text-[22px] font-semibold leading-none text-white shadow-[var(--shadow-card)]">
          {initial}
        </div>
        <div className="min-w-0">
          <h2 className="truncate text-[19px] font-semibold tracking-tight text-ink">{fullName}</h2>
          <p className="mt-1 text-[12.5px] text-ink-3">
            {isPlan ? "计划单列市 · " : ""}所选时间范围业务画像 · 基于 <span className="num font-semibold text-ink-2">{fmtNum(total)}</span> 篇已分类有效动态归纳
          </p>
        </div>
      </header>

      <div className="divide-y divide-line-soft px-5">
        <div className="py-5">
          <h3 className="text-[13px] font-semibold text-ink">核心业务标签</h3>
          <div className="mt-4 space-y-2.5 text-center">
            <div className="flex flex-wrap items-baseline justify-center gap-x-5 gap-y-1">
              {big.map((c, i) => {
                // 字号只表示「该局内部谁更重要」：唯一第 1 名最大，达到其一半的为中号，其余常规；并列第一不放大。
                const isTop = i === 0 && big.length > 1 && big[1]!.n < c.n;
                const cls = isTop
                  ? "text-[26px] font-bold leading-tight tracking-tight text-ink"
                  : c.n / big[0]!.n >= 0.5
                    ? "text-[18px] font-semibold leading-tight text-accent-ink"
                    : "text-[15px] leading-tight text-ink-2";
                return (
                  <span key={c.key} title={`${c.name} ${c.n} 篇 · ${pct(c.n)}`} className={cls}>
                    {c.name}
                  </span>
                );
              })}
            </div>
            {small.length > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5">
                {small.map((c) => (
                  <span key={c.key} title={`${c.n} 篇 · ${pct(c.n)}`} className="text-[13.5px] text-ink-3">{c.name}</span>
                ))}
              </div>
            )}
            {topics.length > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-x-3.5 gap-y-1.5 pt-1">
                {topics.map((t) => (
                  <span key={t} className="rounded-full bg-bg-sunk px-2 py-0.5 text-[11.5px] text-ink-3 ring-1 ring-inset ring-line-soft">{t}</span>
                ))}
              </div>
            )}
            <p className="pt-1 text-[10.5px] text-ink-4">字号反映该主类在有效动态中的占比；标签为高频专题/二级标签。</p>
          </div>
        </div>

        <div className="py-5">
          <h3 className="text-[13px] font-semibold text-ink">近期业务布局</h3>
          <div className="mt-3">
            <StackedShareBar segments={segs} height={16} />
            <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5 text-[11.5px] text-ink-3">
              {segs.map((s) => (
                <li key={s.label} className="inline-flex items-center gap-1.5">
                  <span className="size-2 rounded-full" style={{ background: s.color }} />
                  {s.label}
                  <span className="num text-ink-2">{pct(s.value)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="py-5">
          <h3 className="text-[13px] font-semibold text-ink">近期重点工作</h3>
          {works.length === 0 ? (
            <p className="mt-3 text-[12px] text-ink-4">接口暂无重点工作数据</p>
          ) : (
            <ol className="mt-3 space-y-2">
              {works.map((w, i) => (
                <li key={i} className="flex items-baseline gap-3">
                  <span className="num shrink-0 text-[11.5px] font-semibold text-ink-4">{String(i + 1).padStart(2, "0")}</span>
                  {w.url ? (
                    <a href={w.url} target="_blank" rel="noreferrer noopener" className="min-w-0 flex-1 text-[12.5px] leading-snug text-ink-2 hover:text-accent" title={str(w.title, "")}>
                      {str(w.title, "") || "—"}
                    </a>
                  ) : (
                    <span className="min-w-0 flex-1 text-[12.5px] leading-snug text-ink-2">{str(w.title, "") || "—"}</span>
                  )}
                  <span className="num shrink-0 text-[11px] text-ink-4">{fmtDate(w.date)}</span>
                </li>
              ))}
            </ol>
          )}
        </div>

        <div className="py-5">
          <h3 className="text-[13px] font-semibold text-ink">特色监管做法</h3>
          {cases.length === 0 ? (
            <p className="mt-3 text-[12px] text-ink-4">该局所选时间范围内暂无入选案例（案例需命中经验/调研/典型做法栏目且置信度达标）。</p>
          ) : (
            <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
              {cases.map((c, i) => (
                <Link
                  key={str(c.id, "") || i}
                  to={`/fiscal?view=cases&q=${encodeURIComponent(str(c.title, "").slice(0, 24))}`}
                  className="group rounded-control bg-bg-sunk p-3 ring-1 ring-inset ring-line-soft transition hover:ring-line-strong"
                >
                  {str(c.category, "") && <div className="mb-1.5 text-[10.5px] font-medium text-accent-ink">{str(c.category, "")}</div>}
                  <div className="line-clamp-3 text-[12px] leading-snug text-ink-2 group-hover:text-accent">{str(c.title, "") || "—"}</div>
                  <div className="num mt-1.5 text-[10.5px] text-ink-4">{fmtDate(c.date)}</div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** 模板二：单局雷达画像（目标监管局 vs 任意对标监管局，6 个核心主类的分布形状对比）。 */
function RadarPanel({ profile, peer, selected }: { profile: BureauProfile | undefined; peer: Benchmark | null; selected: string }) {
  const selfName = str(profile?.name, "").replace(/^财政部/, "") || selected;
  // 对标数据只有一个来源：接口的 profile.peer。不再回退计划单列市数据，
  // 否则同一页面上雷达有对标、周趋势和专题却没有，三处口径会打架。
  const cmp = peer && str(peer.code, "") && str(peer.code, "") !== str(profile?.code, "") ? peer : null;

  if (!profile) return <ChartEmpty label="接口未返回该局画像" />;

  const mine = arr<NamedCount>(profile.categories);
  const theirs = arr<NamedCount>(cmp?.categories);
  const valOf = (rows: NamedCount[], code: string) => finite(rows.find((r) => str(r.key, "") === code)?.count) ?? 0;
  const peerName = str(cmp?.name, "") || (cmp ? str(cmp.code, "") : "");

  const series: RadarSeries[] = [
    { key: "self", label: selfName, color: "var(--accent)", values: RADAR_AXES.map((a) => valOf(mine, a.code)) },
    ...(cmp ? [{ key: "peer", label: peerName, color: "var(--amber)", ghost: true, values: RADAR_AXES.map((a) => valOf(theirs, a.code)) }] : []),
  ];
  const sumOf = (rows: NamedCount[]) => rows.reduce((a, r) => a + (finite(r.count) ?? 0), 0);
  const selfSum = sumOf(RADAR_AXES.map((a) => ({ count: valOf(mine, a.code) })));
  const peerSum = sumOf(RADAR_AXES.map((a) => ({ count: valOf(theirs, a.code) })));

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-start">
      <div>
        <RadarChart axes={RADAR_AXES.map((a) => a.label)} series={series} width={620} height={460} />
      </div>
      <div className="min-w-0">
        {!cmp && (
          <InlineNotice tone="neutral">接口未返回对标局数据，暂只显示目标局自身形状。</InlineNotice>
        )}
        <table className="mt-2 w-full text-[12px]">
          <thead>
            <tr className="border-b border-line text-ink-4">
              <th className="py-1.5 text-left font-medium">业务主类</th>
              <th className="py-1.5 text-right font-medium">{selfName}</th>
              {cmp && <th className="py-1.5 text-right font-medium">{peerName}</th>}
            </tr>
          </thead>
          <tbody>
            {RADAR_AXES.map((a) => {
              const sv = valOf(mine, a.code);
              const pv = valOf(theirs, a.code);
              return (
                <tr key={a.code} className="border-b border-line-soft last:border-0">
                  <td className="py-1.5 text-ink-2">{a.label}</td>
                  <td className="num py-1.5 text-right font-semibold text-ink">{fmtNum(sv)}</td>
                  {cmp && <td className="num py-1.5 text-right text-ink-3">{fmtNum(pv)}</td>}
                </tr>
              );
            })}
            <tr>
              <td className="pt-2 text-[11.5px] text-ink-4">六个核心主类合计</td>
              <td className="num pt-2 text-right text-[12px] font-semibold text-ink-2">{fmtNum(selfSum)}</td>
              {cmp && <td className="num pt-2 text-right text-[12px] text-ink-3">{fmtNum(peerSum)}</td>}
            </tr>
          </tbody>
        </table>
        {(selfSum < 10 || (cmp && peerSum < 10)) && (
          <p className="mt-3 rounded-control bg-bg-sunk px-2.5 py-2 text-[11px] leading-relaxed text-ink-3 ring-1 ring-inset ring-line-soft">
            样本量偏小（目标局 {fmtNum(selfSum)} 篇{cmp ? ` / 对标局 ${fmtNum(peerSum)} 篇` : ""}），雷达形状受篇数限制，
            不能据此判断两局业务轻重；历史文章分类回填后会自动改善。
          </p>
        )}
        <p className="mt-3 text-[10.5px] leading-relaxed text-ink-4">
          雷达半径为线性归一（峰值取两条曲线最大值），只反映分布形状；绝对值读上表。「重大财税政策及资金监管」「其他财政监管业务」两类不在雷达轴上，见 8 类业务结构环形图。
        </p>
      </div>
    </div>
  );
}

export function BureauView({ data, ctx }: { data: BureauData; ctx: ViewCtx }) {
  const navigate = useNavigate();
  const bureaus = arr<{ code: string; name: string }>(data.bureaus);
  const selected = ctx.nav.params.bureau || DEFAULT_BUREAU;
  const profile = data.profile;
  const [showBenchmark, setShowBenchmark] = useState(false);

  // 对标局不再限定计划单列市：任意一家监管局都能当对标（URL 参数 compare）。
  // 默认配对与后端一致——厦门↔深圳，其余局↔厦门；compare 与目标局相同时同样回退默认配对。
  const peer = profile?.peer ?? null;
  const selfNameShort = (str(profile?.name, "") || selected).replace(/^财政部/, "");
  const peerName = str(peer?.name, "") || str(peer?.code, "");
  // 对标对象必须是监管局本身；主站「转载补充」是聚合来源，不是一家局，不能进对标列表。
  const peerOptions = bureaus.filter((b) => b.code !== selected && !b.code.startsWith("mof-"));
  const rawCompare = str(ctx.nav.params.compare, "");
  const defaultCompare = selected === "xiamen" ? "shenzhen" : "xiamen";
  const effectiveCompare = rawCompare && rawCompare !== selected ? rawCompare : defaultCompare;

  const segments = toSegments(arr<NamedCount>(profile?.categories));
  const wt = profile?.weeklyTrend;
  const weeks = arr<string>(wt?.weeks);
  const wtCounts = arr<number>(wt?.counts);
  // 对标局的逐周序列长度必须与目标局一致才画，否则横轴会错位。
  const peerWeeklyRaw = arr<number>(peer?.weekly);
  const peerWeekly = weeks.length > 0 && peerWeeklyRaw.length === weeks.length ? peerWeeklyRaw : null;
  const weeklySeries: LineSeries[] = [
    { key: "self", label: selfNameShort, color: "var(--accent)", values: weeks.map((_, i) => finite(wtCounts[i])) },
    ...(peerWeekly ? [{ key: "peer", label: peerName, color: "var(--amber)", dash: true, values: peerWeekly.map((v) => finite(v)) }] : []),
  ];

  const benchmarks = arr<Benchmark>(profile?.benchmarks);
  const benchKeys = Array.from(new Set(benchmarks.flatMap((b) => arr<NamedCount>(b.categories).map((c) => str(c.key, "") || str(c.name, "") || "")))).filter(Boolean);
  const benchColor = (key: string) => categoryColor(Math.max(0, benchKeys.indexOf(key)));

  return (
    <div className="space-y-4">
      <Section title="单局画像" hint="下拉切换 35 个监管局，默认厦门；对标局可在同一处切换，雷达/周趋势/专题分布同步生效" actions={
        <div className="flex flex-wrap items-center gap-2">
          <Select value={selected} onChange={(e) => navigate(ctx.nav.href({ bureau: e.target.value, compare: null }))} className="min-w-[170px]">
            {bureaus.length === 0 && <option value={selected}>{selected}</option>}
            {bureaus.map((b) => <option key={b.code} value={b.code}>{b.name}</option>)}
          </Select>
          {peerOptions.length > 0 && (
            <label className="inline-flex items-center gap-1.5 text-[11px] text-ink-4">
              对标局
              <Select
                value={peer ? str(peer.code, "") : effectiveCompare}
                onChange={(e) => navigate(ctx.nav.href({ compare: e.target.value }))}
                className="min-w-[140px]"
              >
                {/* compare 传了库里不存在的代码时，让下拉如实显示它，而不是偷偷显示第一个局。 */}
                {!peer && rawCompare && rawCompare !== selected && (
                  <option value={rawCompare}>未知代码：{rawCompare}</option>
                )}
                {peerOptions.map((b) => (
                  <option key={b.code} value={b.code}>{b.name.replace(/^财政部/, "")}</option>
                ))}
              </Select>
            </label>
          )}
          <Button size="sm" variant={showBenchmark ? "primary" : "secondary"} onClick={() => setShowBenchmark((v) => !v)}>
            计划单列市{showBenchmark ? "对比表（收起）" : "对比表"}
          </Button>
        </div>
      }>
        <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-ink-3">
          <StatPill label="业务主类" value={fmtNum(segments.filter((s) => s.value > 0).length)} />
          <StatPill label="已分类有效动态" value={fmtNum(segments.reduce((a, s) => a + s.value, 0))} />
          <span className="text-[11.5px] text-ink-4">名片、雷达与结构图均基于所选时间范围内已分类的有效动态，未分类文章不计入。</span>
        </div>
        {bureaus.length === 0 && <p className="mt-2 text-[11.5px] text-ink-4">接口未返回监管局列表，切换仅按 URL 参数请求对应画像。</p>}
      </Section>

      {!peer && rawCompare && rawCompare !== selected && (
        <InlineNotice tone="neutral">
          未取到对标局数据（compare={rawCompare}）：雷达、按周趋势、专题分布均只显示目标局。请在上方重新选择对标局。
        </InlineNotice>
      )}

      <BureauProfileCard profile={profile} selected={selected} />

      <Section
        title="监管局业务侧重"
        hint={peerName ? `雷达：${selfNameShort} vs ${peerName} 的六个核心主类分布（对标局在页面顶部切换）` : "雷达：目标局的六个核心主类分布"}
      >
        <RadarPanel profile={profile} peer={peer} selected={selected} />
      </Section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Section title="8 类业务结构" hint="环形图：各类有效动态数量与占比">
          {segments.length ? <Donut segments={segments} centerLabel="篇有效动态" /> : <ChartEmpty label="接口暂无业务结构数据" />}
        </Section>
        <Section
          title="按周发布趋势"
          hint={peerWeekly ? `${selfNameShort}（实线）vs ${peerName}（虚线）· 同一窗口、同一周分桶` : "所选窗口内每周的已分类有效动态篇数"}
        >
          {weeks.length ? <LineChart labels={weeks} series={weeklySeries} height={220} /> : <ChartEmpty label="接口暂无发布趋势数据" />}
          {peerWeekly && peerWeekly.every((v) => (finite(v) ?? 0) === 0) && (
            <p className="mt-2 text-[11px] leading-relaxed text-ink-4">
              对标局在该窗口内没有已分类的有效动态，橙色虚线为 0 值线，不是数据缺失。
            </p>
          )}
        </Section>
      </div>

      <Section
        title="高频专题分布"
        hint={peer ? `${selfNameShort}（蓝）vs ${peerName}（橙）· 按两局合计篇数排序，仅列前 12 个专题` : "按篇数降序；同一文章可命中多个专题，故各行之和可能大于文章数"}
      >
        <TopicCompare
          rows={arr<NamedCount>(profile?.topTopics)}
          peerRows={arr<NamedCount>(peer?.topTopics)}
          selfName={selfNameShort}
          peerName={peerName}
        />
        {peer && arr<NamedCount>(peer?.topTopics).length === 0 && (
          <p className="mt-3 text-[11px] leading-relaxed text-ink-4">
            对标局在该窗口内没有已分类的专题命中，故未绘制橙色对标条。
          </p>
        )}
      </Section>

      <Section title="入选案例" hint="点击查看完整案例">
        {arr<CaseBrief>(profile?.selectedCases).length === 0 ? (
          <p className="py-6 text-center text-[12.5px] text-ink-4">接口暂无入选案例</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{arr<CaseBrief>(profile?.selectedCases).map((c, i) => <CaseBriefLine key={str(c.id, "") || i} c={c} nav={ctx.nav} />)}</div>
        )}
      </Section>

      <Section title="最新有效文章">
        <BriefList items={arr<ArticleBrief>(profile?.latestArticles)} empty="接口暂无最新文章" />
      </Section>

      {/* 计划单列市对标：仅比较公开动态总量与结构占比，不引入任何评价性措辞 */}
      {showBenchmark && (
        <Section title="计划单列市对标" hint={PLAN_CITIES.map((c) => c.name).join(" / ") + " · 仅呈现公开动态总量与业务结构占比的客观对比"}>
          {benchmarks.length === 0 ? (
            <p className="py-8 text-center text-[12.5px] text-ink-4">接口暂未返回对标数据（profile.benchmarks 为空），故不展示任何对比数值。</p>
          ) : (
            <div className="grid gap-3 lg:grid-cols-2 xl:grid-cols-3">
              {benchmarks.map((b, i) => {
                const segs = toSegments(arr<NamedCount>(b.categories), benchColor);
                return (
                  <div key={str(b.code, "") || i} className="card p-3.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[13px] font-semibold text-ink">{str(b.name, "") || str(b.code, "") || "—"}</span>
                      <span className="text-[11.5px] text-ink-4">有效业务动态 <span className="num font-semibold text-ink">{fmtNum(b.total)}</span> 篇</span>
                    </div>
                    <div className="mt-2.5"><StackedShareBar segments={segs} height={12} /></div>
                    <div className="mt-2.5"><ShareBars rows={segs.map((s) => ({ label: s.label, value: s.value, color: s.color }))} /></div>
                  </div>
                );
              })}
            </div>
          )}
          <div className="mt-4 rounded-control bg-bg-sunk px-3 py-2.5 text-[12px] leading-relaxed text-ink-3 ring-1 ring-inset ring-line-soft">
            {BENCHMARK_DISCLAIMER}
          </div>
        </Section>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 3) 专题追踪
// ---------------------------------------------------------------------------

/** 全国按周发布趋势：从总览页移来的二级明细视图（可按主类勾选叠加）。 */
function NationalWeekly({ data }: { data: TopicsData["nationalWeekly"] }) {
  const weeks = arr<string>(data?.weeks);
  const cats = arr<NamedKey>(data?.categories);
  const seriesMap = data?.series ?? {};
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  if (weeks.length === 0 || cats.length === 0) return <ChartEmpty label="接口暂无按周趋势数据" />;
  const list: LineSeries[] = cats
    .filter((c) => !hidden.has(c.key))
    .map((c, i) => ({
      key: c.key,
      label: c.name,
      color: categoryColor(Math.max(0, cats.findIndex((x) => x.key === c.key)) || i),
      values: weeks.map((_, wi) => finite(seriesMap[c.key]?.[wi])),
    }));
  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-x-4 gap-y-1.5">
        {cats.map((c) => (
          <label key={c.key} className="inline-flex cursor-pointer items-center gap-1.5 text-[12px] text-ink-3">
            <input
              type="checkbox"
              checked={!hidden.has(c.key)}
              onChange={() => setHidden((prev) => {
                const next = new Set(prev);
                if (next.has(c.key)) next.delete(c.key); else next.add(c.key);
                return next;
              })}
              className="size-3.5 accent-[var(--accent)]"
            />
            <span className="size-2 rounded-full" style={{ background: categoryColor(Math.max(0, cats.findIndex((x) => x.key === c.key))) }} />
            {c.name}
          </label>
        ))}
      </div>
      {list.length === 0 ? <ChartEmpty label="已隐藏全部主类，请至少勾选一类" /> : <LineChart labels={weeks} series={list} height={220} />}
    </div>
  );
}

export function TopicsView({ data, ctx }: { data: TopicsData; ctx: ViewCtx }) {
  const keyOf = (t: TopicDef) => str(t.id, "") || str(t.slug, "");
  const apiPresets = arr<TopicDef>(data.topics).filter((t) => t.preset !== false && keyOf(t));
  const customs = useMemo(() => {
    const fromCustom = arr<TopicDef>(data.customTopics);
    if (fromCustom.length) return fromCustom;
    return arr<TopicDef>(data.topics).filter((t) => t.preset === false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);
  // 专题清单以接口返回的 fiscal_tags 为准（预设 + 自定义）；接口为空时才退回本地兜底定义。
  const presets = apiPresets.length ? apiPresets : PRESET_TOPICS;
  const tabs = [
    ...presets.map((t) => ({ key: keyOf(t), label: str(t.name, ""), to: ctx.nav.href({ topic: keyOf(t) }) })),
    ...customs.map((t) => ({ key: keyOf(t), label: str(t.name, "") || "自定义专题", to: ctx.nav.href({ topic: keyOf(t) }) })),
  ].filter((t) => t.key);

  const requestedTopic = ctx.nav.params.topic || "";
  // 接口明确返回「当前生效专题」：名称与关键词都取这一份，与代表案例的检索条件完全同源。
  const active = data.active ?? null;
  const activeKey = active ? keyOf(active) : requestedTopic;
  const detail = data.detail ?? null;
  const keywords = arr<string>(active?.keywords ?? detail?.keywords);
  const notFound = !active && !!requestedTopic;

  const wt = detail?.weeklyTrend;
  const weeks = arr<string>(wt?.weeks);
  const wtCounts = arr<number>(wt?.counts);
  const weeklySeries: LineSeries[] = [{ key: "count", label: "关联动态数", color: "var(--accent)", values: weeks.map((_, i) => finite(wtCounts[i])) }];

  const [name, setName] = useState("");
  const [kw, setKw] = useState("");
  const [logic, setLogic] = useState<"or" | "and">("or");
  const [tags, setTags] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ tone: "ok" | "error" | "neutral"; text: string } | null>(null);

  const submit = async () => {
    if (!name.trim()) { setNotice({ tone: "error", text: "请填写专题名称" }); return; }
    setSaving(true);
    const res = await postFiscal(SAVE_TOPIC_ENDPOINT, {
      name: name.trim(),
      keywords: kw.split(/[,，、\s]+/).filter(Boolean),
      logic,
      tags: tags.split(/[,，、\s]+/).filter(Boolean),
    }, ctx.csrf);
    setSaving(false);
    setNotice({ tone: res.ok ? "ok" : "error", text: `保存自定义专题：${res.message}` });
    if (res.ok) { setName(""); setKw(""); setTags(""); ctx.revalidate(); }
  };

  return (
    <div className="space-y-4">
      <Section title="专题追踪" hint={`${presets.length} 个预设专题${customs.length ? ` + ${customs.length} 个自定义专题` : ""}`}>
        <PillTabs items={tabs} active={activeKey} layoutId="fiscal-topics" size="sm" label="专题切换" />
        {notFound ? (
          <div className="mt-3">
            <InlineNotice tone="error">
              未找到专题「{requestedTopic}」。该专题可能已被删除或改名；接口不会用其他专题的数据顶替，请从上方重新选择。
            </InlineNotice>
          </div>
        ) : (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-[12px] text-ink-3">
            <span>当前专题：<span className="font-semibold text-ink">{str(active?.name, "") || "—"}</span></span>
            {active?.logic && <Tag>关键词 {active.logic === "and" ? "与" : "或"}</Tag>}
            {keywords.length > 0 && <Tag>{keywords.length} 个检索词</Tag>}
            {keywords.map((k) => <Tag key={k}>{k}</Tag>)}
          </div>
        )}
        {!apiPresets.length && (
          <p className="mt-2 text-[11.5px] text-ink-4">接口未返回预设专题清单，上方为本地兜底定义，检索词可能与库内规则不一致。</p>
        )}
      </Section>

      <Section title="专题概览" actions={active ? <StatPill label="涉及局数" value={fmtNum(detail?.bureauCount)} /> : undefined}>
        {!detail ? (
          <p className="py-8 text-center text-[12.5px] text-ink-4">
            {notFound ? "该专题不存在，暂无统计明细（不做替代展示）。" : "该专题暂无统计明细（接口未返回 detail）。若接口尚未实现专题聚合，请稍后再试。"}
          </p>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            <div>
              <h3 className="mb-2 text-[12px] font-semibold text-ink-3">按周趋势</h3>
              {weeks.length ? <LineChart labels={weeks} series={weeklySeries} height={200} /> : <ChartEmpty label="接口暂无该专题趋势数据" />}
            </div>
            <div>
              <h3 className="mb-2 text-[12px] font-semibold text-ink-3">关联动态</h3>
              <BriefList items={arr<ArticleBrief>(detail.relatedArticles)} empty="接口暂无关联动态" />
            </div>
          </div>
        )}
      </Section>

      <Section title="全国按周发布趋势" hint="勾选主类叠加查看 · 总览页只保留月度演进，周度明细放在这里">
        <NationalWeekly data={data.nationalWeekly} />
      </Section>

      <Section title="代表案例" hint="与上方检索词同一口径：命中该专题关键词、且已入选案例库的文章；点击标题打开官网原文">
        {arr<CaseBrief>(detail?.representativeCases).length === 0 ? (
          <p className="py-8 text-center text-[12.5px] text-ink-4">
            {notFound ? "该专题不存在，暂无代表案例（不做替代展示）" : "接口暂无代表案例（当前专题检索词未命中任何已入选案例）"}
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{arr<CaseBrief>(detail?.representativeCases).map((c, i) => <CaseBriefLine key={str(c.id, "") || i} c={c} nav={ctx.nav} />)}</div>
        )}
      </Section>

      <Section title="自定义专题" hint="名称 + 关键词与/或逻辑 + 标签组合，POST 保存">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1">
            <span className="text-[11px] text-ink-4">专题名称</span>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="例如：专项债资金监管" className="h-9 rounded-control border border-line-strong bg-surface px-3 text-[13px] text-ink-2 outline-none placeholder:text-ink-4 focus:border-accent" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[11px] text-ink-4">关键词（逗号 / 顿号分隔）</span>
            <input value={kw} onChange={(e) => setKw(e.target.value)} placeholder="专项债, 资金监管, 项目库" className="h-9 rounded-control border border-line-strong bg-surface px-3 text-[13px] text-ink-2 outline-none placeholder:text-ink-4 focus:border-accent" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[11px] text-ink-4">关键词逻辑</span>
            <Select value={logic} onChange={(e) => setLogic(e.target.value === "and" ? "and" : "or")} className="w-full">
              <option value="or">或（任一命中）</option>
              <option value="and">与（全部命中）</option>
            </Select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[11px] text-ink-4">标签组合（逗号 / 顿号分隔）</span>
            <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="财会监督, 专项债" className="h-9 rounded-control border border-line-strong bg-surface px-3 text-[13px] text-ink-2 outline-none placeholder:text-ink-4 focus:border-accent" />
          </label>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button onClick={submit} disabled={saving}>{saving ? "保存中…" : "保存自定义专题"}</Button>
          {!ctx.auth.loggedIn && <span className="text-[11.5px] text-ink-4">未登录管理员账号：保存会返回权限提示，接口不会在缺少 x-csrf-token 时写入数据。</span>}
        </div>
        {notice && <div className="mt-3"><InlineNotice tone={notice.tone}>{notice.text}</InlineNotice></div>}
        <div className="mt-4">
          <h3 className="mb-2 text-[12px] font-semibold text-ink-3">已保存的自定义专题</h3>
          {customs.length === 0 ? (
            <p className="text-[12px] text-ink-4">接口暂无自定义专题（保存成功并刷新后会出现在这里）。</p>
          ) : (
            <div className="flex flex-wrap gap-2">{customs.map((t, i) => <Tag key={i}>{str(t.name, "") || "未命名"}</Tag>)}</div>
          )}
        </div>
      </Section>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 4) 特色案例
// ---------------------------------------------------------------------------

const CASE_EXPORT_COLUMNS: ExportColumn[] = [
  { key: "bureau", label: "发布机构" },
  { key: "date", label: "日期" },
  { key: "title", label: "原文标题" },
  { key: "category", label: "主业务" },
  { key: "topics", label: "专题标签" },
  { key: "facts", label: "原文事实摘录" },
  { key: "insights", label: "AI 归纳提炼" },
  { key: "evidence", label: "依据句" },
  { key: "url", label: "官网原文链接" },
];
function caseExportRow(c: FiscalCase): ExportRow {
  const facts = uniqueStrings([...arr<string>(c.factQuotes), ...arr<string>(c.facts)]);
  const insights = arr<{ label?: string; text?: string; evidenceQuotes?: string[] }>(c.insights);
  const flat = INSIGHT_LABELS.map(({ key, label }) => `${label}：${str(c[key], "")}`).filter((s) => !s.endsWith("："));
  return {
    bureau: str(c.bureau, ""),
    date: fmtDate(c.date),
    title: str(c.title, ""),
    category: str(c.category, ""),
    topics: arr<string>(c.topics).join(" / "),
    facts: facts.join(" ｜ "),
    insights: insights.length ? insights.map((i) => `${str(i.label, "")}：${str(i.text, "")}`).join(" ｜ ") : flat.join(" ｜ "),
    evidence: insights.flatMap((i) => arr<string>(i.evidenceQuotes)).join(" ｜ "),
    url: str(c.originalUrl, ""),
  };
}

export function CasesView({ data, ctx }: { data: CasesData; ctx: ViewCtx }) {
  const cases = arr<FiscalCase>(data.cases);
  const focusId = str(data.focus, "");
  const fo = data.filterOptions;
  const p = ctx.nav.params;
  const favs = useFavorites();
  const navigate = useNavigate();
  const [q, setQ] = useState(p.q || "");
  const [region, setRegion] = useState(p.region || "");
  const [category, setCategory] = useState(p.category || "");
  const [topic, setTopic] = useState(p.topic || "");
  const [dateFrom, setDateFrom] = useState(p.from || "");
  const [dateTo, setDateTo] = useState(p.to || "");
  const [favOnly, setFavOnly] = useState(false);
  const [limit, setLimit] = useState(20);

  const regionOpts = useMemo(() => derivedRegionOptions(cases, fo), [cases, fo]);
  const categoryOpts = useMemo(() => derivedCategoryOptions(cases, fo), [cases, fo]);
  const topicOpts = useMemo(() => derivedTopicOptions(cases, fo), [cases, fo]);

  // URL 里的 topic 可能来自别的视图（例如专题页的短码 acc），不在本视图的专题选项里；
  // 直接拿去过滤只会得到空列表。凡是选项之外的取值一律丢弃，不让空态凭空出现。
  useEffect(() => {
    if (topic && topicOpts.length > 0 && !topicOpts.some((o) => o.value === topic)) setTopic("");
  }, [topic, topicOpts]);

  // 检索词交给后端 SQL（标题 / 正文 / AI 归纳），避免只在前 100 条里找；输入 400ms 后同步到 URL。
  // 本地仍先过滤已加载数据做即时反馈，条件与后端一致，两者叠加不会互相矛盾。
  useEffect(() => {
    if ((p.q || "") === q) return;
    const timer = setTimeout(() => {
      navigate(ctx.nav.href({ q: q || null }), { replace: true, preventScrollReset: true });
    }, 400);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, p.q]);

  const filtered = useMemo(() => cases.filter((c) => {
    const id = str(c.id, "") || str(c.title, "");
    if (q) {
      const hay = [str(c.title, ""), str(c.bureau, ""), ...uniqueStrings([...arr<string>(c.factQuotes), ...arr<string>(c.facts)]), ...arr<{ text?: string; evidenceQuotes?: string[] }>(c.insights).flatMap((i) => [str(i.text, ""), ...arr<string>(i.evidenceQuotes)])].join(" ");
      if (!matches(hay, q)) return false;
    }
    if (region && !(str(c.bureauCode, "") === region || str(c.bureau, "") === region)) return false;
    if (category && str(c.category, "") !== category) return false;
    if (topic && !arr<string>(c.topics).includes(topic)) return false;
    const d = str(c.date, "").slice(0, 10);
    if (dateFrom && (!d || d < dateFrom)) return false;
    if (dateTo && (!d || d > dateTo)) return false;
    if (favOnly && !favs.has(id)) return false;
    return true;
  }), [cases, q, region, category, topic, dateFrom, dateTo, favOnly, favs]);
  // 按日期倒序（接口已排序时保持一致）
  filtered.sort((x, y) => str(y.date, "").localeCompare(str(x.date, "")));
  const visible = filtered.slice(0, limit);

  const doExport = (kind: "csv" | "xls") => {
    const rows = filtered.map(caseExportRow);
    if (kind === "csv") downloadFile("fiscal-cases.csv", toCsv(rows, CASE_EXPORT_COLUMNS), "text/csv;charset=utf-8");
    else downloadFile("fiscal-cases.xls", toXls(rows, CASE_EXPORT_COLUMNS), "application/vnd.ms-excel;charset=utf-8");
  };

  return (
    <div className="space-y-4">
      {focusId && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-control bg-bg-sunk px-3 py-2.5 text-[12px] text-ink-3 ring-1 ring-inset ring-line-soft">
          <span>已按案例 ID <span className="num font-semibold text-ink">{focusId}</span> 精确定位（不受时间范围与分页影响）。</span>
          <Link to={ctx.nav.href({ id: null })} className="font-semibold text-accent hover:text-accent-ink">返回全部案例 →</Link>
        </div>
      )}
      <Section title="特色案例" hint="按地区 / 主类 / 专题 / 日期筛选 · 关键词检索 · 收藏 · 导出" actions={<ExportButtons onCsv={() => doExport("csv")} onExcel={() => doExport("xls")} disabled={filtered.length === 0} />}>
        <div className="flex flex-wrap items-end gap-2">
          <label className="relative min-w-[200px] flex-1">
            <span className="sr-only">检索案例</span>
            <input value={q} onChange={(e) => { setQ(e.target.value); setLimit(20); }} placeholder="检索标题 / 事实摘录 / AI 归纳…" className="h-9 w-full rounded-full border border-line-strong bg-surface px-4 text-[13px] text-ink-2 outline-none placeholder:text-ink-4 focus:border-accent" />
          </label>
          <FilterSelect label="地区" value={region} options={regionOpts} onChange={(v) => { setRegion(v); setLimit(20); }} />
          <FilterSelect label="主类" value={category} options={categoryOpts} onChange={(v) => { setCategory(v); setLimit(20); }} />
          <FilterSelect label="专题" value={topic} options={topicOpts} onChange={(v) => { setTopic(v); setLimit(20); }} />
          <label className="inline-flex flex-col gap-1"><span className="text-[11px] text-ink-4">日期起</span><input type="date" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setLimit(20); }} className="h-8 rounded-control border border-line-strong bg-surface px-2 text-[12.5px] text-ink-2 outline-none focus:border-accent" /></label>
          <label className="inline-flex flex-col gap-1"><span className="text-[11px] text-ink-4">日期止</span><input type="date" value={dateTo} onChange={(e) => { setDateTo(e.target.value); setLimit(20); }} className="h-8 rounded-control border border-line-strong bg-surface px-2 text-[12.5px] text-ink-2 outline-none focus:border-accent" /></label>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => { setFavOnly((v) => !v); setLimit(20); }} aria-pressed={favOnly} className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12.5px] transition-colors ${favOnly ? "bg-amber-soft text-amber-ink" : "bg-bg-sunk text-ink-3 hover:text-ink"}`}>
              <IconBookmark size={14} filled={favOnly} /> 仅看收藏
            </button>
            <Button size="sm" variant="ghost" onClick={() => { setQ(""); setRegion(""); setCategory(""); setTopic(""); setDateFrom(""); setDateTo(""); setFavOnly(false); setLimit(20); }}>清除筛选</Button>
          </div>
          <div className="flex items-center gap-2 text-[12px] text-ink-4"><StatPill label="接口总计" value={fmtNum(data.total ?? cases.length)} /><span>当前筛选 <span className="num font-semibold text-ink">{fmtNum(filtered.length)}</span> 条</span></div>
        </div>
      </Section>

      {filtered.length === 0 ? (
        <EmptyBlock title="没有符合条件的案例">
          {cases.length === 0
            ? q
              ? `没有命中「${q}」的入选案例（已按标题 / 正文 / AI 归纳全文检索）。换个词或清除检索词再试。`
              : "该接口暂无案例数据。若接口尚未实现案例抽取，请稍后再试。"
            : "试试放宽地区 / 主类 / 专题 / 日期筛选，或清除检索词。"}
        </EmptyBlock>
      ) : (
        <div className="space-y-3">
          {visible.map((c, i) => {
            const id = str(c.id, "") || `${str(c.title, "")}-${i}`;
            return <CaseCard key={id} c={c} fav={favs.has(id)} onFav={() => favs.toggle(id)} />;
          })}
        </div>
      )}
      {filtered.length > visible.length && (
        <div className="text-center"><Button onClick={() => setLimit((n) => n + 20)}>显示更多（已显示 {fmtNum(visible.length)} / {fmtNum(filtered.length)}）</Button></div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 5) 采集管理
// ---------------------------------------------------------------------------

const SITE_STATUS: Record<string, { label: string; tone: "ok" | "amber" | "hot" | "neutral" }> = {
  ok: { label: "正常", tone: "ok" },
  warning: { label: "告警", tone: "amber" },
  failed: { label: "失败", tone: "hot" },
  uncovered: { label: "未覆盖", tone: "neutral" },
};

export function CollectionView({ data, ctx }: { data: CollectionData; ctx: ViewCtx }) {
  const stats = data.stats;
  const sites = arr<SiteHealth>(data.sites);
  const [pending, setPending] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: "ok" | "error" | "neutral"; text: string } | null>(null);
  const disabled = !ctx.auth.loggedIn;

  const run = async (label: string, endpoint: string, body: unknown) => {
    if (disabled) return;
    setPending(label);
    const res = await postFiscal(endpoint, body, ctx.csrf);
    setPending(null);
    setNotice({ tone: res.ok ? "ok" : "error", text: `${label}：${res.message}` });
    if (res.ok) ctx.revalidate();
  };

  return (
    <div className="space-y-4">
      {!ctx.auth.loggedIn && (
        <InlineNotice tone="neutral">
          当前未登录管理员账号，以下采集管理操作不可用。请先登录具有管理权限的账号再执行重采、增量更新、重试、重新分类与备份；本页不会在缺少 x-csrf-token 时假装拥有权限或伪造操作结果。
        </InlineNotice>
      )}
      {notice && <InlineNotice tone={notice.tone}>{notice.text}</InlineNotice>}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label={`机构 / ${fmtNum(stats?.targetSites ?? 35)}`} value={stats?.recentlySucceeded ?? "—"} sub="已成功采集的监管局" tone="accent" />
        <KpiCard label="覆盖完整栏目" value={`${fmtNum(stats?.coverageComplete ?? 0)}/${fmtNum(stats?.coverageColumns ?? 0)}`} sub="翻到窗口起点的栏目数" tone="ok" />
        <KpiCard label="待分类" value={stats?.pendingClassify ?? "—"} sub={`复核队列 ${fmtNum(stats?.reviewQueue ?? 0)} 篇`} tone="amber" />
        <KpiCard label="已排除" value={stats?.excludedArticles ?? "—"} sub={`有效 ${fmtNum(stats?.validArticles ?? 0)} 篇`} tone="neutral" />
      </div>

      <Section title="管理操作" hint="调管理接口，需带 x-csrf-token">
        <div className="flex flex-wrap gap-2">
          {MANAGE_GLOBAL.map((a) => (
            <Button key={a.key} size="sm" onClick={() => run(a.label, a.endpoint, {})} disabled={disabled || pending !== null} title={disabled ? "未登录，无管理权限" : a.endpoint}>
              {pending === a.label ? `${a.label}中…` : a.label}
            </Button>
          ))}
        </div>
        <p className="mt-2 text-[11px] text-ink-4">以上为全局动作；单站重采见下方健康矩阵每行的「重采」按钮。接口未实现或报错时如实显示结果，不本地伪造成功。</p>
      </Section>

      <Section title="逐站采集对账" hint="覆盖状态 · 抓取页数/列表条数 · 最旧日期 · 近窗口有效文章 · 失败原因">
        {sites.length === 0 ? (
          <p className="py-8 text-center text-[12.5px] text-ink-4">接口暂无站点健康数据</p>
        ) : (
          <div className="scrollbar-thin -mx-1 overflow-x-auto px-1">
            <table className="w-full min-w-[720px] border-collapse text-[12.5px]">
              <thead>
                <tr className="border-b border-line text-left text-[11px] text-ink-4">
                  <th className="py-2 pr-3 font-medium">目标站点</th>
                  <th className="py-2 pr-3 font-medium">覆盖状态</th>
                  <th className="py-2 pr-3 font-medium">栏目 / 证据</th>
                  <th className="py-2 pr-3 font-medium">最旧发布日</th>
                  <th className="py-2 pr-3 font-medium">窗口内有效文章</th>
                  <th className="py-2 pr-3 font-medium">站点状态</th>
                  <th className="py-2 pr-3 font-medium">失败原因</th>
                  <th className="py-2 font-medium">操作</th>
                </tr>
              </thead>
              <tbody>
                {sites.map((s, i) => {
                  const st = SITE_STATUS[str(s.status, "")] ?? SITE_STATUS.uncovered!;
                  return (
                    <tr key={str(s.code, "") || i} className="border-b border-line-soft last:border-0">
                      <td className="py-2.5 pr-3 text-ink-2"><div className="font-medium">{str(s.name, "") || str(s.code, "") || "—"}</div><div className="mono text-[10.5px] text-ink-4">{str(s.code, "")}</div></td>
                      <td className="py-2.5 pr-3">
                        <Badge tone={s.coverageStatus === "complete" ? "ok" : s.coverageStatus === "partial" ? "amber" : s.coverageStatus === "failed" ? "hot" : "neutral"}>
                          {s.coverageStatus === "complete" ? "已到窗口起点" : s.coverageStatus === "partial" ? "未到起点" : s.coverageStatus === "failed" ? "失败" : "未覆盖"}
                        </Badge>
                        {s.coverageRunAt && <div className="num mt-0.5 text-[10px] text-ink-4">{s.coverageRunAt}</div>}
                      </td>
                      <td className="py-2.5 pr-3 text-[11px] leading-snug text-ink-4">
                        {arr<{ name?: string; status?: string; pages?: number; items?: number }>(s.columnList).map((c, j) => (
                          <div key={j}>{str(c.name, "")}：{fmtNum(c.pages)} 页 / {fmtNum(c.items)} 条</div>
                        ))}
                        {str(s.coverageEvidence, "") && <div className="mt-0.5 text-ink-3">{str(s.coverageEvidence, "")}</div>}
                      </td>
                      <td className="num py-2.5 pr-3 text-ink-3">{s.coverageOldest ? fmtDate(s.coverageOldest) : "—"}</td>
                      <td className="num py-2.5 pr-3 text-ink-3">{fmtNum(s.articles90d)}</td>
                      <td className="py-2.5 pr-3"><Badge tone={st.tone}>{st.label}</Badge></td>
                      <td className="max-w-[220px] py-2.5 pr-3 text-[11.5px] text-ink-4">{str(s.failReason, "") || "—"}</td>
                      <td className="py-2.5">
                        <Button size="sm" variant="ghost" disabled={disabled || pending !== null} onClick={() => run(`重采 ${str(s.name, "") || str(s.code, "")}`, RECOLLECT_ENDPOINT(str(s.code, "") || String(i)), { code: str(s.code, "") })} title={disabled ? "未登录，无管理权限" : "单站重采"}>重采</Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      <Disclosure title="采集管理说明">
        <p>站点健康与统计数字来自实时接口，接口报错或为空时不展示任何占位值。</p>
        <p>管理动作通过 same-origin POST 调用后端管理接口并携带 x-csrf-token；未登录时按钮禁用并给出提示，不会静默成功。</p>
      </Disclosure>
    </div>
  );
}
