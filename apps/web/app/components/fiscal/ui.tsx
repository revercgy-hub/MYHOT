// 财政监管模块共享 UI 原语：区块、KPI、筛选、时间范围、空态/错误态、覆盖提示、标签、收藏、导出。
// 颜色一律用语义 token（Tailwind 类或 CSS 变量），深浅主题都可读。
import { useState, type ReactNode } from "react";
import { useNavigate } from "react-router";
import { Button, Select } from "../ui/Controls";
import { EmptyState } from "../ui/Page";
import { IconBookmark, IconChevronDown, IconDownload, IconExternal, IconInfo } from "../icons";
import { delta, fmtDate, fmtDateTime } from "./util";
import { RANGE_OPTIONS, type Coverage, type FiscalNav, type Option } from "./types";

/** 带标题的卡片区块。 */
export function Section({ title, hint, actions, children, className = "", id }: { title: ReactNode; hint?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} aria-labelledby={id ? `${id}-title` : undefined} className={`card p-4 sm:p-5 ${className}`}>
      <div className="mb-3.5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1.5">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h2 id={id ? `${id}-title` : undefined} className="text-[14px] font-semibold text-ink">{title}</h2>
          {hint && <p className="text-[11.5px] text-ink-4">{hint}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {children}
    </section>
  );
}

/** KPI 数字卡。value 为 null/undefined 时显示「—」，绝不编造。 */
export function KpiCard({ label, value, sub, tone = "accent" }: { label: string; value: ReactNode; sub?: ReactNode; tone?: "accent" | "ok" | "amber" | "hot" | "neutral" }) {
  const toneCls: Record<string, string> = {
    accent: "text-accent",
    ok: "text-ok",
    amber: "text-amber-ink",
    hot: "text-hot",
    neutral: "text-ink",
  };
  return (
    <div className="card flex flex-col justify-between px-4 py-3.5 sm:px-5 sm:py-4">
      <div className="text-[12px] text-ink-3">{label}</div>
      <div className={`num mt-2 text-[26px] font-semibold leading-none tracking-[-0.02em] ${toneCls[tone]}`}>{value ?? "—"}</div>
      {sub && <div className="mt-2 text-[11.5px] text-ink-4">{sub}</div>}
    </div>
  );
}

/** 小统计徽标（横向排列用）。 */
export function StatPill({ label, value }: { label: string; value: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-control bg-bg-sunk px-2.5 py-1.5 text-[12px] text-ink-3 ring-1 ring-inset ring-line-soft">
      {label}
      <span className="num font-semibold text-ink">{value ?? "—"}</span>
    </span>
  );
}

/** 通用筛选下拉。 */
export function FilterSelect({ label, value, options, allLabel = "全部", onChange, className = "" }: { label: string; value: string; options: Option[]; allLabel?: string; onChange: (v: string) => void; className?: string }) {
  return (
    <label className={`inline-flex flex-col gap-1 ${className}`}>
      <span className="text-[11px] text-ink-4">{label}</span>
      <Select value={value} onChange={(e) => onChange(e.target.value)} className="min-w-[132px]">
        <option value="">{allLabel}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </Select>
    </label>
  );
}

/** 全局时间筛选：90/30/180/365/自定义，默认 90；用 URL 查询参数保持可分享。 */
export function RangePicker({ nav }: { nav: FiscalNav }) {
  const navigate = useNavigate();
  const range = nav.params.range || "90";
  const [from, setFrom] = useState(nav.params.from || "");
  const [to, setTo] = useState(nav.params.to || "");
  const onRange = (v: string) => {
    if (v === "custom") {
      navigate(nav.href({ range: "custom", from: from || null, to: to || null }));
    } else {
      navigate(nav.href({ range: v, from: null, to: null }));
    }
  };
  return (
    <div className="flex flex-wrap items-end gap-2">
      <label className="inline-flex flex-col gap-1">
        <span className="text-[11px] text-ink-4">统计时间范围</span>
        <Select value={range === "custom" ? "custom" : range} onChange={(e) => onRange(e.target.value)} className="min-w-[120px]">
          {RANGE_OPTIONS.map((o) => (
            <option key={o.key} value={o.key}>{o.label}</option>
          ))}
        </Select>
      </label>
      {range === "custom" && (
        <div className="flex flex-wrap items-end gap-2">
          <label className="inline-flex flex-col gap-1">
            <span className="text-[11px] text-ink-4">起</span>
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-8 rounded-control border border-line-strong bg-surface px-2 text-[12.5px] text-ink-2 outline-none focus:border-accent" />
          </label>
          <label className="inline-flex flex-col gap-1">
            <span className="text-[11px] text-ink-4">止</span>
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-8 rounded-control border border-line-strong bg-surface px-2 text-[12.5px] text-ink-2 outline-none focus:border-accent" />
          </label>
          <Button size="sm" onClick={() => navigate(nav.href({ range: "custom", from: from || null, to: to || null }))}>应用</Button>
        </div>
      )}
    </div>
  );
}

