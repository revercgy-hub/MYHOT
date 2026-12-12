import { Link } from "react-router";
import type { PolicySpecialSummary } from "@aihot/contracts/site";
import { beijingDate } from "../lib/format";
import { IconArrowRight } from "./icons";

export function PolicySpecialLinks({ specials }: { specials: PolicySpecialSummary[] }) {
  if (!specials.length) return null;
  return (
    <nav aria-label="重大政策专题" className="mb-5 mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
      {specials.map((s) => (
        <Link key={s.slug} to={`/specials/${s.slug}`}
          className="group flex min-w-0 items-start justify-between gap-2 rounded-xl bg-accent-soft px-3.5 py-3 text-accent-ink transition-colors hover:bg-accent-softer sm:px-4">
          <div className="min-w-0">
            <div className="text-[10px] font-semibold tracking-[0.04em] text-accent">重大政策专题</div>
            <div className="mt-0.5 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
              <span className="text-[14px] font-semibold leading-snug text-ink group-hover:text-accent">{s.name}</span>
              <span className="shrink-0 text-[11px] text-ink-4">{s.count} 条 · {beijingDate(s.latest.timelineAt)}</span>
            </div>
            <p className="mt-1 line-clamp-2 text-[12px] leading-[1.6] text-ink-3">{s.latest.title}</p>
          </div>
          <span className="mt-0.5 shrink-0 text-accent" aria-hidden="true">
            <IconArrowRight size={16} />
          </span>
        </Link>
      ))}
    </nav>
  );
}
