// 财政监管模块自绘 SVG 图表：多序列折线、迷你走势、环形图、占比条、100% 堆叠条。
// 不依赖任何图表库；颜色全部来自 CSS 变量 / 语义 token，深浅主题可读；支持窄屏（viewBox 自适应）。
import { useState } from "react";
import { fmtNum } from "./util";
import { categoryColor } from "./types";

export interface LineSeries {
  key: string;
  label: string;
  color: string;
  /** null 表示该周无数据，折线在此断开而不是掉到 0。 */
  values: Array<number | null>;
  /** 虚线：用于对标序列，与目标序列区分（不依赖颜色辨认）。 */
  dash?: boolean;
}

const W = 720;
const PAD = { top: 14, right: 14, bottom: 24, left: 44 };

function niceMax(v: number): number {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
}

export function ChartEmpty({ label = "暂无数据" }: { label?: string }) {
  return <div className="flex items-center justify-center py-10 text-[13px] text-ink-4">{label}</div>;
}

export function Legend({ series }: { series: Array<{ key: string; label: string; color: string; dash?: boolean }> }) {
  return (
    <div className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-ink-3">
      {series.map((s) => (
        <span key={s.key} className="inline-flex items-center gap-1.5">
          <span
            className="inline-block w-3.5"
            style={s.dash
              ? { borderTop: `2px dashed ${s.color}`, height: 0 }
              : { background: s.color, height: 3, borderRadius: 9999 }}
          />
          {s.label}
        </span>
      ))}
    </div>
  );
}

