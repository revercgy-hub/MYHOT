// 财政监管模块的小工具：防御式取值、格式化、检索高亮、CSV/Excel 导出、收藏、管理动作 POST。
import { useCallback, useEffect, useState } from "react";
import type { Coverage } from "./types";

/** 把可能是任意类型/缺失的值安全地当成数组。 */
export function arr<T = unknown>(v: unknown): T[] {
  return Array.isArray(v) ? (v as T[]) : [];
}
export function rec(v: unknown): Record<string, unknown> {
  return v !== null && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}
export function str(v: unknown, fallback = ""): string {
  return typeof v === "string" ? v : fallback;
}
export function finite(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}
export function fmtNum(v: unknown): string {
  const n = finite(v);
  return n === null ? "—" : n.toLocaleString("zh-CN");
}
export function fmtDate(v: unknown): string {
  const s = str(v, "");
  return s ? s.slice(0, 10) : "—";
}
export function fmtDateTime(v: unknown): string {
  const s = str(v, "");
  if (!s) return "—";
  return s.replace("T", " ").slice(0, 16);
}
export function fmtPct(v: number, total: number): string {
  return total > 0 ? `${Math.round((v / total) * 100)}%` : "—";
}

/** 环比：最近 30 天相对前 30 天。前 30 天为 0 时不给出百分比，避免编造。 */
export function delta(last: unknown, prev: unknown): { text: string; tone: "up" | "down" | "flat" | "na" } {
  const l = finite(last);
  const p = finite(prev);
  if (l === null || p === null) return { text: "—", tone: "na" };
  if (p === 0) return l > 0 ? { text: "新增", tone: "up" } : { text: "持平", tone: "flat" };
  const pct = Math.round(((l - p) / p) * 100);
  if (pct > 0) return { text: `+${pct}%`, tone: "up" };
  if (pct < 0) return { text: `${pct}%`, tone: "down" };
  return { text: "持平", tone: "flat" };
}

/** 数据覆盖说明。接口未给 complete 时，由 expectedFrom 与 from 推断是否覆盖完整窗口。 */
export function coverageInfo(c: Coverage | null | undefined): { label: string; warning: string | null; updated: string | null } {
  if (!c) return { label: "数据覆盖范围未知（接口未返回 coverage）", warning: null, updated: null };
  const from = str(c.from, "") || null;
  const to = str(c.to, "") || null;
  const expected = str(c.expectedFrom, "") || null;
  const label = from || to ? `数据覆盖 ${fmtDate(from)} 至 ${fmtDate(to)}` : "暂无数据覆盖";
  const complete = typeof c.complete === "boolean" ? c.complete : !expected || (!!from && from <= expected);
  let warning: string | null = null;
  if (!complete) {
    warning = expected
      ? `数据尚未覆盖完整历史窗口（应自 ${fmtDate(expected)} 起）。当前统计仅反映已采集区间，早期数据缺失，请谨慎解读趋势与总量。`
      : "数据尚未覆盖完整历史窗口，当前统计仅反映已采集区间，请谨慎解读趋势与总量。";
  }
  if (str(c.note, "")) warning = `${warning ? `${warning} ` : ""}${str(c.note)}`;
  return { label, warning, updated: str(c.updatedAt, "") || null };
}

/** 把文本按检索词切成命中/未命中片段，用于高亮（不改动原文）。 */
export function highlightParts(text: string, q: string): Array<{ text: string; hit: boolean }> {
  if (!q) return [{ text, hit: false }];
  const lower = text.toLowerCase();
  const needle = q.toLowerCase();
  if (!needle) return [{ text, hit: false }];
  const parts: Array<{ text: string; hit: boolean }> = [];
  let i = 0;
  while (i < text.length) {
    const idx = lower.indexOf(needle, i);
    if (idx === -1) {
      parts.push({ text: text.slice(i), hit: false });
      break;
    }
    if (idx > i) parts.push({ text: text.slice(i, idx), hit: false });
    parts.push({ text: text.slice(idx, idx + needle.length), hit: true });
    i = idx + needle.length;
  }
  return parts;
}

