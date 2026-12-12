import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { Select } from "../ui/Controls";
import { Disclosure, Section } from "./ui";
import { arr, finite, fmtNum } from "./util";
import { PLAN_CITIES, type BureauRef, type FiscalNav, type HeatCell, type HeatData, type NamedKey } from "./types";

function articleCount(cell?: HeatCell) {
  if (cell?.state === "zero") return 0;
  if (cell?.state === "value" || cell?.state === "failed") return finite(cell.count);
  return null;
}

function FailureNote({ cell }: { cell?: HeatCell }) {
  if (!cell) return null;
  return (
    <details className="text-[11px] font-normal text-amber-ink">
      <summary className="cursor-pointer">采集异常</summary>
      <p className="mt-1 whitespace-normal break-words">{cell.failReason || "最近采集失败，已有篇数可能不完整。"}</p>
    </details>
  );
}

// 固定分档，切换日期、比较不同列时同一篇数始终使用同一色阶。
function heatColor(count: number | null) {
  if (!count) return undefined;
  const intensity = count <= 2 ? 12 : count <= 5 ? 24 : count <= 10 ? 38 : 54;
  return `color-mix(in srgb, var(--accent) ${intensity}%, var(--surface))`;
}

export function HeatMatrix({ heat, nav }: { heat: HeatData | undefined; nav: FiscalNav }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const bureaus = arr<BureauRef>(heat?.bureaus);
  const cells = arr<HeatCell>(heat?.cells);
  let categories = arr<NamedKey>(heat?.categories);
  if (!categories.length) {
    const keys = new Set(cells.flatMap((cell) => cell.category ? [cell.category] : []));
    categories = Array.from(keys, (key) => ({ key, name: key }));
  }
  const category = categories.find((item) => item.key === nav.params.heatCategory) ?? categories[0];
  if (!bureaus.length || !category) {
    return <Section title="各局业务对照"><p className="py-4 text-sm text-ink-3">所选时段暂无对照数据。</p></Section>;
  }

  const national = nav.params.heat === "all";
  const sortCategory = national && nav.params.heatSort === "desc" ? category.key : null;
  const changeView = (values: Record<string, string | null>) => {
    void navigate(nav.href(values), { replace: true, preventScrollReset: true, defaultShouldRevalidate: false });
  };
  const articleLink = (bureau: string, categoryKey: string) => nav.href({
    view: "articles", bureau, category: categoryKey, page: null, q: null, topic: null,
    region: null, date: null, sort: null, heat: null, heatCategory: null,
  });
  const cellMap = new Map(cells.map((cell) => [`${cell.bureau}|${cell.category}`, cell]));
  const getCell = (bureau: string, key: string) => cellMap.get(`${bureau}|${key}`);
  const cityRows = PLAN_CITIES.flatMap((city) => bureaus.filter((bureau) => bureau.code === city.code));
  const rows = national ? bureaus : cityRows;
  const orderedRows = sortCategory
    ? rows.map((bureau, index) => ({ bureau, index, count: articleCount(getCell(bureau.code, sortCategory)) }))
      .sort((a, b) => (b.count ?? -1) - (a.count ?? -1) || a.index - b.index)
      .map(({ bureau }) => bureau)
    : rows;
  const listMax = Math.max(1, ...orderedRows.map((bureau) => articleCount(getCell(bureau.code, category.key)) ?? 0));
  const needle = query.trim().toLowerCase();
  const visibleRows = national ? orderedRows.filter((b) => [b.name, b.short, b.code].some((name) => name?.toLowerCase().includes(needle))) : orderedRows;

  return (
    <Section id="bureau-comparison" title="各局业务对照" actions={
      <button type="button" className="rounded-control px-1 py-1.5 text-xs font-semibold text-accent hover:underline"
        onClick={() => { setQuery(""); changeView({ heat: national ? null : "all" }); }}>
        {national ? "返回计划单列市" : "查看全国矩阵"}
      </button>
    }>
      <p className="mb-3 text-xs text-ink-3">
        {national ? `全国 · ${bureaus.length} 局 × ${categories.length} 类` : "计划单列市"} · 已分类公开动态（篇）
      </p>
      <div className={national ? "lg:hidden" : ""}>
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <Select aria-label="业务类别" className="max-w-full" value={category.key}
            onChange={(event) => changeView({ heatCategory: event.target.value, heatSort: national ? "desc" : null })}>
            {categories.map((item) => <option key={item.key} value={item.key}>{item.name}</option>)}
          </Select>
          {national && <input type="search" aria-label="查找监管局" placeholder="查找监管局" value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="h-8 w-36 max-w-full rounded-full border border-line-strong bg-surface px-3 text-xs text-ink" />}
          {national && <button type="button" className="rounded-control border border-line-strong px-3 py-1.5 text-xs text-ink hover:bg-bg-sunk focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            aria-pressed={sortCategory === category.key}
            onClick={() => changeView({ heatSort: sortCategory ? null : "desc" })}>
            {sortCategory === category.key ? "恢复原顺序" : "按本类篇数排序"}
          </button>}
        </div>
        <ul className="divide-y divide-line-soft">
          {visibleRows.map((bureau) => {
            const cell = getCell(bureau.code, category.key);
            const count = articleCount(cell);
            const label = bureau.short || bureau.name;
            const contents = <>
              <span className="min-w-0 text-sm font-medium text-ink">{label}</span>
              <span aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-bg-sunk">
                {count !== null && <span className="block h-full rounded-full bg-accent" style={{ width: `${count / listMax * 100}%` }} />}
              </span>
              <span className="num text-right text-sm">{count === null ? "—" : fmtNum(count)}</span>
            </>;
            const rowClass = "grid min-h-11 grid-cols-[minmax(4rem,8rem)_minmax(1rem,1fr)_3rem] items-center gap-3 rounded-control px-1";
            return <li key={bureau.code}>
              {count !== null && count > 0 ?
                <Link to={articleLink(bureau.code, category.key)} className={rowClass + " text-accent hover:bg-bg-sunk"}
                  aria-label={`${label}，${category.name}，${count} 篇，查看文章`}>{contents}</Link> :
                <div className={rowClass + " text-ink-3"}>{contents}</div>}
              <FailureNote cell={cell?.state === "failed" ? cell : undefined} />
            </li>;
          })}
        </ul>
        {!visibleRows.length && <p className="py-4 text-sm text-ink-3">{needle && national ? "没有匹配的监管局。" : "当前范围暂无计划单列市数据。"}</p>}
      </div>
      {national && <div className="hidden lg:block">
        <div tabIndex={0} aria-label="全国业务矩阵滚动区域" role="region" className="max-h-[32rem] overflow-auto">
          <table className="w-full border-separate border-spacing-1 text-center text-xs">
            <caption className="sr-only">各监管局分业务类别的已分类公开动态篇数</caption>
            <thead className="sticky top-0 z-10 bg-surface"><tr>
              <th scope="col" className="sticky left-0 z-10 bg-surface px-2 py-2 text-left">监管局</th>
              {categories.map((item) => <th key={item.key} scope="col" aria-sort={sortCategory === item.key ? "descending" : undefined} className="px-1 py-1 font-medium text-ink-3">
                <button type="button" className={`rounded-control px-1.5 py-1.5 text-left leading-tight hover:bg-bg-sunk focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${sortCategory === item.key ? "bg-bg-sunk text-accent" : ""}`}
                  aria-label={`按${item.name}篇数${sortCategory === item.key ? "恢复默认顺序" : "降序排列监管局"}`}
                  aria-pressed={sortCategory === item.key}
                  onClick={() => changeView({ heatCategory: item.key, heatSort: sortCategory === item.key ? null : "desc" })}>{item.name}{sortCategory === item.key && " ↓"}</button>
              </th>)}
            </tr></thead>
            <tbody>{orderedRows.map((bureau) => {
              return <tr key={bureau.code}>
                <th scope="row" className="sticky left-0 w-28 bg-surface px-2 text-left font-medium">{bureau.short || bureau.name}</th>
                {categories.map((item) => {
                  const cell = getCell(bureau.code, item.key);
                  const count = articleCount(cell);
                  return <td key={item.key} className={`num rounded-[4px] text-ink-3 ${sortCategory === item.key ? "ring-1 ring-inset ring-accent/40" : ""}`} style={{ background: heatColor(count) }}>
                    {count !== null && count > 0 ?
                      <Link className="block rounded-[4px] py-1.5 font-medium text-ink hover:underline" to={articleLink(bureau.code, item.key)}
                        aria-label={`${bureau.name}，${item.name}，${count} 篇，查看文章`}>{fmtNum(count)}</Link> :
                      <span className={cell?.state === "failed" ? "text-amber-ink" : ""}>{cell?.state === "failed" && count === null ? "异常" : count === null ? "—" : "0"}</span>}
                    {cell?.state === "failed" && <FailureNote cell={cell} />}
                  </td>;
                })}
              </tr>;
            })}</tbody>
          </table>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-ink-3">
          <span>篇数</span>
          {[[1, "1–2"], [3, "3–5"], [6, "6–10"], [11, "11 及以上"]].map(([value, label]) =>
            <span className="inline-flex items-center gap-1" key={value}><i className="size-3 rounded-sm" style={{ background: heatColor(Number(value)) }} />{label}</span>)}
          <span>点选类别列标题按篇数排序；再次点选恢复原顺序。</span>
        </div>
      </div>}
      <div className="mt-3 border-t border-line-soft pt-2">
        <Disclosure title="统计口径">
          <p>按所选时段的已分类有效业务动态计数。0 表示本期未收录该类文章，— 表示暂无可用数据。采集异常时显示已取得的篇数。</p>
        </Disclosure>
      </div>
    </Section>
  );
}
