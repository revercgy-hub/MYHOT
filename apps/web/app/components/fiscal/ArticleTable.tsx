// 动态信息库（完整视图）：标题/正文检索高亮、按局/主类/专题/日期组合筛选、
// 按发布日期或采集时间排序、点击展开详情抽屉（清洗正文 / AI 摘要 / 去重来源链接 / 收藏 / 人工修正分类入口）、
// CSV/Excel 导出。所有条目与数字来自接口；筛选/排序/高亮均在浏览器内完成，接口已筛选时结果一致。
import { Link, useNavigate } from "react-router";
import { useEffect, useMemo, useState } from "react";
import { Button, Select } from "../ui/Controls";
import { IconBookmark, IconClose, IconExternal, IconSearch } from "../icons";
import { EmptyBlock, ExportButtons, FavoriteButton, FilterSelect, InlineNotice, Section, StatPill, Tag } from "./ui";
import { highlightParts, str, arr, fmtDate, fmtDateTime, fmtNum, toCsv, toXls, downloadFile, uniqueStrings, useFavorites, postFiscal, type ExportColumn, type ExportRow } from "./util";
import { CLASSIFY_ENDPOINT, type ArticlesData, type FiscalArticle, type FilterOptions, type Option, type ViewCtx } from "./types";

function optsFromStrings(values: string[]): Option[] {
  return Array.from(new Set(values.filter((v) => typeof v === "string" && v.length > 0)))
    .sort((a, b) => a.localeCompare(b, "zh-CN"))
    .map((v) => ({ value: v, label: v }));
}
function deriveBureauOptions(articles: FiscalArticle[], fo: FilterOptions | undefined): Option[] {
  if (fo?.bureaus?.length) return fo.bureaus;
  const m = new Map<string, string>();
  for (const a of articles) {
    const code = str(a.bureauCode, "") || str(a.bureau, "");
    if (code) m.set(code, str(a.bureau, "") || code);
  }
  return Array.from(m, ([value, label]) => ({ value, label })).sort((a, b) => a.value.localeCompare(b.value));
}
function deriveCategoryOptions(articles: FiscalArticle[], fo: FilterOptions | undefined): Option[] {
  if (fo?.categories?.length) return fo.categories;
  return optsFromStrings(articles.map((a) => str(a.category, "")));
}
function deriveTopicOptions(articles: FiscalArticle[], fo: FilterOptions | undefined): Option[] {
  if (fo?.topics?.length) return fo.topics;
  return optsFromStrings(articles.flatMap((a) => arr<string>(a.topics)));
}

/** 检索命中高亮；不改动原文。 */
function Highlight({ text, q }: { text: string; q: string }) {
  if (!q) return <>{text}</>;
  return (
    <>
      {highlightParts(text, q).map((p, i) =>
        p.hit ? <mark key={i} className="rounded-[3px] bg-amber-soft px-0.5 text-amber-ink">{p.text}</mark> : <span key={i}>{p.text}</span>,
      )}
    </>
  );
}
function snippet(text: string, q: string, len = 90): string {
  if (!text) return "";
  if (!q) return text.slice(0, len);
  const idx = text.toLowerCase().indexOf(q.toLowerCase());
  if (idx === -1) return text.slice(0, len);
  const start = Math.max(0, idx - 24);
  return `${start > 0 ? "…" : ""}${text.slice(start, start + len)}${start + len < text.length ? "…" : ""}`;
}

const EXPORT_COLUMNS: ExportColumn[] = [
  { key: "title", label: "标题" },
  { key: "bureau", label: "发布机构" },
  { key: "publishedAt", label: "发布日期" },
  { key: "collectedAt", label: "采集时间" },
  { key: "category", label: "主类" },
  { key: "topics", label: "专题标签" },
  { key: "originalUrl", label: "原文链接" },
];
function exportRow(a: FiscalArticle): ExportRow {
  return {
    title: str(a.title, ""),
    bureau: str(a.bureau, ""),
    publishedAt: fmtDate(a.publishedAt),
    collectedAt: fmtDateTime(a.collectedAt),
    category: str(a.category, ""),
    topics: arr<string>(a.topics).join(" / "),
    originalUrl: str(a.originalUrl, ""),
  };
}

