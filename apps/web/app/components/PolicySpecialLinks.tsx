import { Link } from "react-router";
import { POLICY_SPECIALS } from "@aihot/industry/policy-specials";
import { IconArrowRight } from "./icons";

export function PolicySpecialLinks({ activeDate }: { activeDate?: string }) {
  const specials = POLICY_SPECIALS.filter((s) => !activeDate || (activeDate >= s.from && activeDate <= s.to));
  if (!specials.length) return null;
  return (
    <nav aria-label="重大政策专题" className="mb-5 mt-2 grid gap-3">
      {specials.map((s) => (
        <Link key={s.slug} to={`/specials/${s.slug}`}
          className="group flex items-center justify-between gap-3 rounded-xl bg-accent-soft px-4 py-3 text-accent-ink sm:px-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="text-[12px] font-semibold text-accent">重大政策专题</span>
              <span className="text-[16px] font-semibold text-ink group-hover:text-accent">{s.name}</span>
            </div>
            <p className="mt-1 text-[13px] leading-relaxed text-ink-3">{s.description}</p>
          </div>
          <span className="flex shrink-0 items-center gap-1 text-[13px] font-semibold text-accent">
            <span className="hidden sm:inline">查看专题</span><IconArrowRight size={17} />
          </span>
        </Link>
      ))}
    </nav>
  );
}
