import * as cheerio from "cheerio";
import { collapseWhitespace } from "../lib/text.ts";
import { parseLooseDate } from "../sources/date.ts";
import { sanitizeBody, trimTrailingChrome } from "./sanitize.ts";
import type { ExtractedBody } from "./extract.ts";

export interface SelectedBodyConfig {
  bodySelector?: string;
  allowShortBody?: boolean;
  bodyPolicies?: SelectedBodyPolicy[];
  attachmentScopeSelector?: string;
  publishedAtUtcOffset?: string;
  titleSelector?: string;
  titleRegex?: string;
  publishedAtRegex?: string;
}

export interface SelectedBodyPolicy {
  selector: string;
  minTextChars: number;
  table?: { requiredHeaderCells: string[]; minCompleteDataRows: number };
  divTextBlocks?: true;
}

export interface SelectedArticleEnvelopeConfig extends SelectedBodyConfig {
  articleSelector: string;
  attachmentSelector: string;
  attachmentMode?: "required" | "optional";
}

export interface BodyIdentity {
  title: string;
  publishedAt: Date | null;
}

export interface SelectedBodyResult {
  body: ExtractedBody | null;
  reason: "selector_missing" | "selector_not_unique" | "body_policy_invalid" | "body_policy_ambiguous" | "body_policy_table_invalid" | "body_policy_div_blocks_invalid" | "non_article_container" | "empty_body" | "short_body_not_allowed" | "identity_missing" | "identity_mismatch" | "attachment_scope_invalid" | "attachments_unprocessed" | null;
  attachments: Array<{ url: string; title: string }>;
}

export interface SelectedArticleEnvelopeResult {
  body: ExtractedBody | null;
  attachment: { url: string; title: string } | null;
  attachments?: Array<{ url: string; title: string }>;
  reason: "article_missing" | "article_not_unique" | "body_missing" | "body_not_unique" | "attachment_region_not_unique" | "attachment_required" | "attachment_ambiguous" | "attachment_unsupported" | "attachment_unclassified" | "attachment_url_invalid" | SelectedBodyResult["reason"];
}

