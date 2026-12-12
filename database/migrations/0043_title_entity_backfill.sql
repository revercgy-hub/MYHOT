-- 采集端已修复（collect.mjs decodeEntities：标题先解实体再入库），
-- 此处回填历史数据：832 篇中有 100 篇标题含 &nbsp;（共 106 处），正文不含。
-- 同时按采集端 normTitle 口径重算 title_norm，保证去重键与标题一致。

WITH fixed AS (
  SELECT
    id,
    btrim(
      regexp_replace(
        regexp_replace(
          regexp_replace(
            regexp_replace(title, '&nbsp;', ' ', 'g'),
            '&amp;', '&', 'g'),
          '\s+', ' ', 'g'),
        ' +([—：，。；、）】])', '\1', 'g')
    ) AS new_title
  FROM fiscal_articles
  WHERE title ~ '&[a-zA-Z#][a-zA-Z0-9]*;'
)
UPDATE fiscal_articles a
SET
  title = f.new_title,
  title_norm = lower(regexp_replace(f.new_title, '[，。！？、：；""''''《》（）()\[\]【】\s\-—_·.,!?:;"''/]', '', 'g'))
FROM fixed f
WHERE a.id = f.id;
