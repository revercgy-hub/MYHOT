import assert from "node:assert/strict";
import { test } from "node:test";
import { runBoundedProcess } from "@aihot/backend/content/bounded-process";
import { parsePdfText } from "@aihot/backend/content/pdf-text";

import { pdfFixture } from "./pdf-fixture.ts";

test("offline PDF text parser extracts all page text and exposes page count", async () => {
  const got = await parsePdfText(pdfFixture(["REGION | TIER | VALUE", "EAST | T3 | FUJIAN", "CITY | T2 | XIAMEN"]));
  assert.equal(got.ok, true);
  if (!got.ok) return;
  assert.equal(got.pageCount, 1);
  assert.match(got.text, /REGION \| TIER \| VALUE/);
  assert.match(got.text, /EAST \| T3 \| FUJIAN/);
  assert.match(got.text, /CITY \| T2 \| XIAMEN/);
});

test("offline PDF parser fails closed on empty, malformed and oversized inputs", async () => {
  assert.deepEqual(await parsePdfText(Buffer.from("not a pdf")), { ok: false, reason: "invalid_pdf" });
  assert.deepEqual(await parsePdfText(Buffer.from("%PDF-1.7\nnot a valid document")), { ok: false, reason: "pdf_parse_failed" });
  const empty = await parsePdfText(pdfFixture([]));
  assert.deepEqual(empty, { ok: false, reason: "pdf_page_no_text" });
  assert.deepEqual(await parsePdfText(Buffer.concat([Buffer.from("%PDF-"), Buffer.alloc(6 * 1024 * 1024)])), { ok: false, reason: "pdf_too_large" });
});

test("a footer page number alone is not meaningful page text, while numeric table rows are", async () => {
  assert.deepEqual(await parsePdfText(pdfFixture(["9"])), { ok: false, reason: "pdf_page_no_text" });
  const table = await parsePdfText(pdfFixture(["2025 | 123.45 | 67.89", "2026 | 234.56 | 78.90"]));
  assert.equal(table.ok, true);
  if (!table.ok) return;
  assert.match(table.text, /2025 \| 123\.45 \| 67\.89/);
  assert.match(table.text, /2026 \| 234\.56 \| 78\.90/);
});

test("offline PDF parser refuses encrypted documents", async () => {
  const encryptedFixture = Buffer.from("JVBERi0xLjMKJeLjz9MKMSAwIG9iago8PAovUHJvZHVjZXIgPDc0ZjNkMmM4YjQ+Cj4+CmVuZG9iagoyIDAgb2JqCjw8Ci9UeXBlIC9QYWdlcwovQ291bnQgMQovS2lkcyBbIDQgMCBSIF0KPj4KZW5kb2JqCjMgMCBvYmoKPDwKL1R5cGUgL0NhdGFsb2cKL1BhZ2VzIDIgMCBSCj4+CmVuZG9iago0IDAgb2JqCjw8Ci9UeXBlIC9QYWdlCi9SZXNvdXJjZXMgPDwKPj4KL01lZGlhQm94IFsgMC4wIDAuMCA3MiA3MiBdCi9QYXJlbnQgMiAwIFIKPj4KZW5kb2JqCjUgMCBvYmoKPDwKL1YgMgovUiAzCi9MZW5ndGggMTI4Ci9QIDQyOTQ5NjcyOTIKL0ZpbHRlciAvU3RhbmRhcmQKL08gPDBiYTM4MzVmODhmOTAzODhlNzRlNTQ1ODQxMjVjZTE0MmJlMGRlMjRjNmIwZDM3NzQ2ZTA3NWI4OTE3NTY2NzE+Ci9VIDxmMzU2YzUzZTkwOGVjN2JkN2Q2NGE2MTNkM2U4OTM5NTI4YmY0ZTVlNGU3NThhNDE2NDAwNGU1NmZmZmEwMTA4Pgo+PgplbmRvYmoKeHJlZgowIDYKMDAwMDAwMDAwMCA2NTUzNSBmIAowMDAwMDAwMDE1IDAwMDAwIG4gCjAwMDAwMDAwNTkgMDAwMDAgbiAKMDAwMDAwMDExOCAwMDAwMCBuIAowMDAwMDAwMTY3IDAwMDAwIG4gCjAwMDAwMDAyNTkgMDAwMDAgbiAKdHJhaWxlcgo8PAovU2l6ZSA2Ci9Sb290IDMgMCBSCi9JbmZvIDEgMCBSCi9JRCBbIDw2NDY2NjM2MTY2MzUzNDMyMzczOTMwMzMzMjMwMzY2NDY0MzEzMTM0MzQzMTY0MzA2MjM1NjI2MTM5MzYzMTYyPiA8NjQ2NjYzNjE2NjM1MzQzMjM3MzkzMDMzMzIzMDM2NjQ2NDMxMzEzNDM0MzE2NDMwNjIzNTYyNjEzOTM2MzE2Mj4gXQovRW5jcnlwdCA1IDAgUgo+PgpzdGFydHhyZWYKNDc0CiUlRU9GCg==", "base64");
  assert.deepEqual(await parsePdfText(encryptedFixture), { ok: false, reason: "pdf_encrypted" });
});

test("offline PDF parser enforces the page cap and serializes independent processes", async () => {
  const tooManyPages = await parsePdfText(pdfFixture(["PAGE"], 41));
  assert.deepEqual(tooManyPages, { ok: false, reason: "pdf_page_limit" });
  const results = await Promise.all(["A", "B", "C"].map((row) => parsePdfText(pdfFixture([row]))));
  assert.deepEqual(results.map((item) => item.ok), [true, true, true]);
});

test("a textless page prevents a mixed scanned/text PDF from being accepted", async () => {
  assert.deepEqual(await parsePdfText(pdfFixture([["text page"], []], 2)), { ok: false, reason: "pdf_page_no_text" });
});

test("offline PDF parser rejects output beyond the text ceiling", async () => {
  assert.deepEqual(await parsePdfText(pdfFixture(Array.from({ length: 1300 }, () => "x".repeat(100)), 32)), { ok: false, reason: "pdf_text_limit" });
});

test("bounded child timeout waits for termination and output overflow kills the child", async () => {
  const hung = await runBoundedProcess(process.execPath, ["-e", "setInterval(() => {}, 1000)"], { input: Buffer.alloc(0), timeoutMs: 50, maxOutputBytes: 64 });
  assert.equal(hung.timedOut, true);
  assert.equal(hung.spawnFailed, false);
  const overflow = await runBoundedProcess(process.execPath, ["-e", "process.stdout.write('x'.repeat(4096))"], { input: Buffer.alloc(0), timeoutMs: 2000, maxOutputBytes: 64 });
  assert.equal(overflow.outputExceeded, true);
  const subsequent = await parsePdfText(pdfFixture(["AFTER TERMINATION"]));
  assert.equal(subsequent.ok, true, "a killed child releases its slot after close and a new parser process succeeds");
});
