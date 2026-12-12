// 特色案例卡片。核心要求：「原文事实摘录」与「AI 归纳提炼」必须视觉分区并各自标标签，
// 每条 AI 归纳都要显示 evidence_quotes 依据句。也导出精简条目给总览/画像/专题复用。
import { Link } from "react-router";
import { Badge } from "../ui/Badge";
import { ExternalLink, FavoriteButton, Tag } from "./ui";
import { arr, fmtDate, str } from "./util";
import { INSIGHT_LABELS, type CaseBrief, type FiscalCase, type FiscalNav, type Insight } from "./types";

function buildInsights(c: FiscalCase): Insight[] {
  const direct = arr<Insight>(c.insights).filter((i) => i && typeof i === "object");
  if (direct.length) return direct;
  // 接口若把归纳拆成独立字段，也补成带标准标签的洞察条目（依据句为空，如实说明）。
  const rows: Insight[] = [];
  for (const { key, label } of INSIGHT_LABELS) {
    const text = str(c[key], "");
    if (text) rows.push({ label, text, evidenceQuotes: [] });
  }
  return rows;
}

function factQuotes(c: FiscalCase): string[] {
  const all = [...arr<string>(c.factQuotes), ...arr<string>(c.facts)].filter((q): q is string => typeof q === "string" && q.trim().length > 0);
  return Array.from(new Set(all));
}

/** 案例三级准入的展示标签：一般动态不进案例库，因此这里只会出现后两种。 */
const TIER_LABEL: Record<string, string> = { general: "一般动态", practice: "经验做法", innovation: "重点创新" };

export function CaseCard({ c, fav, onFav }: { c: FiscalCase; fav: boolean; onFav: () => void }) {
  const facts = factQuotes(c);
  const insights = buildInsights(c);
  const topics = arr<string>(c.topics).filter((t): t is string => typeof t === "string" && t.length > 0);

  return (
    <article className="card card-hover flex flex-col p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2 text-[12px] text-ink-4">
          <span className="font-medium text-ink-2">{c.bureau ?? "—"}</span>
          <span className="num">{fmtDate(c.date)}</span>
          {c.tier && TIER_LABEL[c.tier] && <Tag tone={c.tier === "innovation" ? "accent" : undefined}>{TIER_LABEL[c.tier]}</Tag>}
          {c.category && <Tag tone="accent">{c.category}</Tag>}
          {topics.map((t) => <Tag key={t}>{t}</Tag>)}
        </div>
        <FavoriteButton active={fav} onClick={onFav} />
      </div>
      <h3 className="mt-2 text-[15px] font-semibold leading-snug text-ink">{c.title ?? "—"}</h3>
      <div className="mt-2 text-[12px]">
        <ExternalLink href={str(c.originalUrl, "")}>官网原文</ExternalLink>
      </div>

      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        {/* 原文事实摘录：中性底色、逐字引用 */}
        <section className="rounded-control bg-bg-sunk p-3 ring-1 ring-inset ring-line-soft">
          <div className="mb-2.5 flex flex-wrap items-center gap-2">
            <Badge tone="ok">原文事实摘录</Badge>
            <span className="text-[11px] text-ink-4">逐字引自官网原文，非加工</span>
          </div>
          {facts.length ? (
            <ul className="space-y-2">
              {facts.map((q, i) => (
                <li key={i} className="border-l-2 border-line-strong pl-2.5 text-[12.5px] leading-relaxed text-ink-2">“{q}”</li>
              ))}
            </ul>
          ) : (
            <p className="text-[12px] leading-relaxed text-ink-4">接口未返回原文事实摘录，故不展示该分区内容。</p>
          )}
        </section>

        {/* AI 归纳提炼：accent 底色 + 标签，每条带依据句 */}
        <section className="rounded-control p-3 ring-1 ring-inset ring-accent/30" style={{ background: "var(--accent-softer)" }}>
          <div className="mb-2.5 flex flex-wrap items-center gap-2">
            <Badge tone="accent">AI 归纳提炼</Badge>
            <span className="text-[11px] text-ink-4">模型归纳，非原文；下列依据句可核对</span>
          </div>
          {insights.length ? (
            <ul className="space-y-3">
              {insights.map((it, i) => {
                const quotes = arr<string>(it.evidenceQuotes).filter((q): q is string => typeof q === "string" && q.trim().length > 0);
                return (
                  <li key={i}>
                    <div className="text-[12px] font-semibold text-ink-2">{str(it.label, "归纳")}</div>
                    <p className="mt-0.5 text-[12.5px] leading-relaxed text-ink-3">{str(it.text, "—")}</p>
                    {quotes.length > 0 ? (
                      <div className="mt-1.5 rounded-mark bg-surface/70 p-2 ring-1 ring-inset ring-line-soft">
                        <div className="mb-1 text-[10.5px] font-medium text-ink-4">依据句 · evidence_quotes</div>
                        <ul className="space-y-1">
                          {quotes.map((q, j) => <li key={j} className="text-[11.5px] leading-relaxed text-ink-3">· “{q}”</li>)}
                        </ul>
                      </div>
                    ) : (
                      <p className="mt-1 text-[11px] text-ink-4">该条归纳未返回依据句。</p>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-[12px] leading-relaxed text-ink-4">接口未返回 AI 归纳提炼与依据句，故不展示该分区内容。</p>
          )}
        </section>
      </div>
    </article>
  );
}

/**
 * 特色案例速览 / 入选案例 / 代表案例的精简条目。
 * 主链接直达官网原文（卡片标题 + 底部「官网原文」），另有「案例详情」进入特色案例视图，
 * 跳转时清掉 topic / tag / category，避免带着专题页的检索条件落到一个空的筛选结果上。
 */
export function CaseBriefLine({ c, nav }: { c: CaseBrief; nav?: FiscalNav }) {
  const topics = arr<string>(c.topics).filter((t): t is string => typeof t === "string" && t.length > 0);
  const url = str(c.originalUrl, "");
  const title = str(c.title, "") || "—";
  // 用稳定文章 ID 精确定位详情，不再拿完整标题做模糊搜索（第二轮整改 §6）。
  const detailHref = nav
    ? (str(c.id, "")
      ? nav.href({ view: "cases", id: str(c.id, ""), q: null, topic: null, tag: null, category: null })
      : nav.href({ view: "cases", q: str(c.title, "") || null, topic: null, tag: null, category: null }))
    : null;
  return (
    <div className="card card-hover group p-3.5">
      <div className="flex items-center justify-between gap-2 text-[11.5px] text-ink-4">
        <span className="truncate font-medium text-ink-2">{c.bureau ?? "—"}</span>
        <span className="num shrink-0">{fmtDate(c.date)}</span>
      </div>
      {url ? (
        <a href={url} target="_blank" rel="noopener noreferrer" className="mt-1 line-clamp-2 block text-[13px] font-medium leading-snug text-ink hover:text-accent">{title}</a>
      ) : (
        <div className="mt-1 line-clamp-2 text-[13px] font-medium leading-snug text-ink">{title}</div>
      )}
      <div className="mt-1.5 flex flex-wrap gap-1">
        {c.category && <Tag tone="accent">{c.category}</Tag>}
        {topics.slice(0, 2).map((t) => <Tag key={t}>{t}</Tag>)}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-3 text-[11.5px]">
        {url ? <ExternalLink href={url}>官网原文</ExternalLink> : <span className="text-ink-4">接口未返回原文链接</span>}
        {detailHref && <Link to={detailHref} prefetch="intent" className="font-medium text-accent hover:text-accent-ink">案例详情 →</Link>}
      </div>
    </div>
  );
}