async function allMatchingArticles(params: Record<string, string>) {
  const query = new URLSearchParams(params);
  query.delete("view");
  query.set("limit", "200");
  const rows = new Map<string, FiscalArticle>();
  let expected = 0;
  for (let page = 1; ; page++) {
    query.set("page", String(page));
    const response = await fetch(`/api/fiscal/view/articles?${query}`);
    if (!response.ok) throw new Error("读取全部筛选结果失败，请重试。");
    const result: ArticlesData = await response.json();
    expected = result.total ?? 0;
    const batch = result.articles ?? [];
    for (const article of batch) if (article.id) rows.set(article.id, article);
    if (page * 200 >= expected || !batch.length) break;
  }
  if (rows.size !== expected) throw new Error("结果已更新，请重新读取。");
  return Array.from(rows.values());
}

export function ArticlesView({ data, ctx }: { data: ArticlesData; ctx: ViewCtx }) {
  const articles = arr<FiscalArticle>(data.articles);
  const fo = data.filterOptions;
  const p = ctx.nav.params;
  const favs = useFavorites();

  const [q, setQ] = useState(p.q || "");
  const [bureau, setBureau] = useState(p.bureau || "");
  const [category, setCategory] = useState(p.category || "");
  const [topic, setTopic] = useState(p.topic || "");
  const [dateFrom, setDateFrom] = useState(p.from || "");
  const [dateTo, setDateTo] = useState(p.to || "");
  const [sort, setSort] = useState<"published" | "collected">(p.sort === "collected" ? "collected" : "published");
  const [favOnly, setFavOnly] = useState(false);
  const navigate = useNavigate();
  const [allRows, setAllRows] = useState<FiscalArticle[] | null>(null);
  const [busy, setBusy] = useState(false);
  const page = data.page ?? 1;
  const pageCount = Math.max(1, Math.ceil((data.total ?? 0) / (data.limit ?? 50)));
  const applyFilters = (overrides: Record<string, string | null> = {}) =>
    navigate(ctx.nav.href({ q, bureau, category, topic, from: dateFrom, to: dateTo, sort, page: null, ...overrides }));
  const [active, setActive] = useState<FiscalArticle | null>(null);
  const [notice, setNotice] = useState<{ tone: "ok" | "error" | "neutral"; text: string } | null>(null);

  const bureauOpts = useMemo(() => deriveBureauOptions(articles, fo), [articles, fo]);
  const categoryOpts = useMemo(() => deriveCategoryOptions(articles, fo), [articles, fo]);
  const topicOpts = useMemo(() => deriveTopicOptions(articles, fo), [articles, fo]);

  const visible = favOnly ? (allRows ?? []).filter(a => favs.has(str(a.id, ""))) : articles;
  const withAllRows = async (action: (rows: FiscalArticle[]) => void) => {
    setBusy(true);
    try {
      const rows = allRows ?? await allMatchingArticles(p);
      setAllRows(rows);
      action(rows);
    } catch (error) {
      setNotice({ tone: "error", text: error instanceof Error ? error.message : "读取失败，请重试。" });
    } finally { setBusy(false); }
  };
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setActive(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active]);

  const doExport = (kind: "csv" | "xls") => withAllRows((all) => {
    const rows = (favOnly ? all.filter(a => favs.has(str(a.id, ""))) : all).map(exportRow);
    if (kind === "csv") downloadFile("fiscal-articles.csv", toCsv(rows, EXPORT_COLUMNS), "text/csv;charset=utf-8");
    else downloadFile("fiscal-articles.xls", toXls(rows, EXPORT_COLUMNS), "application/vnd.ms-excel;charset=utf-8");
  });
  const resetFilters = () => navigate(ctx.nav.href({ page: null, q: null, bureau: null, region: null, category: null, topic: null, sort: null, from: null, to: null, range: "90" }));

  return (
    <div className="space-y-4">
      <Section title="动态信息库" hint="标题 / 正文检索、组合筛选、排序、详情与导出" actions={<ExportButtons onCsv={() => doExport("csv")} onExcel={() => doExport("xls")} disabled={busy || !visible.length} />}>
        <form onSubmit={e => { e.preventDefault(); void applyFilters(); }} className="flex flex-wrap items-end gap-2">
          <label className="relative flex-1 min-w-[200px]">
            <span className="sr-only">检索标题与正文</span>
            <IconSearch size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-4" />
            <input
              value={q}
              onChange={(e) => { setQ(e.target.value); }}
              placeholder="检索标题 / 正文 / AI 摘要…"
              className="h-9 w-full rounded-full border border-line-strong bg-surface pl-9 pr-3 text-[13px] text-ink-2 outline-none transition-colors placeholder:text-ink-4 focus:border-accent"
            />
          </label>
          <FilterSelect label="按局" value={bureau} options={bureauOpts} onChange={(v) => { setBureau(v); }} />
          <FilterSelect label="主类" value={category} options={categoryOpts} onChange={(v) => { setCategory(v); }} />
          <FilterSelect label="专题" value={topic} options={topicOpts} onChange={(v) => { setTopic(v); }} />
          <label className="inline-flex flex-col gap-1">
            <span className="text-[11px] text-ink-4">发布日期起</span>
            <input type="date" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); }} className="h-8 rounded-control border border-line-strong bg-surface px-2 text-[12.5px] text-ink-2 outline-none focus:border-accent" />
          </label>
          <label className="inline-flex flex-col gap-1">
            <span className="text-[11px] text-ink-4">发布日期止</span>
            <input type="date" value={dateTo} onChange={(e) => { setDateTo(e.target.value); }} className="h-8 rounded-control border border-line-strong bg-surface px-2 text-[12.5px] text-ink-2 outline-none focus:border-accent" />
          </label>
          <button type="submit" className="rounded-full bg-accent px-4 py-2 text-sm text-white">筛选</button>
        </form>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-full bg-bg-sunk p-[3px] ring-1 ring-inset ring-line-soft">
              {(["published", "collected"] as const).map((k) => (
                <button key={k} type="button" onClick={() => { setSort(k); void applyFilters({ sort: k }); }} className={`rounded-full px-3 py-1 text-[12px] font-medium transition-colors ${sort === k ? "bg-surface text-ink shadow-[var(--shadow-thumb)]" : "text-ink-3 hover:text-ink"}`}>
                  {k === "published" ? "按发布日期" : "按采集时间"}
                </button>
              ))}
            </div>
            <button type="button" disabled={busy} onClick={() => { if (favOnly) setFavOnly(false); else void withAllRows(() => setFavOnly(true)); }} aria-pressed={favOnly} className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12.5px] transition-colors ${favOnly ? "bg-amber-soft text-amber-ink" : "bg-bg-sunk text-ink-3 hover:text-ink"}`}>
              <IconBookmark size={14} filled={favOnly} /> 仅看收藏
            </button>
            <Button size="sm" variant="ghost" onClick={resetFilters}>清除筛选</Button>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[12px] text-ink-4">
            <StatPill label="匹配总数" value={fmtNum(data.total ?? articles.length)} />
            <span>当前显示 <span className="num font-semibold text-ink">{fmtNum(visible.length)}</span> 条</span>
          </div>
        </div>
      </Section>

      {visible.length === 0 ? (
        <EmptyBlock title="没有符合条件的动态">{articles.length === 0 ? "该接口暂无动态数据。若接口尚未实现或采集未完成，请稍后再试。" : "试试放宽筛选条件或清除检索词。"}</EmptyBlock>
      ) : (
        <ul className="card divide-y divide-line-soft overflow-hidden">
          {visible.map((a, i) => {
            const id = str(a.id, "") || `${str(a.title, "")}-${i}`;
            const body = str(a.cleanText, "") || str(a.body, "");
            const summ = str(a.aiSummary, "");
            const topics = arr<string>(a.topics);
            return (
              <li key={id} className="group grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 px-4 py-3 transition-colors hover:bg-bg-sunk/60 sm:px-5 dark:hover:bg-bg-muted/40">
                <button type="button" onClick={() => setActive(a)} className="min-w-0 text-left">
                  <div className="text-[13.5px] font-medium leading-snug text-ink group-hover:text-accent">
                    <Highlight text={str(a.title, "（无标题）")} q={q} />
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] text-ink-4">
                    <span className="font-medium text-ink-3">{str(a.bureau, "—")}</span>
                    <span className="num">发布 {fmtDate(a.publishedAt)}</span>
                    <span className="num">采集 {fmtDateTime(a.collectedAt)}</span>
                    {a.category && <Tag tone="accent">{a.category}</Tag>}
                    {topics.slice(0, 2).map((t) => <Tag key={t}>{t}</Tag>)}
                  </div>
                  {(q || summ || body) && (
                    <p className="mt-1 line-clamp-1 text-[12px] leading-relaxed text-ink-4">
                      <Highlight text={snippet(summ || body, q)} q={q} />
                    </p>
                  )}
                </button>
                <div className="flex shrink-0 items-center gap-0.5">
                  <FavoriteButton active={favs.has(id)} onClick={() => favs.toggle(id)} />
                  <Button size="sm" variant="ghost" onClick={() => setActive(a)}>详情</Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {!favOnly && pageCount > 1 && <nav aria-label="动态分页" className="flex items-center justify-center gap-4 text-sm">
        {page > 1 && <Link to={ctx.nav.href({ page: String(page - 1) })}>上一页</Link>}
        <span>第 {page} / {pageCount} 页</span>
        {page < pageCount && <Link to={ctx.nav.href({ page: String(page + 1) })}>下一页</Link>}
      </nav>}

      {active && (
        <DetailDrawer article={active} ctx={ctx} categoryOpts={categoryOpts} favActive={favs.has(str(active.id, "") || str(active.title, ""))} onFav={() => favs.toggle(str(active.id, "") || str(active.title, ""))} onClose={() => setActive(null)} onNotice={(t) => setNotice(t)} />
      )}
      {notice && <InlineNotice tone={notice.tone}>{notice.text}</InlineNotice>}
    </div>
  );
}

function DetailDrawer({ article, ctx, categoryOpts, favActive, onFav, onClose, onNotice }: { article: FiscalArticle; ctx: ViewCtx; categoryOpts: Option[]; favActive: boolean; onFav: () => void; onClose: () => void; onNotice: (n: { tone: "ok" | "error" | "neutral"; text: string }) => void }) {
  const [cat, setCat] = useState(str(article.category, ""));
  const [saving, setSaving] = useState(false);
  const sources = uniqueStrings(article.sourceUrls);
  const summary = str(article.aiSummary, "");
  const id = str(article.id, "") || str(article.title, "");

  const saveClassify = async () => {
    setSaving(true);
    const res = await postFiscal(CLASSIFY_ENDPOINT(id), { category: cat, id }, ctx.csrf);
    setSaving(false);
    onNotice({ tone: res.ok ? "ok" : "error", text: res.message });
  };

  return (
    <div className="fixed inset-0 z-[80] flex justify-end" role="dialog" aria-modal="true" aria-label="动态详情">
      <button type="button" aria-label="关闭详情" onClick={onClose} className="absolute inset-0 bg-black/40" />
      <div className="anim-slide-in-x relative flex h-full w-full max-w-[540px] flex-col overflow-y-auto bg-surface shadow-[var(--shadow-pop)] ring-1 ring-line">
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-line bg-surface/95 px-5 py-4 backdrop-blur">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[11.5px] text-ink-4">
              <span className="font-medium text-ink-2">{str(article.bureau, "—")}</span>
              <span className="num">发布 {fmtDate(article.publishedAt)}</span>
              <span className="num">采集 {fmtDateTime(article.collectedAt)}</span>
            </div>
            <h2 className="mt-1 text-[15px] font-semibold leading-snug text-ink">{str(article.title, "—")}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="关闭" className="inline-flex size-8 shrink-0 items-center justify-center rounded-full text-ink-3 hover:bg-bg-sunk hover:text-ink"><IconClose size={18} /></button>
        </div>

        <div className="space-y-5 px-5 py-5">
          <div className="flex flex-wrap gap-2">
            {article.category && <Tag tone="accent">{article.category}</Tag>}
            {arr<string>(article.topics).map((t) => <Tag key={t}>{t}</Tag>)}
          </div>

          <div>
            <h3 className="mb-1.5 text-[12px] font-semibold text-ink-3">AI 摘要</h3>
            {summary ? <p className="rounded-control bg-accent-softer p-3 text-[13px] leading-relaxed text-ink-2 ring-1 ring-inset ring-line-soft">{summary}</p> : <p className="text-[12px] text-ink-4">接口未返回 AI 摘要。</p>}
          </div>

          <div>
            <h3 className="mb-1.5 text-[12px] font-semibold text-ink-3">来源链接（去重后共 {sources.length} 条）</h3>
            {sources.length ? (
              <ul className="space-y-1.5">
                {sources.map((u) => (
                  <li key={u} className="min-w-0">
                    <a href={u} target="_blank" rel="noopener noreferrer" className="inline-flex max-w-full items-start gap-1 break-all text-[12px] text-accent hover:text-accent-ink">
                      <span className="truncate">{u}</span><IconExternal size={13} className="mt-0.5 shrink-0" />
                    </a>
                  </li>
                ))}
              </ul>
            ) : <p className="text-[12px] text-ink-4">接口未返回来源链接。</p>}
            {article.originalUrl && (
              <a href={article.originalUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 text-[12px] font-medium text-accent hover:text-accent-ink">官网原文 <IconExternal size={13} /></a>
            )}
          </div>

          <div className="border-t border-line pt-4">
            <h3 className="mb-2 text-[12px] font-semibold text-ink-3">人工修正分类入口</h3>
            <div className="flex flex-wrap items-end gap-2">
              <label className="inline-flex flex-col gap-1">
                <span className="text-[11px] text-ink-4">主类</span>
                <Select value={cat} onChange={(e) => setCat(e.target.value)} className="min-w-[160px]">
                  <option value="">未分类</option>
                  {categoryOpts.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  {cat && !categoryOpts.some((o) => o.value === cat) && <option value={cat}>{cat}</option>}
                </Select>
              </label>
              <Button size="sm" onClick={saveClassify} disabled={saving}>{saving ? "提交中…" : "提交修正"}</Button>
            </div>
            {!ctx.auth.loggedIn && <p className="mt-2 text-[11.5px] text-ink-4">当前未登录管理员账号，提交会返回权限提示；修正分类需要相应管理权限。</p>}
            <p className="mt-1.5 text-[11px] text-ink-4">修正会 POST 到管理接口；接口未实现或未登录时如实显示结果，不会本地伪造成功。</p>
          </div>

          <div className="flex items-center justify-between border-t border-line pt-4">
            <FavoriteButton active={favActive} onClick={onFav} title={favActive ? "取消收藏" : "收藏此条"} />
            <Button variant="secondary" onClick={onClose}>关闭</Button>
          </div>
        </div>
      </div>
    </div>
  );
}