export function matches(text: string, q: string): boolean {
  return !q || text.toLowerCase().includes(q.toLowerCase());
}

// ---------------------------------------------------------------------------
// 导出：CSV / Excel（.xls 为 Excel 可直接打开的 HTML 表格，无第三方依赖）
// ---------------------------------------------------------------------------

export interface ExportColumn { key: string; label: string; }
export type ExportRow = Record<string, string>;

export function downloadFile(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
function csvEscape(s: string): string {
  return `"${String(s ?? "").replace(/"/g, '""')}"`;
}
export function toCsv(rows: ExportRow[], columns: ExportColumn[]): string {
  const lines = [columns.map((c) => csvEscape(c.label)).join(",")];
  for (const r of rows) lines.push(columns.map((c) => csvEscape(r[c.key] ?? "")).join(","));
  return `\uFEFF${lines.join("\r\n")}`;
}
function htmlEscape(s: string): string {
  return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
export function toXls(rows: ExportRow[], columns: ExportColumn[]): string {
  const head = columns.map((c) => `<th>${htmlEscape(c.label)}</th>`).join("");
  const body = rows
    .map((r) => `<tr>${columns.map((c) => `<td>${htmlEscape(r[c.key] ?? "")}</td>`).join("")}</tr>`)
    .join("");
  return `<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"></head><body><table border="1"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></body></html>`;
}

// ---------------------------------------------------------------------------
// 收藏（浏览器本地，无后端时也不会伪造成功状态）
// ---------------------------------------------------------------------------

const FAV_KEY = "fiscal:favorites";
export function useFavorites() {
  const [ids, setIds] = useState<string[]>([]);
  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(FAV_KEY) ?? "[]") as unknown;
      setIds(Array.isArray(raw) ? raw.filter((x): x is string => typeof x === "string") : []);
    } catch {
      setIds([]);
    }
  }, []);
  const toggle = useCallback((id: string) => {
    setIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(FAV_KEY, JSON.stringify(next));
      } catch {
        // localStorage 不可用时收藏仅在当前会话有效
      }
      return next;
    });
  }, []);
  const has = useCallback((id: string) => ids.includes(id), [ids]);
  return { ids, toggle, has };
}

// ---------------------------------------------------------------------------
// 管理动作 / 写接口：same-origin POST，带 x-csrf-token；未登录不发请求，明确说明。
// ---------------------------------------------------------------------------

export interface PostResult { ok: boolean; status: number; message: string; }

export async function postFiscal(path: string, body: unknown, csrf: string | null): Promise<PostResult> {
  if (!csrf) return { ok: false, status: 401, message: "未登录，没有管理权限，请先登录管理员账号后再操作" };
  try {
    const res = await fetch(path, {
      method: "POST",
      credentials: "same-origin",
      headers: { "content-type": "application/json", "x-csrf-token": csrf },
      body: JSON.stringify(body ?? {}),
    });
    let message = `请求完成（${res.status}）`;
    try {
      const j = (await res.json()) as { detail?: unknown; message?: unknown };
      if (typeof j?.detail === "string") message = j.detail;
      else if (typeof j?.message === "string") message = j.message;
    } catch {
      // 非 JSON 响应
    }
    if (!res.ok) return { ok: false, status: res.status, message: message || `请求失败（${res.status}）` };
    return { ok: true, status: res.status, message };
  } catch {
    return { ok: false, status: 0, message: "网络错误，请稍后再试" };
  }
}

/** 数组去重（来源链接去重等）。 */
export function uniqueStrings(v: unknown): string[] {
  return Array.from(new Set(arr<string>(v).filter((s): s is string => typeof s === "string" && s.length > 0)));
}
