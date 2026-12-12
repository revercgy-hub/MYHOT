import assert from "node:assert/strict";
import { writeFile, rm } from "node:fs/promises";
import { pdfFixture } from "./pdf-fixture.ts";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";
import test from "node:test";
import postgres from "postgres";

const databaseUrl = process.env.FISCAL_REVISION_WRITERS_TEST_DATABASE_URL;
const expectedDatabase = "fiscal_revision_writers_test";
const loopback = new Set(["127.0.0.1", "localhost", "::1", "[::1]"]);
const sourceId = "mof-test-bureau-supervision-dynamics";
const fiscalIds = ["revision_mirror_good", "revision_mirror_fail", "revision_pdf_body", "revision_pdf_fail"];
const mirrorUrls = ["https://example.invalid/revision-mirror-good", "https://example.invalid/revision-mirror-fail"];
const pdfUrl = "https://example.invalid/revision-pdf-page";
const pdfFailUrl = "https://example.invalid/revision-pdf-fail-page";
const pdfLink = "https://example.invalid/revision-pdf-attachment.pdf";

function parseFinished(stdout) {
  const marker = stdout.lastIndexOf('"finished"');
  assert.notEqual(marker, -1, `child script did not print a finished summary:\n${stdout}`);
  const start = stdout.lastIndexOf("{", marker);
  let depth = 0;
  let quoted = false;
  let escaped = false;
  for (let i = start; i < stdout.length; i += 1) {
    const ch = stdout[i];
    if (quoted) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') quoted = false;
      continue;
    }
    if (ch === '"') quoted = true;
    else if (ch === "{") depth += 1;
    else if (ch === "}" && --depth === 0) return JSON.parse(stdout.slice(start, i + 1));
  }
  assert.fail(`child script printed an incomplete JSON summary:\n${stdout}`);
}

function runNode(args, env, { expectCode = 0 } = {}) {
  const result = spawnSync(process.execPath, args, { cwd: fileURLToPath(new URL("..", import.meta.url)), env,
    encoding: "utf8", timeout: 120_000, windowsHide: true });
  assert.ifError(result.error);
  assert.equal(result.status, expectCode, `child process failed:\n${result.stdout}\n${result.stderr}`);
  return result.stdout;
}