const BLOCKED_CONTAINERS = "nav,header,footer,aside,form,template,[role='navigation']";
const STRUCTURED_CONTENT = "p,table,ul,ol,pre,blockquote,figure";
const FILE_LINK = /\.(?:pdf|rar|7z|zip|xls?x?|docx?|pptx?)(?:$|[?#])/i;

function fileReferences($: cheerio.CheerioAPI, article: cheerio.Cheerio<any>, pageUrl: string): Array<{ url: string; title: string }> {
  const found: Array<{ url: string; title: string }> = [];
  article.find("a[href]").each((_i: number, node: any) => {
    const anchor = $(node);
    const href = String(node.attribs?.href ?? "").trim();
    const type = String(node.attribs?.type ?? "").toLowerCase();
    let url: URL;
    try { url = new URL(href, pageUrl); } catch { return; }
    if (!(type === "application/pdf" || FILE_LINK.test(url.pathname))) return;
    if (!(url.protocol === "http:" || url.protocol === "https:") || url.username || url.password) return;
    const title = collapseWhitespace(anchor.text() || anchor.attr("title") || "").slice(0, 300);
    found.push({ url: url.href, title });
  });
  return found;
}

function localDateKey(date: Date, offset: string): string | null {
  if (!Number.isFinite(date.getTime())) return null;
  const match = /^([+-])(\d{2}):?(\d{2})$/.exec(offset);
  if (!match) return null;
  const hours = Number(match[2]);
  const minutes = Number(match[3]);
  if (hours > 14 || minutes > 59 || (hours === 14 && minutes !== 0)) return null;
  const delta = (hours * 60 + minutes) * (match[1] === "+" ? 1 : -1);
  return new Date(date.getTime() + delta * 60_000).toISOString().slice(0, 10);
}

const MAX_IDENTITY_REGEX_CHARS = 1_000;
const IDENTITY_REGEX_FIELDS = ["titleRegex", "publishedAtRegex"] as const;

/** Source-config and direct helper calls share the same fail-closed regex boundary. */
export function validateSelectedBodyIdentityRegexes(config: Record<string, unknown>): string[] {
  const errors: string[] = [];
  for (const field of IDENTITY_REGEX_FIELDS) {
    if (!Object.hasOwn(config, field)) continue;
    const value = config[field];
    if (typeof value !== "string" || !value.trim() || value.length > MAX_IDENTITY_REGEX_CHARS) {
      errors.push(`${field} must be a non-empty string of at most ${MAX_IDENTITY_REGEX_CHARS} characters`);
      continue;
    }
    try { new RegExp(value); }
    catch { errors.push(`${field} must be a valid regular expression`); }
  }
  return errors;
}

function regexCapture(html: string, value: unknown): string | null {
  if (typeof value !== "string" || !value.trim() || value.length > MAX_IDENTITY_REGEX_CHARS) return null;
  try { return new RegExp(value).exec(html)?.[1]?.trim() || null; }
  catch { return null; }
}

function identityFromHtml($: cheerio.CheerioAPI, html: string, offset: string, config: SelectedBodyConfig): BodyIdentity | null {
  const rawConfig = config as SelectedBodyConfig & Record<string, unknown>;
  const hasTitleSelector = Object.hasOwn(rawConfig, "titleSelector");
  const hasTitleRegex = Object.hasOwn(rawConfig, "titleRegex");
  const hasPublishedAtRegex = Object.hasOwn(rawConfig, "publishedAtRegex");
  let titleValue = "";
  if (hasTitleSelector) {
    const selector = rawConfig.titleSelector;
    if (typeof selector !== "string" || !selector.trim() || selector.length > 500) return null;
    try {
      const matches = $(selector);
      if (matches.length !== 1) return null;
      titleValue = matches.first().text();
    } catch {
      return null;
    }
  } else {
    titleValue = hasTitleRegex
      ? regexCapture(html, rawConfig.titleRegex) ?? ""
      : $("meta[name='ArticleTitle']").attr("content") ??
        $("meta[property='og:title']").attr("content") ??
        $("meta[property='article:title']").attr("content") ??
        $("title").first().text();
  }
  const title = collapseWhitespace(titleValue);
  const rawDate = hasPublishedAtRegex
    ? regexCapture(html, rawConfig.publishedAtRegex)
    : $("meta[name='PubDate']").attr("content") ??
      $("meta[property='article:published_time']").attr("content") ??
      $("meta[name='pubdate']").attr("content") ??
      $("time[datetime]").first().attr("datetime") ??
      null;
  const publishedAt = parseLooseDate(rawDate, offset);
  return title && publishedAt ? { title, publishedAt } : null;
}

function pdfLinks($: cheerio.CheerioAPI, baseUrl: string, within?: cheerio.Cheerio<any>): Array<{ url: string; title: string }> {
  const found: Array<{ url: string; title: string }> = [];
  (within ?? $.root()).find("a[href]").each((_, node) => {
    const anchor = $(node);
    const href = anchor.attr("href")?.trim();
    if (!href) return;
    try {
      const url = new URL(href, baseUrl);
      const type = (anchor.attr("type") ?? "").toLowerCase();
      if (!/\.pdf$/i.test(url.pathname) && type !== "application/pdf") return;
      if (!/^https?:$/.test(url.protocol)) return;
      found.push({ url: url.toString(), title: collapseWhitespace(anchor.text() || anchor.attr("title") || "") });
    } catch {
      // An invalid attachment reference cannot become a body or an actionable URL.
    }
  });
  return found;
}

/** Text-only projection of already-sanitized HTML; does not validate source identity or body readiness. */
export function textKeepingTableCells(html: string): string {
  const $ = cheerio.load(html, null, false);
  const source = $.root().html() ?? "";
  const uniqueMarker = (name: string) => {
    let marker = `\u0000selected-body-${name}\u0000`;
    while (source.includes(marker)) marker = `\u0000${marker}`;
    return marker;
  };
  const blockBreak = uniqueMarker("block");
  const lineBreak = uniqueMarker("line");
  const blockTags = new Set([
    "p", "div", "h1", "h2", "h3", "h4", "h5", "h6", "ul", "ol", "li", "blockquote", "pre",
    "figure", "figcaption", "hr", "dl", "dt", "dd",
  ]);
  const readText = (node: any): string => {
    if (node.type === "text") return String(node.data ?? "");
    if (node.type !== "tag") return "";
    const element = $(node);
    if (node.name === "br") return lineBreak;
    if (node.name === "table") {
      const rows = element.find("tr").toArray().map((row) =>
        $(row).find("th,td").toArray().map((cell) => collapseWhitespace($(cell).text())).join(" | "),
      ).filter((row) => row.replace(/[|\s]/g, "").length > 0);
      return rows.length ? `${blockBreak}${rows.join(lineBreak)}${blockBreak}` : "";
    }
    const children = (node.children ?? []).map(readText).join("");
    return blockTags.has(node.name) ? `${blockBreak}${children}${blockBreak}` : children;
  };
  const raw = $.root().contents().toArray().map(readText).join("");
  return raw.split(blockBreak)
    .map((block) => block.split(lineBreak).map(collapseWhitespace).filter(Boolean).join("\n"))
    .filter(Boolean)
    .join("\n\n");
}

function imagesFromHtml(html: string): ExtractedBody["images"] {
  const $ = cheerio.load(html, null, false);
  return $("img[src]").toArray().slice(0, 12).map((node) => {
    const image = $(node);
    const width = Number(image.attr("width"));
    const height = Number(image.attr("height"));
    return {
      kind: "image" as const,
      url: image.attr("src")!,
      width: Number.isFinite(width) && width > 0 ? width : null,
      height: Number.isFinite(height) && height > 0 ? height : null,
    };
  });
}

const MAX_BODY_POLICIES = 8;
const MAX_POLICY_TEXT_CHARS = 1_000_000;
const MAX_POLICY_ROWS = 1_000;
const MAX_POLICY_HEADER_CELLS = 50;

/** Shared shape checks keep direct helper use and source-config validation fail-closed. */
export function validateBodyPolicies(value: unknown): string[] {
  if (!Array.isArray(value) || value.length < 1 || value.length > MAX_BODY_POLICIES) return ["bodyPolicies must contain 1 to 8 policies"];
  const errors: string[] = [];
  value.forEach((raw, index) => {
    const prefix = `bodyPolicies[${index}]`;
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) { errors.push(`${prefix} must be an object`); return; }
    const policy = raw as Record<string, unknown>;
    for (const key of Object.keys(policy)) if (!(["selector", "minTextChars", "table", "divTextBlocks"] as const).includes(key as never)) errors.push(`${prefix}.${key} is unsupported`);
    if (typeof policy.selector !== "string" || !policy.selector.trim() || policy.selector.length > 500) errors.push(`${prefix}.selector must be a non-empty string of at most 500 characters`);
    if (!Number.isSafeInteger(policy.minTextChars) || Number(policy.minTextChars) < 1 || Number(policy.minTextChars) > MAX_POLICY_TEXT_CHARS) errors.push(`${prefix}.minTextChars must be an integer from 1 to ${MAX_POLICY_TEXT_CHARS}`);
    if (policy.divTextBlocks !== undefined && policy.divTextBlocks !== true) errors.push(`${prefix}.divTextBlocks must be true when specified`);
    if (policy.divTextBlocks === true) {
      if (policy.table !== undefined) errors.push(`${prefix}.table and ${prefix}.divTextBlocks cannot be combined`);
      // The old 1500 floor was a crude proxy for "this div container really is the article body".
      // The div-only shape is already pinned by policyDivTextBlocksAreComplete() (>=3 blocks of
      // >=40 chars, no text nodes, no structured nodes, no navigation links) plus page-identity
      // binding, so the floor only served to discard genuine short notices: Shaanxi's TRS pages
      // run 380-1400 chars and were all rejected. 300 keeps a floor against fragment containers
      // without dropping real articles.
      if (Number.isSafeInteger(policy.minTextChars) && Number(policy.minTextChars) < 300) errors.push(`${prefix}.minTextChars must be at least 300 for divTextBlocks`);
    }
    if (policy.table !== undefined) {
      if (!policy.table || typeof policy.table !== "object" || Array.isArray(policy.table)) { errors.push(`${prefix}.table must be an object`); return; }
      const table = policy.table as Record<string, unknown>;
      for (const key of Object.keys(table)) if (!(["requiredHeaderCells", "minCompleteDataRows"] as const).includes(key as never)) errors.push(`${prefix}.table.${key} is unsupported`);
      if (!Array.isArray(table.requiredHeaderCells) || table.requiredHeaderCells.length < 1 || table.requiredHeaderCells.length > MAX_POLICY_HEADER_CELLS ||
        table.requiredHeaderCells.some((cell) => typeof cell !== "string" || !collapseWhitespace(cell) || cell.length > 200)) {
        errors.push(`${prefix}.table.requiredHeaderCells must contain 1 to ${MAX_POLICY_HEADER_CELLS} non-empty strings`);
      } else {
        const normalized = table.requiredHeaderCells.map((cell) => collapseWhitespace(cell as string));
        if (new Set(normalized).size !== normalized.length) errors.push(`${prefix}.table.requiredHeaderCells must be unique`);
      }
      if (!Number.isSafeInteger(table.minCompleteDataRows) || Number(table.minCompleteDataRows) < 1 || Number(table.minCompleteDataRows) > MAX_POLICY_ROWS) errors.push(`${prefix}.table.minCompleteDataRows must be an integer from 1 to ${MAX_POLICY_ROWS}`);
    }
  });
  return errors;
}

function policyTableIsComplete(html: string, policy: SelectedBodyPolicy): boolean {
  if (!policy.table) return true;
  const $ = cheerio.load(html, null, false);
  const tables = $("table");
  if (tables.length !== 1 || tables.find("table").length > 0) return false;
  const table = tables.first();
  if (table.is("[rowspan], [colspan]") || table.find("[rowspan], [colspan]").length > 0) return false;
  const rows = table.find("tr").toArray();
  const required = policy.table.requiredHeaderCells.map(collapseWhitespace);
  const headerIndexes = rows.flatMap((row, index) => {
    const cells = $(row).children("th,td").toArray().map((cell) => collapseWhitespace($(cell).text()));
    return cells.length === required.length && cells.every((cell, i) => cell === required[i]) ? [index] : [];
  });
  if (headerIndexes.length !== 1) return false;
  const headerIndex = headerIndexes[0]!;
  let completeRows = 0;
  for (const row of rows.slice(headerIndex + 1)) {
    const cells = $(row).children("th,td").toArray().map((cell) => collapseWhitespace($(cell).text()));
    if (cells.length !== required.length || cells.some((cell) => !cell)) return false;
    completeRows += 1;
  }
  return completeRows >= policy.table.minCompleteDataRows;
}

function policyDivTextBlocksAreComplete(html: string, pageUrl: string): boolean {
  const $ = cheerio.load(html, null, false);
  // TRS-style editors ship their own <style> block inside the body container. It is not an article
  // block, so it must not count as a non-div child when the div-only shape is validated.
  $("style,script,noscript").remove();
  const contents = $.root().contents().toArray();
  const blocks = contents.filter((node) => node.type === "tag");
  if (contents.some((node) => node.type === "text" && String((node as any).data ?? "").trim()) ||
    blocks.length < 3 || blocks.some((node) => !$(node).is("div"))) return false;
  const divs = $("div");
  // Only anchors that actually point somewhere are a navigation signal. TRS bodies routinely carry
  // <a> elements with no href as in-page section bookmarks (e.g. "一、思想育廉" headings); treating
  // those as navigation rejected otherwise clean article containers.
  if (divs.length !== blocks.length || $("a[href]").length > 0 || $(BLOCKED_CONTAINERS).length > 0 ||
    $("p,table,ul,ol,pre,blockquote,figure").length > 0) return false;

  let effectiveBlocks = 0;
  for (const block of blocks) {
    const sanitized = trimTrailingChrome(sanitizeBody($(block).html() ?? "", pageUrl));
    const text = textKeepingTableCells(sanitized);
    if (collapseWhitespace(text).length >= 40) effectiveBlocks += 1;
  }
  return effectiveBlocks >= 3;
}

function hasUnsupportedTableLayout(html: string): boolean {
  const $ = cheerio.load(html, null, false);
  const tables = $("table");
  return tables.length > 1 || tables.is("[rowspan], [colspan]") || tables.find("[rowspan], [colspan]").length > 0;
}

/** Strict opt-in body extraction for a source-verified, unique article container. */
function extractSelectedBodyCore(
  html: string,
  url: string,
  config: SelectedBodyConfig,
  expected: BodyIdentity,
  options: { pdfAttachmentsPrevalidated?: boolean } = {},
  validatedIdentity?: BodyIdentity,
): SelectedBodyResult {
  const rawConfig = config as SelectedBodyConfig & Record<string, unknown>;
  if (validateSelectedBodyIdentityRegexes(rawConfig).length > 0) {
    return { body: null, reason: "identity_missing", attachments: [] };
  }
  const scopeConfigured = rawConfig.attachmentScopeSelector !== undefined;
  if (scopeConfigured) {
    const scope = rawConfig.attachmentScopeSelector;
    if (typeof scope !== "string" || !scope.trim() || scope.trim().length > 500 ||
      (rawConfig.bodySelector === undefined && rawConfig.bodyPolicies === undefined) ||
      ["articleSelector", "attachmentSelector", "attachmentMode", "pdfDirect"].some((field) => rawConfig[field] !== undefined)) {
      return { body: null, reason: "attachment_scope_invalid", attachments: [] };
    }
  }
  const policies = config.bodyPolicies;
  const policyMode = policies !== undefined;
  if (scopeConfigured && policyMode && validateBodyPolicies(policies).length > 0) {
    return { body: null, reason: "attachment_scope_invalid", attachments: [] };
  }
  if (policyMode && (config.bodySelector !== undefined || config.allowShortBody !== undefined || validateBodyPolicies(policies).length > 0)) {
    return { body: null, reason: "body_policy_invalid", attachments: [] };
  }
  const selector = config.bodySelector?.trim();
  if (!policyMode && !selector) return { body: null, reason: "selector_missing", attachments: [] };
  const $ = cheerio.load(html, null, false);
  let selected: cheerio.Cheerio<any>;
  let activePolicy: SelectedBodyPolicy | undefined;
  if (policyMode) {
    const matched: Array<{ policy: SelectedBodyPolicy; container: cheerio.Cheerio<any> }> = [];
    try {
      for (const policy of policies!) {
        const matches = $(policy.selector);
        if (matches.length > 1) return { body: null, reason: "selector_not_unique", attachments: scopeConfigured ? [] : pdfLinks($, url) };
        if (matches.length === 1) matched.push({ policy, container: matches.first() });
      }
    } catch {
      return { body: null, reason: "body_policy_invalid", attachments: scopeConfigured ? [] : pdfLinks($, url) };
    }
    if (matched.length === 0) return { body: null, reason: "selector_missing", attachments: scopeConfigured ? [] : pdfLinks($, url) };
    if (matched.length !== 1) return { body: null, reason: "body_policy_ambiguous", attachments: scopeConfigured ? [] : pdfLinks($, url) };
    activePolicy = matched[0]!.policy;
    selected = matched[0]!.container;
  } else {
    let matches: cheerio.Cheerio<any>;
    try { matches = $(selector!); }
    catch { return { body: null, reason: "selector_missing", attachments: [] }; }
    if (matches.length !== 1) return { body: null, reason: "selector_not_unique", attachments: scopeConfigured ? [] : pdfLinks($, url) };
    selected = matches.first();
  }
  let attachmentScope: cheerio.Cheerio<any> | null = null;
  if (scopeConfigured) {
    try {
      const scopes = $(String(rawConfig.attachmentScopeSelector).trim());
      if (scopes.length !== 1) return { body: null, reason: "attachment_scope_invalid", attachments: [] };
      attachmentScope = scopes.first();
      if (attachmentScope.is(`html, body, ${BLOCKED_CONTAINERS}`) ||
        !selected.parents().toArray().includes(attachmentScope[0])) {
        return { body: null, reason: "attachment_scope_invalid", attachments: [] };
      }
    } catch {
      return { body: null, reason: "attachment_scope_invalid", attachments: [] };
    }
  }
  const scanAttachments = () => scopeConfigured
    ? attachmentScope ? pdfLinks($, url, attachmentScope) : []
    : pdfLinks($, url);
  const divBlockPolicy = activePolicy?.divTextBlocks === true;
  if (selected.is(BLOCKED_CONTAINERS) || selected.find(BLOCKED_CONTAINERS).length > 0 ||
    (divBlockPolicy && (selected.is("html,body") || selected.parents(BLOCKED_CONTAINERS).length > 0)) ||
    (selected.find(STRUCTURED_CONTENT).length === 0 && !divBlockPolicy)) {
    return { body: null, reason: "non_article_container", attachments: scanAttachments() };
  }
  const rawHtml = selected.html() ?? "";
  const textOutsideLinks = collapseWhitespace(selected.clone().find("a").remove().end().text());
  const rawText = collapseWhitespace(selected.text());
  if (!rawText || !textOutsideLinks) return { body: null, reason: "empty_body", attachments: scanAttachments() };

  if (activePolicy?.table && hasUnsupportedTableLayout(rawHtml)) return { body: null, reason: "body_policy_table_invalid", attachments: scanAttachments() };
  const pageIdentity = validatedIdentity ?? identityFromHtml($, html, config.publishedAtUtcOffset ?? "+08:00", config);
  if (!pageIdentity?.publishedAt || !expected.title.trim() || !expected.publishedAt) {
    return { body: null, reason: "identity_missing", attachments: [] };
  }
  const expectedTitle = collapseWhitespace(expected.title);
  const pageDate = localDateKey(pageIdentity.publishedAt, config.publishedAtUtcOffset ?? "+08:00");
  const expectedDate = localDateKey(expected.publishedAt, config.publishedAtUtcOffset ?? "+08:00");
  if (pageIdentity.title !== expectedTitle || !pageDate || pageDate !== expectedDate) {
    return { body: null, reason: "identity_mismatch", attachments: [] };
  }

  const attachments = options.pdfAttachmentsPrevalidated && !divBlockPolicy ? [] : scanAttachments();
  if ((!options.pdfAttachmentsPrevalidated || divBlockPolicy) && attachments.length > 0) return { body: null, reason: "attachments_unprocessed", attachments };
  if (divBlockPolicy && !policyDivTextBlocksAreComplete(rawHtml, url)) {
    return { body: null, reason: "body_policy_div_blocks_invalid", attachments };
  }

  const clean = trimTrailingChrome(sanitizeBody(rawHtml, url));
  const text = textKeepingTableCells(clean);
  if (!text) return { body: null, reason: "empty_body", attachments };
  if (activePolicy?.table && !policyTableIsComplete(clean, activePolicy)) return { body: null, reason: "body_policy_table_invalid", attachments };
  const measuredTextLength = collapseWhitespace(text).length;
  if (activePolicy ? measuredTextLength < activePolicy.minTextChars : measuredTextLength < 200 && config.allowShortBody !== true) {
    return { body: null, reason: "short_body_not_allowed", attachments };
  }
  return { body: { html: clean, text, images: imagesFromHtml(clean), via: "selector" }, reason: null, attachments };
}

/** Ordinary HTML keeps its page-identity requirement. */
export function extractSelectedBody(
  html: string,
  url: string,
  config: SelectedBodyConfig,
  expected: BodyIdentity,
  options: { pdfAttachmentsPrevalidated?: boolean } = {},
): SelectedBodyResult {
  return extractSelectedBodyCore(html, url, config, expected, options);
}

export interface NfraJsonIdentityExpected extends BodyIdentity {
  docId: number;
}

/** Strict JSON identity entry: caller cannot supply a prevalidated identity or bypass the normal HTML path. */
export function extractNfraJsonSelectedBody(
  jsonText: string,
  canonicalUrl: string,
  config: SelectedBodyConfig,
  expected: NfraJsonIdentityExpected,
): { selected: SelectedBodyResult | null; identityValid: boolean; docId: number | null; publishDate: Date | null; hasAttachmentEvidence: boolean } {
  let canonical: URL;
  try { canonical = new URL(canonicalUrl); } catch { return { selected: null, identityValid: false, docId: null, publishDate: null, hasAttachmentEvidence: false }; }
  const urlIds = canonical.searchParams.getAll("docId");
  const urlCategories = canonical.searchParams.getAll("itemId");
  if (canonical.origin !== "https://www.nfra.gov.cn" || canonical.pathname !== "/cn/view/pages/ItemDetail.html" || canonical.username || canonical.password || canonical.hash ||
    [...canonical.searchParams.keys()].length !== 2 || urlIds.length !== 1 || urlIds[0] !== String(expected.docId) || urlCategories.length !== 1 || urlCategories[0] !== "915") {
    return { selected: null, identityValid: false, docId: null, publishDate: null, hasAttachmentEvidence: false };
  }
  let parsed: unknown;
  try { parsed = JSON.parse(jsonText); } catch { return { selected: null, identityValid: false, docId: null, publishDate: null, hasAttachmentEvidence: false }; }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return { selected: null, identityValid: false, docId: null, publishDate: null, hasAttachmentEvidence: false };
  const root = parsed as Record<string, unknown>;
  if (root.rptCode !== 200 || !root.data || typeof root.data !== "object" || Array.isArray(root.data)) return { selected: null, identityValid: false, docId: null, publishDate: null, hasAttachmentEvidence: false };
  const data = root.data as Record<string, unknown>;
  const docId = data.docId;
  const title = collapseWhitespace(typeof data.docSubtitle === "string" && data.docSubtitle.trim() ? data.docSubtitle : typeof data.docTitle === "string" ? data.docTitle : "");
  const publishDate = typeof data.publishDate === "string" ? parseLooseDate(data.publishDate, config.publishedAtUtcOffset ?? "+08:00") : null;
  const expectedTitle = collapseWhitespace(expected.title);
  const expectedDay = expected.publishedAt ? localDateKey(expected.publishedAt, config.publishedAtUtcOffset ?? "+08:00") : null;
  const actualDay = publishDate ? localDateKey(publishDate, config.publishedAtUtcOffset ?? "+08:00") : null;
  const identityValid = Number.isSafeInteger(docId) && docId === expected.docId && !!title && title === expectedTitle && !!publishDate && !!expectedDay && actualDay === expectedDay;
  if (!identityValid || typeof data.docClob !== "string" || !data.docClob.trim()) {
    return { selected: null, identityValid, docId: Number.isSafeInteger(docId) ? Number(docId) : null, publishDate, hasAttachmentEvidence: false };
  }
  const attachmentInfo = data.attachmentInfoVOList;
  const imageInfo = data.docImageInfoVOList;
  const hasAttachmentEvidence = data.docFileUrl != null && data.docFileUrl !== "" || data.pdfFileUrl != null && data.pdfFileUrl !== "" ||
    (Array.isArray(attachmentInfo) && attachmentInfo.length > 0) || (Array.isArray(imageInfo) && imageInfo.length > 0);
  // Run the shared sanitizer/selector checks using the JSON-verified identity, but callers must
  // still keep the body unready while attachment semantics are unknown.
  const selected = extractSelectedBodyCore(data.docClob, canonicalUrl, config, expected, {}, { title, publishedAt: publishDate! });
  return { selected, identityValid: true, docId: Number(docId), publishDate, hasAttachmentEvidence };
}

/**
 * Select a single article envelope, its clean-body child and (optionally) its download region.
 * Only anchors inside the configured region count; unrelated page links are never scanned.
 */
export function extractSelectedArticleEnvelope(
  html: string,
  url: string,
  config: SelectedArticleEnvelopeConfig,
  expected: BodyIdentity,
): SelectedArticleEnvelopeResult {
  if (config.attachmentScopeSelector !== undefined) return { body: null, attachment: null, reason: "attachment_scope_invalid" };
  if (config.bodyPolicies !== undefined && (config.bodySelector !== undefined || config.allowShortBody !== undefined || validateBodyPolicies(config.bodyPolicies).length > 0)) return { body: null, attachment: null, reason: "body_policy_invalid" };
  const $ = cheerio.load(html, null, false);
  let articles: cheerio.Cheerio<any>;
  try { articles = $(config.articleSelector); } catch { return { body: null, attachment: null, reason: "article_missing" }; }
  if (!articles.length) return { body: null, attachment: null, reason: "article_missing" };
  if (articles.length !== 1) return { body: null, attachment: null, reason: "article_not_unique" };
  const article = articles.first();
  let bodies: cheerio.Cheerio<any>;
  let regions: cheerio.Cheerio<any>;
  try {
    if (config.bodyPolicies) {
      const matches: Array<{ invalid: boolean; node?: cheerio.Cheerio<any> }> = [];
      for (const policy of config.bodyPolicies) {
        const selected = $(policy.selector);
        if (selected.length > 1 || (selected.length === 1 && !article.find(policy.selector).length)) matches.push({ invalid: true });
        else if (selected.length === 1) matches.push({ invalid: false, node: selected.first() });
      }
      if (matches.some((match) => match.invalid)) return { body: null, attachment: null, reason: "body_not_unique" };
      const chosen = matches.filter((match) => !match.invalid && match.node);
      if (chosen.length !== 1) return { body: null, attachment: null, reason: chosen.length ? "body_not_unique" : "body_missing" };
      bodies = chosen[0]!.node!;
    } else bodies = article.find(config.bodySelector ?? "");
    regions = article.find(config.attachmentSelector);
  } catch { return { body: null, attachment: null, reason: "body_missing" }; }
  if (!bodies.length) return { body: null, attachment: null, reason: "body_missing" };
  if (bodies.length !== 1) return { body: null, attachment: null, reason: "body_not_unique" };
  const detectedFiles = fileReferences($, article, url);
  if (regions.length > 1) return { body: null, attachment: null, attachments: detectedFiles, reason: "attachment_region_not_unique" };

  let attachment: { url: string; title: string } | null = null;
  const selectedAnchors = new Set<object>();
  if (regions.length === 1) {
    const anchors = regions.first().find("a[href]").toArray();
    if (anchors.length > 1) return { body: null, attachment: null, reason: "attachment_ambiguous" };
    if (anchors.length === 1) {
      selectedAnchors.add(anchors[0]!);
      const anchor = $(anchors[0]!);
      const href = anchor.attr("href")?.trim();
      const type = (anchor.attr("type") ?? "").toLowerCase();
      try {
        if (!href) return { body: null, attachment: null, attachments: detectedFiles, reason: "attachment_url_invalid" };
        const candidate = new URL(href, url);
        if (candidate.protocol !== "https:" || candidate.username || candidate.password) return { body: null, attachment: null, attachments: detectedFiles, reason: "attachment_url_invalid" };
        if (!/\.pdf$/i.test(candidate.pathname) && type !== "application/pdf") return { body: null, attachment: null, attachments: detectedFiles, reason: "attachment_unsupported" };
        attachment = { url: candidate.toString(), title: collapseWhitespace(anchor.text() || anchor.attr("title") || "") };
      } catch { return { body: null, attachment: null, attachments: detectedFiles, reason: "attachment_url_invalid" }; }
    }
  }
  for (const node of article.find("a[href]").toArray()) {
    const anchor = $(node);
    const href = anchor.attr("href") ?? "";
    const type = (anchor.attr("type") ?? "").toLowerCase();
    let isFile = type === "application/pdf";
    try { isFile ||= FILE_LINK.test(new URL(href, url).pathname); } catch { /* invalid href is not a trusted download */ }
    if (isFile && !selectedAnchors.has(node)) return { body: null, attachment: null, attachments: detectedFiles, reason: "attachment_unclassified" };
  }
  if (!attachment && (config.attachmentMode ?? "required") === "required") return { body: null, attachment: null, attachments: detectedFiles, reason: "attachment_required" };

  // A short notice is only provisional when a PDF is present. It can reach storage only after the
  // companion PDF has passed the complete bounded parser; the zero-attachment branch uses 200 chars.
  const bodyConfig: SelectedBodyConfig = config.bodyPolicies ? {
    bodyPolicies: config.bodyPolicies,
    publishedAtUtcOffset: config.publishedAtUtcOffset,
    ...(Object.hasOwn(config, "titleSelector") ? { titleSelector: config.titleSelector } : {}),
    ...(Object.hasOwn(config, "titleRegex") ? { titleRegex: config.titleRegex } : {}),
    ...(Object.hasOwn(config, "publishedAtRegex") ? { publishedAtRegex: config.publishedAtRegex } : {}),
  } : {
    bodySelector: config.bodySelector,
    allowShortBody: attachment ? true : false,
    publishedAtUtcOffset: config.publishedAtUtcOffset,
    ...(Object.hasOwn(config, "titleSelector") ? { titleSelector: config.titleSelector } : {}),
    ...(Object.hasOwn(config, "titleRegex") ? { titleRegex: config.titleRegex } : {}),
    ...(Object.hasOwn(config, "publishedAtRegex") ? { publishedAtRegex: config.publishedAtRegex } : {}),
  };
  const bodyResult = extractSelectedBody(html, url, bodyConfig, expected, { pdfAttachmentsPrevalidated: true });
  if (!bodyResult.body) return { body: null, attachment, ...(attachment ? { attachments: [attachment] } : {}), reason: bodyResult.reason ?? "empty_body" };
  if (!attachment && bodyResult.body.text.length < 200) return { body: null, attachment: null, reason: "short_body_not_allowed" };
  return { body: bodyResult.body, attachment, reason: null };
}