/** 按周趋势折线：可叠加多条序列，hover 显示该周各序列读数。 */
export function LineChart({ labels, series, height = 220, format = fmtNum }: { labels: string[]; series: LineSeries[]; height?: number; format?: (v: number) => string }) {
  const [hover, setHover] = useState<number | null>(null);
  const n = labels.length;
  const flat = series.flatMap((s) => s.values).filter((v): v is number => v !== null && Number.isFinite(v));
  const max = niceMax(Math.max(0, ...flat));
  const iw = W - PAD.left - PAD.right;
  const ih = height - PAD.top - PAD.bottom;
  const x = (i: number) => PAD.left + (n <= 1 ? iw / 2 : (i / (n - 1)) * iw);
  const y = (v: number) => PAD.top + ih - (v / max) * ih;
  if (!n) return <ChartEmpty />;
  const step = Math.max(1, Math.ceil(n / 8));
  // 从最后一列往前按固定间隔取标签：既保证最新一期一定有标签，也不会在末端挤成两坨。
  const shown = new Set<number>();
  for (let i = n - 1; i >= 0; i -= step) shown.add(i);
  return (
    <div>
      <Legend series={series} />
      <div className="relative">
        <svg
          viewBox={`0 0 ${W} ${height}`}
          className="w-full select-none"
          onMouseLeave={() => setHover(null)}
          onMouseMove={(e) => {
            const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
            const px = ((e.clientX - r.left) / r.width) * W;
            setHover(Math.max(0, Math.min(n - 1, Math.round(((px - PAD.left) / iw) * (n - 1)))));
          }}
        >
          {[0, 0.5, 1].map((t) => {
            const gv = t * max;
            return (
              <g key={t}>
                <line x1={PAD.left} x2={W - PAD.right} y1={y(gv)} y2={y(gv)} stroke="var(--line)" />
                <text x={PAD.left - 6} y={y(gv) + 3.5} textAnchor="end" className="fill-[var(--ink-4)] text-[10px]">{format(gv)}</text>
              </g>
            );
          })}
          {labels.map((l, i) => (shown.has(i) ? (
            <text
              key={l + i}
              x={x(i)}
              y={height - 6}
              textAnchor={i === 0 ? "start" : i === n - 1 ? "end" : "middle"}
              className="fill-[var(--ink-4)] text-[10px]"
            >{l}</text>
          ) : null))}
          {series.map((s) => {
            const d = s.values.map((v, i) => (v === null ? "" : `${i && s.values[i - 1] !== null ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`)).join("");
            return <path key={s.key} d={d} fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={s.dash ? "5 4" : undefined} />;
          })}
          {hover !== null && (
            <g>
              <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={PAD.top + ih} stroke="var(--line-strong)" />
              {series.map((s) => {
                const v = s.values[hover];
                return v === null || v === undefined ? null : <circle key={s.key} cx={x(hover)} cy={y(v)} r={3.2} fill="var(--surface)" stroke={s.color} strokeWidth={2} />;
              })}
            </g>
          )}
        </svg>
        {hover !== null && (
          <div
            className="pointer-events-none absolute top-1 z-10 min-w-[130px] rounded-control bg-raised px-3 py-2 text-[12px] shadow-[var(--shadow-pop)] ring-1 ring-line-strong"
            style={{ left: `${(x(hover) / W) * 100}%`, transform: `translateX(${hover > n / 2 ? "-105%" : "5%"})` }}
          >
            <div className="mb-1 font-medium text-ink">{labels[hover]}</div>
            {series.map((s) => (
              <div key={s.key} className="flex items-center justify-between gap-3 text-ink-2">
                <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full" style={{ background: s.color }} />{s.label}</span>
                <span className="num">{s.values[hover] === null || s.values[hover] === undefined ? "—" : format(s.values[hover]!)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/** 迷你走势（列表内的 sparkline）。 */
export function MiniTrend({ values, height = 34, width = 120, color = "var(--accent)" }: { values: Array<number | null>; height?: number; width?: number; color?: string }) {
  const nums = values.filter((v): v is number => v !== null && Number.isFinite(v));
  if (nums.length < 2) return <span className="text-[11px] text-ink-4">—</span>;
  const max = Math.max(...nums);
  const min = Math.min(...nums);
  const span = max - min || 1;
  const x = (i: number) => 2 + (i / (nums.length - 1)) * (width - 4);
  const y = (v: number) => 2 + (1 - (v - min) / span) * (height - 4);
  const d = nums.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="select-none" aria-hidden="true">
      <path d={d} fill="none" stroke={color} strokeWidth={1.6} strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

export interface DonutSegment { label: string; value: number; color: string; }

/** 8 类业务结构环形图 + 图例（数值与占比）。 */
export function Donut({ segments, size = 168, thickness = 22, centerLabel = "条" }: { segments: DonutSegment[]; size?: number; thickness?: number; centerLabel?: string }) {
  const segs = segments.filter((s) => s.value > 0);
  const total = segs.reduce((a, s) => a + s.value, 0);
  const r = (size - thickness) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const circ = 2 * Math.PI * r;
  let acc = 0;
  return (
    <div className="flex flex-wrap items-center gap-6">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="select-none" aria-hidden="true">
          <circle cx={cx} cy={cy} r={r} fill="none" stroke="var(--bg-sunk)" strokeWidth={thickness} />
          {total > 0 && segs.map((s) => {
            const frac = s.value / total;
            const dash = frac * circ;
            const off = -acc * circ;
            acc += frac;
            return <circle key={s.label} cx={cx} cy={cy} r={r} fill="none" stroke={s.color} strokeWidth={thickness} strokeDasharray={`${dash} ${circ - dash}`} strokeDashoffset={off} transform={`rotate(-90 ${cx} ${cy})`} />;
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="num text-[22px] font-semibold leading-none text-ink">{total || "—"}</span>
          <span className="mt-1 text-[11px] text-ink-4">{centerLabel}</span>
        </div>
      </div>
      <ul className="min-w-[150px] flex-1 space-y-1.5">
        {segments.length === 0 && <li className="text-[12px] text-ink-4">暂无数据</li>}
        {segments.map((s) => (
          <li key={s.label} className="flex items-center justify-between gap-3 text-[12.5px]">
            <span className="inline-flex min-w-0 items-center gap-1.5 text-ink-2"><span className="size-2.5 shrink-0 rounded-full" style={{ background: s.color }} /><span className="truncate">{s.label}</span></span>
            <span className="num shrink-0 text-ink-3">
              {fmtNum(s.value)}
              {total > 0 && <span className="ml-1 text-ink-4">{Math.round((s.value / total) * 100)}%</span>}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** 横向占比条（结构占比对比）。 */
export function ShareBars({ rows }: { rows: Array<{ label: string; value: number; color?: string }> }) {
  const sum = rows.reduce((a, r) => a + r.value, 0);
  return (
    <ul className="space-y-2">
      {rows.length === 0 && <li className="text-[12px] text-ink-4">暂无数据</li>}
      {rows.map((r, i) => (
        <li key={r.label} className="text-[12.5px]">
          <div className="flex justify-between gap-3 text-ink-2"><span className="truncate">{r.label}</span><span className="num shrink-0 text-ink-3">{fmtNum(r.value)}{sum ? ` · ${Math.round((r.value / sum) * 100)}%` : ""}</span></div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-bg-sunk">
            <div className="h-full rounded-full" style={{ width: `${sum ? Math.max(1.5, (r.value / sum) * 100) : 0}%`, background: r.color ?? categoryColor(i) }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** 100% 堆叠结构条（计划单列市结构占比对标）。 */
export function StackedShareBar({ segments, height = 12 }: { segments: DonutSegment[]; height?: number }) {
  const total = segments.reduce((a, s) => a + Math.max(0, s.value), 0);
  if (total <= 0) return <div className="w-full rounded-full bg-bg-sunk" style={{ height }} />;
  return (
    <div className="flex w-full overflow-hidden rounded-full bg-bg-sunk" style={{ height }}>
      {segments.map((s) => (
        <div key={s.label} title={`${s.label} ${Math.round((Math.max(0, s.value) / total) * 100)}%`} style={{ width: `${(Math.max(0, s.value) / total) * 100}%`, background: s.color }} />
      ))}
    </div>
  );
}

export interface RadarSeries {
  key: string;
  label: string;
  color: string;
  /** 与 axes 等长；null 表示该轴无数据（不参与绘制）。 */
  values: Array<number | null>;
  /** 虚线不填充，用于对标局。 */
  ghost?: boolean;
}

/**
 * 雷达图（业务侧重对比）：多边形网格 + 各序列闭合折线。
 * 刻度为线性归一（最大值取全部序列的峰值），不显示绝对刻度数字，读数靠右侧数据表，
 * 避免读者把归一化半径误当成绝对量。
 */
export function RadarChart({ axes, series, width = 680, height = 392 }: { axes: string[]; series: RadarSeries[]; width?: number; height?: number }) {
  const n = axes.length;
  if (n < 3) return <ChartEmpty label="雷达图至少需要 3 个轴" />;
  const cx = width / 2;
  const cy = height / 2 + 4;
  const R = Math.min(width / 2 - 76, height / 2 - 40);
  const peak = Math.max(1, ...series.flatMap((s) => s.values.map((v) => v ?? 0)));
  const angle = (i: number) => -Math.PI / 2 + (i * 2 * Math.PI) / n;
  const pt = (i: number, ratio: number): [number, number] => [cx + Math.cos(angle(i)) * R * ratio, cy + Math.sin(angle(i)) * R * ratio];
  const ringPath = (ratio: number) =>
    Array.from({ length: n }, (_, i) => pt(i, ratio)).map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join("") + "Z";
  const rings = [0.25, 0.5, 0.75, 1];
  return (
    <div>
      <Legend series={series.map((s) => ({ key: s.key, label: s.label, color: s.color }))} />
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full select-none" role="img" aria-label={`业务侧重雷达图：${series.map((s) => s.label).join(" 对比 ")}`}>
        {rings.map((r) => (
          <path key={r} d={ringPath(r)} fill={r === 1 ? "var(--bg-sunk)" : "none"} fillOpacity={r === 1 ? 0.35 : 0} stroke="var(--line)" strokeWidth={1} />
        ))}
        {axes.map((_, i) => {
          const [x, y] = pt(i, 1);
          return <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke="var(--line)" strokeWidth={1} />;
        })}
        {series.map((s) => {
          const d = Array.from({ length: n }, (_, i) => {
            const v = s.values[i];
            const ratio = Math.max(0, Math.min(1, (v ?? 0) / peak));
            const [x, y] = pt(i, v === null ? 0 : ratio);
            return `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`;
          }).join("") + "Z";
          return (
            <g key={s.key}>
              <path d={d} fill={s.color} fillOpacity={s.ghost ? 0.06 : 0.16} stroke={s.color} strokeWidth={2} strokeDasharray={s.ghost ? "6 4" : undefined} strokeLinejoin="round" />
              {Array.from({ length: n }, (_, i) => {
                const v = s.values[i];
                if (v === null) return null;
                const [x, y] = pt(i, Math.max(0, Math.min(1, v / peak)));
                return <circle key={i} cx={x} cy={y} r={s.ghost ? 2.6 : 3.4} fill="var(--surface)" stroke={s.color} strokeWidth={2} />;
              })}
            </g>
          );
        })}
        {axes.map((label, i) => {
          // 轴标签放在网格外侧（1.14 倍半径），避免压在顶点与轴线上。
          const [lx, ly] = pt(i, 1.14);
          const cos = Math.cos(angle(i));
          const anchor = cos > 0.2 ? "start" : cos < -0.2 ? "end" : "middle";
          const dx = cos > 0.2 ? 6 : cos < -0.2 ? -6 : 0;
          const dy = Math.sin(angle(i)) > 0.6 ? 8 : 4;
          return (
            <text key={label} x={lx + dx} y={ly + dy} textAnchor={anchor} className="fill-[var(--ink-2)] text-[12px]">
              {label}
            </text>
          );
        })}
      </svg>
    </div>
  );
}

export interface BubbleRow {
  key: string;
  label: string;
  totals: number[];
  color: string;
}

/**
 * 气泡矩阵（业务风向演进）：行 = 主类，列 = 自然月，气泡面积正比于该月篇数。
 * 不完整的首尾月用整列淡色底纹表示，提醒这一列的分母不完整（不逐格画圈，避免噪声）。
 */
export function BubbleMatrix({ columns, rows, partial = [], missing = [], width = 680 }: { columns: string[]; rows: BubbleRow[]; partial?: string[]; missing?: string[]; width?: number }) {
  const m = columns.length;
  if (m === 0 || rows.length === 0) return <ChartEmpty label="接口暂无可聚合的月度数据" />;
  const labelW = 156;
  const top = 34;
  const rowH = 48;
  const height = top + rows.length * rowH + 12;
  const colW = (width - labelW - 16) / m;
  const cxOf = (c: number) => labelW + colW * (c + 0.5);
  const peak = Math.max(1, ...rows.flatMap((r) => r.totals));
  const rOf = (v: number) => (v <= 0 ? 0 : 3 + Math.sqrt(v / peak) * 17);
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full select-none" role="img" aria-label="业务风向月度演进气泡矩阵">
      {columns.map((label, c) =>
        missing.includes(label) ? (
          <rect key={`miss-${label}`} x={cxOf(c) - colW / 2 + 5} y={top - 16} width={colW - 10} height={height - top + 6} rx={10} fill="var(--bg-muted)" opacity={0.6} />
        ) : partial.includes(label) ? (
          <rect key={`bg-${label}`} x={cxOf(c) - colW / 2 + 5} y={top - 16} width={colW - 10} height={height - top + 6} rx={10} fill="var(--bg-sunk)" />
        ) : null,
      )}
      {columns.map((label, c) => (
        <text key={label} x={cxOf(c)} y={20} textAnchor="middle" className={missing.includes(label) || partial.includes(label) ? "fill-[var(--ink-4)] text-[12px]" : "fill-[var(--ink-3)] text-[12px]"}>
          {missing.includes(label) ? `${label} 缺失` : label}
        </text>
      ))}
      {rows.map((r, ri) => {
        const y = top + rowH * ri + rowH / 2;
        return (
          <g key={r.key}>
            {ri < rows.length - 1 && <line x1={labelW - 14} x2={width - 8} y1={y + rowH / 2} y2={y + rowH / 2} stroke="var(--line)" strokeDasharray="2 4" />}
            <text x={labelW - 16} y={y + 4} textAnchor="end" className="fill-[var(--ink-2)] text-[12px]">{r.label}</text>
            {r.totals.map((v, c) => {
              const isMissing = missing.includes(columns[c] ?? "");
              const isPartial = partial.includes(columns[c] ?? "");
              const rad = rOf(v);
              if (isMissing) {
                return (
                  <text key={c} x={cxOf(c)} y={y + 4} textAnchor="middle" className="fill-[var(--ink-4)] text-[11px]">
                    <title>{`${r.label} · ${columns[c]}：该月不在采集覆盖区间内（缺失，不是 0 篇）`}</title>
                    —
                  </text>
                );
              }
              return v > 0 ? (
                <circle key={c} cx={cxOf(c)} cy={y} r={rad} fill={r.color} fillOpacity={isPartial ? 0.45 : 0.85}>
                  <title>{`${r.label} · ${columns[c]}：${v} 篇${isPartial ? "（该月不完整）" : ""}`}</title>
                </circle>
              ) : (
                <circle key={c} cx={cxOf(c)} cy={y} r={2} fill="var(--line-strong)" />
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}