test("fiscal mirror and PDF body writers commit, roll back and rerun on isolated loopback PostgreSQL", async (t) => {
  if (!databaseUrl) return t.skip("requires FISCAL_REVISION_WRITERS_TEST_DATABASE_URL on isolated loopback PostgreSQL");
  const parsed = new URL(databaseUrl);
  assert.equal(decodeURIComponent(parsed.pathname.slice(1)), expectedDatabase, "only the dedicated disposable test DB is allowed");
  assert.match(expectedDatabase, /_(?:test|ci)$/u);
  assert.ok(loopback.has(parsed.hostname), "test DB must use loopback");
  assert.equal(parsed.port, "55452", "test DB must use its dedicated PostgreSQL port");

  const sql = postgres(databaseUrl, { max: 2, idle_timeout: 5, onnotice: () => {} });
  const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`.replace(/[^a-z0-9_]/giu, "");
  const suffixIds = fiscalIds.map((id) => `${id}_${suffix}`);
  const fixtureBytes = pdfFixture(Array.from({ length: 8 }, (_, i) => `Fiscal attachment line ${i} with supporting text`));
  const preload = path.join(os.tmpdir(), `fiscal-revision-fetch-${suffix}.mjs`);
  const prelude = `const bytes = Buffer.from("${fixtureBytes.toString("base64")}", "base64");
const pageUrls = new Set(${JSON.stringify([pdfUrl, pdfFailUrl])});
const pdfUrl = ${JSON.stringify(pdfLink)};
const page = Buffer.from('<html><body><a href="' + pdfUrl + '">预算附件.pdf</a></body></html>');
globalThis.fetch = async (input) => {
  const url = String(input);
  if (pageUrls.has(url)) return new Response(page, { status: 200, headers: { "content-type": "text/html", "content-length": String(page.length) } });
  if (url === pdfUrl) return new Response(bytes, { status: 200, headers: { "content-type": "application/pdf", "content-length": String(bytes.length) } });
  throw new Error("unexpected network URL: " + url);
};
`;
  await writeFile(preload, prelude, "utf8");

  try {
    const identity = await sql`SELECT current_database() AS database, inet_server_addr()::text AS address,
      inet_server_port() AS port`;
    assert.equal(identity[0].database, expectedDatabase);
    assert.ok(loopback.has(String(identity[0].address).replace(/\/\d+$/u, "")));
    assert.equal(Number(identity[0].port), 55452);

    await sql`INSERT INTO sources (id, name, kind, config, tier, participation_mode, site_fulltext)
      VALUES (${sourceId}, 'Revision writer fixture source', 'web_list', '{}', 'T1', 'editorial', false)`;
    await sql`INSERT INTO fiscal_sources (bureau_code, bureau_name, region_group, base_url, status)
      VALUES ('test-bureau', 'Revision writer fixture bureau', 'test', 'https://example.invalid/', 'ok')`;

    const mirrorBodies = [
      "镜像成功正文，用于验证 fiscal-profile 内容写入主站并生成首个修订记录。".repeat(8),
      "用于验证 revision 插入失败时文章、修订和发现记录必须整体回滚的故障样例正文。".repeat(7),
    ];
    await sql`INSERT INTO fiscal_articles (id, canonical_url, bureau_code, title, title_norm, publish_date,
      published_at, column_name, content_text, is_business_valid, ai_summary)
      VALUES (${suffixIds[0]}, ${mirrorUrls[0]}, 'test-bureau', '镜像写入成功样例', '镜像写入成功样例',
        '2026-12-01', '2026-12-01T08:00:00Z', '业务动态', ${mirrorBodies[0]}, true, '隔离测试摘要'),
        (${suffixIds[1]}, ${mirrorUrls[1]}, 'test-bureau', 'FAIL TX 镜像事务回滚样例', 'failtx镜像事务回滚样例',
        '2026-12-02', '2026-12-02T08:00:00Z', '业务动态', ${mirrorBodies[1]}, true, NULL)`;
    await sql`CREATE FUNCTION fiscal_revision_writer_reject_revision() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN IF NEW.title LIKE 'FAIL TX %' THEN RAISE EXCEPTION 'fixture_revision_insert_failure'; END IF; RETURN NEW; END $$`;
    await sql`CREATE TRIGGER fiscal_revision_writer_reject_revision BEFORE INSERT ON article_revisions
      FOR EACH ROW EXECUTE FUNCTION fiscal_revision_writer_reject_revision()`;

    const mirrorArgs = ["scripts/fiscal/nas-fiscal-mirror.mjs", "--push"];
    let summary = parseFinished(runNode(mirrorArgs, { ...process.env, DATABASE_URL: databaseUrl }, { expectCode: 1 }));
    assert.deepEqual({ inserted: summary.inserted, revisions: summary.revisions, skipped: summary.skipped, failed: summary.failed },
      { inserted: 1, revisions: 1, skipped: 0, failed: 1 });
    const good = await sql`SELECT a.id, a.revision::int AS revision, a.body_status,
      (SELECT count(*)::int FROM article_revisions r WHERE r.article_id = a.id) AS revisions,
      (SELECT count(*)::int FROM article_discoveries d WHERE d.article_id = a.id) AS discoveries
      FROM articles a WHERE a.identity_key = ${`url:${mirrorUrls[0]}`}`;
    assert.equal(good.length, 1);
    assert.deepEqual({ revision: good[0].revision, bodyStatus: good[0].body_status,
      revisions: good[0].revisions, discoveries: good[0].discoveries },
    { revision: 1, bodyStatus: "ok", revisions: 1, discoveries: 1 });
    const failedMirror = await sql`SELECT id FROM articles WHERE identity_key = ${`url:${mirrorUrls[1]}`}`;
    assert.equal(failedMirror.length, 0, "failed article revision insert must roll the article insert back");
    const retry = parseFinished(runNode(mirrorArgs, { ...process.env, DATABASE_URL: databaseUrl }, { expectCode: 1 }));
    assert.deepEqual({ inserted: retry.inserted, revisions: retry.revisions, skipped: retry.skipped, failed: retry.failed },
      { inserted: 0, revisions: 0, skipped: 0, failed: 1 }, "rerun must not duplicate the successful identity or its revision");
    assert.equal((await sql`SELECT count(*)::int AS count FROM articles WHERE identity_key = ${`url:${mirrorUrls[0]}`}`)[0].count, 1);

    await sql`DROP TRIGGER fiscal_revision_writer_reject_revision ON article_revisions`;
    await sql`DROP FUNCTION fiscal_revision_writer_reject_revision()`;
    await sql`INSERT INTO articles (id, source_id, identity_key, url, title, discovered_at, timeline_at,
      revision, content_hash, excerpt, body_text, body_status, raw)
      VALUES (${suffixIds[2]}, ${sourceId}, ${`url:${pdfUrl}`}, ${pdfUrl}, 'PDF 附件正文恢复样例', now(), now(), 1,
        'seed-hash', '隔离 PDF 测试', '公告正文只有附件提示：相关附件见预算附件。', 'ok', '{}'::jsonb)`;
    await sql`INSERT INTO article_revisions (article_id, revision, content_hash, title, body_text)
      VALUES (${suffixIds[2]}, 1, 'seed-hash', 'PDF 附件正文恢复样例', '公告正文只有附件提示：相关附件见预算附件。')`;

    const pdfArgs = ["--import", pathToFileURL(preload).href, "scripts/fiscal/nas-pdf-attachment-body.mjs", "--limit=10"];
    const pdfOutput = runNode(pdfArgs, { ...process.env, DATABASE_URL: databaseUrl });
    const pdfSummary = parseFinished(pdfOutput);
    assert.equal(pdfSummary.recovered, 1, pdfOutput);
    assert.equal(pdfSummary.failed, 0, pdfOutput);
    const recovered = await sql`SELECT a.revision::int AS revision, a.body_text, a.body_html, a.raw,
      (SELECT count(*)::int FROM article_revisions r WHERE r.article_id = a.id) AS revisions
      FROM articles a WHERE a.id = ${suffixIds[2]}`;
    assert.equal(recovered.length, 1);
    assert.equal(recovered[0].revision, 2);
    assert.equal(recovered[0].revisions, 2);
    assert.match(recovered[0].body_text, /【附件正文】/u);
    assert.match(recovered[0].body_html, /<p>/u);
    assert.ok(recovered[0].raw?._wbPdfAttempt, "completed PDF CAS must persist its attempt stamp");
    assert.equal((await sql`SELECT id FROM articles WHERE raw ? '_wbPdfAttempt' AND id = ${suffixIds[2]}`).length, 1);
    const rerun = runNode(pdfArgs, { ...process.env, DATABASE_URL: databaseUrl });
    assert.equal(parseFinished(rerun).total, 0, "attempt-stamped article must leave the next selection window");

    await sql`INSERT INTO articles (id, source_id, identity_key, url, title, discovered_at, timeline_at,
      revision, content_hash, excerpt, body_text, body_status, raw)
      VALUES (${suffixIds[3]}, ${sourceId}, ${`url:${pdfFailUrl}`}, ${pdfFailUrl}, 'PDF CAS stamp rollback sample', now(), now(), 1,
        'seed-hash-fail', '隔离 PDF CAS 失败测试', '公告正文只有附件提示：相关附件见预算附件。', 'ok', '{}'::jsonb)`;
    await sql`INSERT INTO article_revisions (article_id, revision, content_hash, title, body_text)
      VALUES (${suffixIds[3]}, 1, 'seed-hash-fail', 'PDF CAS stamp rollback sample', '公告正文只有附件提示：相关附件见预算附件。')`;
    await sql`CREATE FUNCTION fiscal_revision_writer_reject_pdf_revision() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN IF NEW.revision = 2 AND EXISTS (SELECT 1 FROM articles WHERE id = NEW.article_id
        AND url = 'https://example.invalid/revision-pdf-fail-page')
        THEN RAISE EXCEPTION 'fixture_pdf_revision_insert_failure'; END IF; RETURN NEW; END $$`;
    await sql`CREATE TRIGGER fiscal_revision_writer_reject_pdf_revision BEFORE INSERT ON article_revisions
      FOR EACH ROW EXECUTE FUNCTION fiscal_revision_writer_reject_pdf_revision()`;
    const failedPdfOutput = runNode(pdfArgs, { ...process.env, DATABASE_URL: databaseUrl }, { expectCode: 1 });
    const failedPdfSummary = parseFinished(failedPdfOutput);
    assert.equal(failedPdfSummary.recovered, 0, failedPdfOutput);
    assert.equal(failedPdfSummary.failed, 1, failedPdfOutput);
    const rolledBackPdf = await sql`SELECT a.revision::int AS revision, a.body_text, a.body_html, a.raw,
      (SELECT count(*)::int FROM article_revisions r WHERE r.article_id = a.id) AS revisions
      FROM articles a WHERE a.id = ${suffixIds[3]}`;
    assert.equal(rolledBackPdf[0].revision, 1, "failed PDF revision write must roll back the body CAS");
    assert.equal(rolledBackPdf[0].revisions, 1);
    assert.equal(rolledBackPdf[0].body_html, null);
    assert.equal(rolledBackPdf[0].raw?._wbPdfAttempt, undefined, "failed PDF CAS must not leave an attempt stamp");
    await sql`DROP TRIGGER fiscal_revision_writer_reject_pdf_revision ON article_revisions`;
    await sql`DROP FUNCTION fiscal_revision_writer_reject_pdf_revision()`;
  } finally {
    await sql`DROP TRIGGER IF EXISTS fiscal_revision_writer_reject_revision ON article_revisions`.catch(() => {});
    await sql`DROP FUNCTION IF EXISTS fiscal_revision_writer_reject_revision()`.catch(() => {});
    await sql`DROP TRIGGER IF EXISTS fiscal_revision_writer_reject_pdf_revision ON article_revisions`.catch(() => {});
    await sql`DROP FUNCTION IF EXISTS fiscal_revision_writer_reject_pdf_revision()`.catch(() => {});
    await sql`DELETE FROM fiscal_articles WHERE id = ANY(${sql.array(suffixIds, 1009)})`.catch(() => {});
    await sql`DELETE FROM articles WHERE id = ANY(${sql.array([suffixIds[2], suffixIds[3]], 25)})
      OR identity_key = ANY(${sql.array(mirrorUrls.map((url) => `url:${url}`), 25)})`.catch(() => {});
    await sql`DELETE FROM fiscal_sources WHERE bureau_code = 'test-bureau'`.catch(() => {});
    await sql`DELETE FROM sources WHERE id = ${sourceId}`.catch(() => {});
    await sql.end();
    await rm(preload, { force: true });
  }
});