/** 页首数据覆盖说明：起止日期 + 未覆盖完整窗口的明确提示。 */
export function CoverageBanner({ coverage }: { coverage: Coverage | null }) {
  const info = (() => {
    if (!coverage) return { label: "数据覆盖范围未知（接口未返回 coverage）", warning: null as string | null, updated: null as string | null };
    const from = coverage.from ?? null;
    const to = coverage.to ?? null;
    const expected = coverage.expectedFrom ?? null;
    const label = from || to ? `数据覆盖 ${fmtDate(from)} 至 ${fmtDate(to)}` : "暂无数据覆盖";
    const complete = typeof coverage.complete === "boolean" ? coverage.complete : !expected || (!!from && from <= expected);
    let warning: string | null = complete ? null : expected
      ? `数据尚未覆盖完整历史窗口（应自 ${fmtDate(expected)} 起）。当前统计仅反映已采集区间，早期数据缺失，请谨慎解读趋势与总量。`
      : "数据尚未覆盖完整历史窗口，当前统计仅反映已采集区间，请谨慎解读趋势与总量。";
    if (coverage.note) warning = `${warning ? `${warning} ` : ""}${coverage.note}`;
    return { label, warning, updated: coverage.updatedAt ?? null };
  })();
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-ink-3">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-bg-sunk px-2.5 py-1 ring-1 ring-inset ring-line-soft">
          <span className="size-1.5 rounded-full bg-accent" aria-hidden="true" />
          <span className="num">{info.label}</span>
        </span>
        {info.updated && <span className="text-ink-4">更新于 <span className="num">{fmtDateTime(info.updated)}</span></span>}
      </div>
      {info.warning && (
        <p className="flex items-start gap-1.5 rounded-control bg-amber-soft px-3 py-2 text-[12px] leading-relaxed text-amber-ink">
          <IconInfo size={14} className="mt-0.5 shrink-0" />
          <span>{info.warning}</span>
        </p>
      )}
    </div>
  );
}

/** 真实空态。 */
export function EmptyBlock({ title, children, className = "" }: { title: ReactNode; children?: ReactNode; className?: string }) {
  return (
    <div className={`card rounded-sheet ${className}`}>
      <EmptyState title={title}>{children ?? "该接口暂无数据。若尚未完成采集或接口未实现，请稍后再试。"}</EmptyState>
    </div>
  );
}

/** 真实错误态：显示接口状态码与说明，不伪造统计值。 */
export function ErrorBlock({ status, message }: { status: number; message: string }) {
  return (
    <div className="flex items-start gap-2.5 rounded-control bg-hot-soft px-3.5 py-3 text-[12.5px] leading-relaxed text-hot">
      <IconInfo size={15} className="mt-0.5 shrink-0" />
      <div>
        <div className="font-semibold">数据接口不可用（HTTP {status || "—"}）</div>
        <div className="mt-0.5 text-ink-3">{message}</div>
        <div className="mt-0.5 text-ink-4">本页所有数字均来自实时接口，接口报错时不展示任何占位或模拟统计值。</div>
      </div>
    </div>
  );
}

/** 操作结果行内提示。 */
export function InlineNotice({ tone = "neutral", children }: { tone?: "ok" | "error" | "neutral"; children: ReactNode }) {
  const cls = tone === "ok" ? "bg-ok-soft text-ok-ink" : tone === "error" ? "bg-hot-soft text-hot" : "bg-bg-sunk text-ink-3";
  return <p className={`rounded-control px-3 py-2 text-[12px] leading-relaxed ${cls}`}>{children}</p>;
}

/** 主题/专题标签。 */
export function Tag({ children, tone = "neutral" }: { children: ReactNode; tone?: "accent" | "neutral" }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] leading-snug ${tone === "accent" ? "bg-accent-soft text-accent" : "bg-bg-sunk text-ink-3 ring-1 ring-inset ring-line-soft"}`}>
      {children}
    </span>
  );
}

/** 环比标记。 */
export function DeltaBadge({ last, prev }: { last: unknown; prev: unknown }) {
  const d = delta(last, prev);
  const cls = d.tone === "up" ? "text-ok" : d.tone === "down" ? "text-hot" : "text-ink-4";
  return <span className={`num text-[12px] font-medium ${cls}`} title="最近 30 天相对前 30 天">{d.text}</span>;
}

/** 收藏按钮。 */
export function FavoriteButton({ active, onClick, title }: { active: boolean; onClick: () => void; title?: string }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active} title={title ?? (active ? "取消收藏" : "收藏")} className={`inline-flex size-8 items-center justify-center rounded-full transition-colors ${active ? "text-amber-ink" : "text-ink-4 hover:bg-bg-sunk hover:text-ink"}`}>
      <IconBookmark size={16} filled={active} />
    </button>
  );
}

/** 导出按钮组。 */
export function ExportButtons({ onCsv, onExcel, disabled = false }: { onCsv: () => void; onExcel: () => void; disabled?: boolean }) {
  return (
    <div className="inline-flex items-center gap-1.5">
      <Button size="sm" variant="secondary" onClick={onCsv} disabled={disabled} title="导出为 CSV">
        <IconDownload size={14} /> CSV
      </Button>
      <Button size="sm" variant="secondary" onClick={onExcel} disabled={disabled} title="导出为 Excel（.xls）">
        <IconDownload size={14} /> Excel
      </Button>
    </div>
  );
}

/** 外链按钮（官网原文等）。 */
export function ExternalLink({ href, children, className = "" }: { href: string; children: ReactNode; className?: string }) {
  if (!href) return <span className={`text-ink-4 ${className}`}>{children}</span>;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={`inline-flex items-center gap-1 text-accent hover:text-accent-ink ${className}`}>
      {children}
      <IconExternal size={13} />
    </a>
  );
}

/** 可折叠的方法说明（与站点 <details> 风格一致）。 */
export function Disclosure({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <details className="disclosure group text-[12px] text-ink-4">
      <summary className="flex cursor-pointer items-center gap-1.5 py-1 transition-colors hover:text-ink-2">
        <IconInfo size={14} />
        {title}
        <IconChevronDown size={13} className="ml-auto transition-transform duration-200 group-open:rotate-180" />
      </summary>
      <div className="space-y-1.5 pb-2 pl-[20px] pt-2 leading-relaxed text-ink-3">{children}</div>
    </details>
  );
}
