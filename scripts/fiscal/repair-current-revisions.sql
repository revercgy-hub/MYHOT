-- Run with psql -X; default is a dry run. Use the same reviewed digest on
-- the restored copy and Staging. Never infer revisions no longer in articles.
\set ON_ERROR_STOP on
\if :{?apply_digest}
\else
  \set apply_digest ''
\endif
BEGIN ISOLATION LEVEL REPEATABLE READ;
SET LOCAL lock_timeout = '3s';
SET LOCAL statement_timeout = '60s';
DO $$
BEGIN
  IF current_database() NOT IN ('fiscalhot_repair_test', 'fiscalhot_staging') THEN
    RAISE EXCEPTION 'unexpected database';
  END IF;
END $$;

-- Use the ECMAScript whitespace set from collapseWhitespace, independent of locale.
CREATE FUNCTION pg_temp.clean(t text) RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT btrim(regexp_replace(coalesce(t,''), U&'[\0009-\000D\0020\00A0\1680\2000-\200A\2028\2029\202F\205F\3000\FEFF]+', ' ', 'g'))
$$;
CREATE FUNCTION pg_temp.fingerprint(t text, b text, e text) RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT encode(sha256(convert_to(pg_temp.clean(t) || chr(1) || pg_temp.clean(b) || chr(1) || pg_temp.clean(e), 'UTF8')), 'hex')
$$;

CREATE TEMP TABLE missing_revisions ON COMMIT DROP AS
SELECT a.id, a.revision, a.content_hash AS old_hash,
       pg_temp.fingerprint(a.title, a.body_text, a.excerpt) AS new_hash,
       a.body_status = 'ok' AND length(btrim(a.body_text)) > 0 AS ready,
       a.revision = 2 AND prev.title = a.title AND prev.body_text IS NULL
         AND prev.content_hash = a.content_hash AS stale_after_refill
FROM articles a
LEFT JOIN article_revisions prev ON prev.article_id = a.id AND prev.revision = a.revision - 1
WHERE NOT EXISTS (
  SELECT 1 FROM article_revisions r WHERE r.article_id = a.id AND r.revision = a.revision
);
SELECT count(*) AS missing, count(*) FILTER (WHERE old_hash <> new_hash) AS stale,
       encode(sha256(convert_to(string_agg(id || ':' || revision || ':' || old_hash || ':' || new_hash,
         chr(10) ORDER BY id COLLATE "C"), 'UTF8')), 'hex') AS digest
FROM missing_revisions;
SELECT count(*) > 0 AND :'apply_digest' <> '' AS applying FROM missing_revisions \gset
\if :applying
  SELECT set_config('repair.approved_digest', :'apply_digest', true);
  DO $$
  DECLARE
    actual text;
    affected integer;
  BEGIN
    SELECT encode(sha256(convert_to(string_agg(id || ':' || revision || ':' || old_hash || ':' || new_hash,
      chr(10) ORDER BY id COLLATE "C"), 'UTF8')), 'hex') INTO actual FROM missing_revisions;
    IF actual IS DISTINCT FROM current_setting('repair.approved_digest')
       OR EXISTS (SELECT FROM missing_revisions WHERE ready IS NOT TRUE OR old_hash IS NULL
                  OR (old_hash <> new_hash AND stale_after_refill IS NOT TRUE))
       OR EXISTS (SELECT FROM gold_review_cases g JOIN missing_revisions m ON g.source_article_id = m.id)
    THEN RAISE EXCEPTION 'unapproved or unsafe revision repair'; END IF;

    PERFORM a.id FROM articles a JOIN missing_revisions m ON a.id = m.id ORDER BY a.id FOR UPDATE OF a;
    UPDATE articles a SET content_hash = m.new_hash
    FROM missing_revisions m
    WHERE a.id = m.id AND a.revision = m.revision AND a.content_hash = m.old_hash AND m.old_hash <> m.new_hash;

    INSERT INTO article_revisions (article_id, revision, content_hash, title, body_text)
    SELECT a.id, a.revision, a.content_hash, a.title, a.body_text
    FROM articles a JOIN missing_revisions m ON a.id = m.id
    WHERE a.revision = m.revision AND a.content_hash = m.new_hash;
    GET DIAGNOSTICS affected = ROW_COUNT;
    IF affected <> (SELECT count(*) FROM missing_revisions)
       OR EXISTS (SELECT FROM missing_revisions m JOIN articles a ON a.id = m.id
           LEFT JOIN article_revisions r ON r.article_id = m.id AND r.revision = m.revision
           WHERE r.content_hash IS DISTINCT FROM m.new_hash OR r.title IS DISTINCT FROM a.title
             OR r.body_text IS DISTINCT FROM a.body_text)
    THEN RAISE EXCEPTION 'revision readback mismatch'; END IF;
    RAISE NOTICE 'restored % current revisions', affected;
  END $$;
  COMMIT;
\else
  ROLLBACK;
\endif
