import { Link, useNavigate } from "react-router";
import { DEFAULT_BUREAU, type FiscalNav, type OverviewData } from "./types";
import { bureauShare } from "./bureau-share";
import { fmtDate, fmtNum } from "./util";
import { ExternalLink } from "./ui";

const regions = ["华北", "东北", "华东", "华中", "华南", "西南", "西北"];

export function BureauExplorer({ data, nav }: { data: OverviewData; nav: FiscalNav }) {
  const cards = (data.bureauCards ?? []).filter((b) => b.code);
  const navigate = useNavigate();
  const selected = nav.params.previewBureau || DEFAULT_BUREAU;
  const select = (code: string) => {
    void navigate(nav.href({ previewBureau: code }), { replace: true, preventScrollReset: true, defaultShouldRevalidate: false });
  };
  const bureau = cards.find((b) => b.code === selected) ?? cards[0];
  if (!bureau) return null;
  const groups = [...regions, ...new Set(cards.map((b) => b.region || "其他").filter((r) => !regions.includes(r)))]
    .map((region) => ({ region, items: cards.filter((b) => (b.region || "其他") === region) }))
    .filter((g) => g.items.length);
  const categories = data.categories ?? [];
  const { complete, rows } = bureauShare(bureau, data.heat?.cells ?? [], categories.map((c) => c.name));
  const link = (view: "articles" | "bureau", category?: string) => nav.href({
    view, bureau: bureau.code, category, page: null, topic: null, q: null, region: null, date: null, sort: null, compare: null,
  });
  const highlight = bureau.highlight;
  return (
    <section className="card grid min-w-0 overflow-hidden lg:grid-cols-[42%_58%]" aria-label="各地监管局速览">
      <div className="border-b border-line-soft bg-bg-sunk p-4 lg:border-b-0 lg:border-r lg:p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[15px] font-semibold text-ink">各地监管局速览</h2>
          <span className="hidden text-[12px] text-ink-3 lg:inline">选择地区查看业务分布</span>
          <select aria-label="选择监管局" value={bureau.code} onChange={(e) => select(e.target.value)}
            className="rounded-lg border border-line-strong bg-surface px-3 py-2 text-[14px] text-ink lg:hidden">
            {groups.map(({ region, items }) => <optgroup key={region} label={region}>
              {items.map((b) => <option key={b.code} value={b.code}>{b.short || b.name}</option>)}
            </optgroup>)}
          </select>
        </div>
        <div className="mt-3 hidden divide-y divide-line-soft lg:block">
          {groups.map(({ region, items }) => (
            <div className="flex items-baseline gap-2 py-1.5" key={region}>
              <span className="shrink-0 text-[12px] text-ink-3">{region}</span>
              <div className="flex flex-wrap gap-1">
                {items.map((b) => <button type="button" key={b.code} aria-pressed={b.code === bureau.code}
                  className="rounded-md px-2 py-1.5 text-[13px] text-ink-2 hover:bg-surface aria-pressed:bg-accent aria-pressed:text-accent-contrast"
                  onClick={() => select(b.code!)}>{b.short || b.name}</button>)}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="min-w-0 p-4 lg:p-5" aria-live="polite">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[17px] font-semibold text-ink">{bureau.name || bureau.short}</h3>
          <Link className="text-[13px] font-medium text-accent hover:underline" to={link("bureau")}>单局画像与对比 →</Link>
        </div>
        <div className="mb-3 mt-1 text-[12px] text-ink-3">
          <Link className="font-medium text-accent hover:underline" to={link("articles")}>{fmtNum(bureau.sampleSize)} 篇业务动态</Link>
          {complete ? " · 点选业务类别查看文章" : " · 仅展示已确认的重点业务"}
        </div>
        {rows.map(({ name, count, share }) => (
          <Link key={name} to={link("articles", name)} className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 py-1.5 text-[13px] hover:text-accent sm:grid-cols-[11.5em_1fr_auto]">
            <span className="text-ink-2 group-hover:text-accent group-hover:underline">{name}</span>
            <span className="col-span-2 row-start-2 h-1.5 overflow-hidden rounded-full bg-bg-sunk sm:col-span-1 sm:row-start-auto sm:h-2" aria-hidden="true">
              {share !== null && <span className="block h-full rounded-full bg-accent" style={{ width: `${share * 100}%` }} />}
            </span>
            <span className="num text-right font-medium text-ink">{count} 篇
              {share !== null && <span className="inline-block w-14 text-ink-3">{(share * 100).toFixed(1)}%</span>}
            </span>
          </Link>
        ))}
        {!rows.length && <p className="py-6 text-sm text-ink-3">当前时段暂无可展示的业务分布。</p>}
        {highlight?.title && <div className="mt-3 border-t border-line-soft pt-3">
          <div className="mb-1 text-[11.5px] text-ink-3">代表事项 · {fmtDate(highlight.date)}</div>
          <ExternalLink href={highlight.url ?? ""} className="text-[13px] leading-relaxed">{highlight.title}</ExternalLink>
        </div>}
      </div>
    </section>
  );
}
