import type { BureauCard, HeatCell } from "./types.ts";

// Only use a full breakdown if it reconciles with the independently supplied sample.
export function bureauShare(card: BureauCard, cells: HeatCell[], names: string[]) {
  const total = card.sampleSize;
  const own = cells.filter((c) => c.bureau === card.code);
  const counts = new Map(own.map((c) => [c.category, c.state === "zero" ? 0 : c.state === "value" ? c.count : null]));
  const complete = names.length > 0 && own.length === names.length && counts.size === names.length
    && names.every((name) => Number.isSafeInteger(counts.get(name)) && counts.get(name)! >= 0)
    && names.reduce((sum, name) => sum + counts.get(name)!, 0) === total;
  const entries = complete ? names.map((name) => ({ name, count: counts.get(name) })) : card.focus ?? [];
  const rows = entries.flatMap(({ name, count }) => {
    if (!name || typeof count !== "number" || !Number.isSafeInteger(count) || count <= 0) return [];
    const share = total && total >= count ? count / total : null;
    return [{ name, count, share }];
  }).sort((a, b) => b.count - a.count);
  return { complete, rows };
}
