#!/usr/bin/env node
/**
 * Recover body text for announcements whose article body is just a title plus an attachment.
 *
 * The extractor keeps only visible text, so an "相关附件：foo.pdf" line loses the href. This pass
 * re-fetches the original page, finds the attachment link, downloads the PDF and appends whatever
 * text layer it has. Scanned PDFs without a text layer stay as they are.
 *
 * Usage: node nas-pdf-attachment-body.mjs [--limit=30] [--dry]
 */
import * as cheerio from "cheerio";
import { sql, closeDb } from "@aihot/backend/db";
import { contentHash } from "@aihot/backend/content/materials";
import { parsePdfText } from "@aihot/backend/content/pdf-text";

const args = process.argv.slice(2);
const limit = Number((args.find((a) => a.startsWith("--limit=")) || "--limit=30").split("=")[1]);
if (!Number.isSafeInteger(limit) || limit < 1 || limit > 500) throw new Error("--limit must be an integer from 1 to 500");
const dry = args.includes("--dry");
const MAX_PDF = 8 * 1024 * 1024;
const MAX_PAGE = 4 * 1024 * 1024;
const PAGE_TIMEOUT_MS = 20000;
const PDF_TIMEOUT_MS = 30000;
const MIN_TEXT = 120;

async function boundedFetch(url, { maxBytes, timeoutMs }) {
  const response = await fetch(url, {
    headers: { "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" },
    signal: AbortSignal.timeout(timeoutMs), redirect: "follow",
  });
  if (response.status !== 200) {
    await response.body?.cancel();
    return { response, buffer: null };
  }
  const declared = Number(response.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > maxBytes) {
    await response.body?.cancel();
    throw new Error("response_too_large");
  }
  if (!response.body) throw new Error("empty_response_body");
  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel();
        throw new Error("response_too_large");
      }
      chunks.push(Buffer.from(value));
    }
  } finally { reader.releaseLock(); }
  return { response, buffer: Buffer.concat(chunks, size) };
}

const rows = await sql`
  SELECT id, url, title, excerpt, revision, body_text, body_status, content_hash
  FROM articles
  WHERE body_status = 'ok'
    AND length(coalesce(body_text,'')) < 400
    AND coalesce(body_text,'') ~ '附件'
    AND NOT (coalesce(raw, '{}'::jsonb) ? '_wbPdfAttempt')
  ORDER BY discovered_at DESC
  LIMIT ${limit}`;
console.log(JSON.stringify({ targets: rows.length, dry }));

const results = [];
let recovered = 0;
let failed = 0;
for (const r of rows) {
  const note = { id: r.id, revision: r.revision, title: r.title.slice(0, 24) };
  try {
    const { response: page, buffer: pageBytes } = await boundedFetch(r.url, { maxBytes: MAX_PAGE, timeoutMs: PAGE_TIMEOUT_MS });
    if (page.status !== 200) { failed += 1; results.push({ ...note, skip: `page_${page.status}` }); continue; }
    const $ = cheerio.load(pageBytes.toString("utf8"));

    // Prefer PDF anchors; fall back to any anchor whose text mentions 附件 with a document suffix.
    const links = [];
    $("a[href]").each((_, a) => {
      const href = $(a).attr("href") || "";
      const text = ($(a).text() || "").trim();
      if (!/\.pdf($|\?)/i.test(href)) return;
      let abs; try { abs = new URL(href, r.url).href; } catch { return; }
      links.push({ url: abs, text });
    });
    if (!links.length) { results.push({ ...note, skip: "no_pdf_link" }); continue; }

    let appended = 0, tried = 0, committed = false;
    for (const link of links.slice(0, 2)) {
      tried += 1;
      try {
        const { response: res, buffer: buf } = await boundedFetch(link.url, { maxBytes: MAX_PDF, timeoutMs: PDF_TIMEOUT_MS });
        if (res.status !== 200) { note.lastPdfError = `pdf_${res.status}`; continue; }
        if (buf.subarray(0, 5).toString("ascii") !== "%PDF-") continue;
        const parsed = await parsePdfText(buf, MAX_PDF);
        if (!parsed.ok || !parsed.text || parsed.text.trim().length < MIN_TEXT) continue;
        appended += parsed.text.trim().length;
        note.pdfText = (note.pdfText || 0) + parsed.text.trim().length;
        if (dry) break;
        const merged = `${r.body_text.trim()}\n\n【附件正文】${link.text || "附件"}\n${parsed.text.trim()}`;
        const next = contentHash({ title: r.title, bodyText: merged, excerpt: r.excerpt });
        const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
        const html = merged.split(/\n+/).map((p) => `<p>${esc(p)}</p>`).join("\n");
        committed = await sql.begin(async (tx) => {
          const [updated] = await tx`
            UPDATE articles SET body_text = ${merged}, body_html = ${html},
              revision = revision + 1, content_hash = ${next},
              raw = coalesce(raw, '{}'::jsonb) || jsonb_build_object('_wbPdfAttempt', now()),
              processing_state = 'new', updated_at = clock_timestamp()
            WHERE id = ${r.id} AND revision = ${r.revision}
              AND content_hash IS NOT DISTINCT FROM ${r.content_hash}
              AND body_text = ${r.body_text} AND body_status = 'ok'
              AND NOT (coalesce(raw, '{}'::jsonb) ? '_wbPdfAttempt')
            RETURNING revision`;
          if (!updated) return false;
          await tx`INSERT INTO article_revisions (article_id, revision, content_hash, title, body_text)
            VALUES (${r.id}, ${updated.revision}, ${next}, ${r.title}, ${merged})`;
          return true;
        });
        note.written = committed;
        if (!committed) note.skip = "revision_conflict";
      } catch (e) {
        if (appended) throw e;
        note.lastPdfError = String(e?.message ?? e).slice(0, 100);
      }
      if (appended) break;
    }
    note.triedPdfs = tried;
    note.appended = appended;
    if (!appended) note.skip = note.skip || "pdf_no_text_layer";
    if (note.appended && !dry && !committed) note.skip = note.skip || "write_not_committed";
    if (committed) recovered += 1;
    if (!appended && note.lastPdfError) failed += 1;
    results.push(note);
  } catch (e) { failed += 1; results.push({ ...note, skip: `err_${String(e.message || "unknown").slice(0, 80)}` }); }
}

// Only mark a conclusive miss on the exact revision examined. Transient failures stay retryable.
for (const item of results) {
  if (dry || item.lastPdfError || !["no_pdf_link", "pdf_no_text_layer"].includes(item.skip)) continue;
  try {
    await sql`UPDATE articles SET raw = coalesce(raw, '{}'::jsonb) || ${sql.json({ _wbPdfAttempt: new Date().toISOString() })}
      WHERE id = ${item.id} AND revision = ${item.revision}
        AND NOT (coalesce(raw, '{}'::jsonb) ? '_wbPdfAttempt')`;
  } catch (e) { failed += 1; item.attemptStampError = String(e?.message ?? e).slice(0, 100); }
}
console.log(JSON.stringify({ finished: true, total: results.length, recovered, failed, detail: results }, null, 1));
await closeDb().catch(() => {});
if (failed) process.exitCode = 1;
