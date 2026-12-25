#!/usr/bin/env bash
# Retail only. Run after fetching the exact release with bash -s -- --apply.
(
set -Eeuo pipefail
trap 'rc=$?; printf "Обновление остановлено на строке %d (код %d).\\n" "$LINENO" "$rc" >&2; exit "$rc"' ERR
umask 077
cd /opt/ijoy
mode=${1:---preview}
case "$mode" in --apply|--preview|--rollback) ;; *) echo 'Use --preview, --apply or --rollback'; exit 2 ;; esac
exec 9<.
flock -n 9 || { echo 'Сейчас идёт другое обновление.'; exit 1; }
db() { docker compose --env-file .env.docker exec -T postgres "$@"; }
if [[ "$mode" != --preview ]]; then
  folder=/opt/ijoy/backups/owner-prices
  mkdir -p "$folder"
  backup=$(mktemp "$folder/retail-20261225.dump.XXXXXXXXXX")
  db sh -ec 'exec pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc -t "\"Category\"" -t "\"Product\"" -t "\"ProductVariant\""' < /dev/null > "$backup"
  test -s "$backup"
  db pg_restore -l < "$backup" > /dev/null
  echo "Резервная копия каталога $backup"
fi
db sh -ec 'exec psql -X -v ON_ERROR_STOP=1 -v "mode=$1" -U "$POSTGRES_USER" -d "$POSTGRES_DB"' sh "$mode" <<'RETAIL_SQL'
BEGIN ISOLATION LEVEL SERIALIZABLE;
SET LOCAL lock_timeout='8s'; SET LOCAL statement_timeout='60s';
SET LOCAL ijoy.mode TO :'mode';
LOCK TABLE "Product", "ProductVariant" IN SHARE ROW EXCLUSIVE MODE;
CREATE TEMP TABLE feed (id text PRIMARY KEY, slug text NOT NULL, memory text, color text, region text, before_price integer, after_price integer NOT NULL CHECK (after_price>0), stock boolean NOT NULL) ON COMMIT DROP;
INSERT INTO feed VALUES
  ('cmvqu3u2d00002kmxncvixom1', 'apple-watch-series-12', '42 мм', 'Light Gold', 'Sand Sport Band S/M', 35700, 36700, true),
  ('cmtip59lo00bu0umoiohwmqkz', 'macbook-air-15-m5', '16GB / 512GB SSD', 'Sky Blue', NULL, 125900, 126000, true),
  ('cmt8opkkd005z0up99a5p2yzf', 'iphone-17-pro', '256GB', 'Deep Blue', 'SIM+eSIM', 106400, 107200, true),
  ('cmt8opkkd00640up93e2bd8gl', 'iphone-17-pro', '512GB', 'Deep Blue', 'eSIM', 120000, 120700, true),
  ('cmt8opkkd00650up9iwfrww39', 'iphone-17-pro', '512GB', 'Deep Blue', 'SIM+eSIM', 142700, 143000, true),
  ('cmt8opkku006n0up9eidxbjrr', 'iphone-17-pro-max', '512GB', 'Deep Blue', 'eSIM', 122700, 123100, true),
  ('cmt8opkku006p0up9ordfxx57', 'iphone-17-pro-max', '512GB', 'Cosmic Orange', 'eSIM', 118200, 118000, true),
  ('23299f60-7f5b-45f5-bf2f-0a0df54404ce', 'iphone-18-pro-max', '256GB', 'Burgundy', 'SIM+eSIM', 134200, 141200, true);
CREATE TEMP TABLE plan ON COMMIT DROP AS
SELECT f.*, v.price AS actual, v.id AS actual_id, v."inStock" AS available,
 CASE WHEN current_setting('ijoy.mode')='--rollback' THEN f.after_price ELSE f.before_price END AS expected,
 CASE WHEN current_setting('ijoy.mode')='--rollback' THEN f.before_price ELSE f.after_price END AS target
FROM feed f JOIN "Product" p ON p.slug=f.slug AND p.status='PUBLISHED'
JOIN "ProductVariant" v ON v."productId"=p.id AND v.memory IS NOT DISTINCT FROM f.memory AND v.color IS NOT DISTINCT FROM f.color AND v.region IS NOT DISTINCT FROM f.region
-- macbookNeoGrid coalesces duplicate Citrus templates. Only the displayed ID is eligible. A priced or differently stocked alias still aborts.
AND (f.id <> 'cmt8opkw500d60up9co2y6ctu' OR v.id=f.id OR v.price IS NOT NULL OR v."inStock" IS DISTINCT FROM f.stock);
DO $check$
DECLARE mode text := current_setting('ijoy.mode'); affected integer;
BEGIN
  IF mode NOT IN ('--preview','--apply','--rollback') OR (SELECT count(*) FROM feed)<>8 OR
    (SELECT count(*) FROM plan)<>8 OR (SELECT count(DISTINCT id) FROM plan)<>8 OR
    EXISTS (SELECT 1 FROM plan WHERE actual_id<>id OR stock IS DISTINCT FROM available) THEN
    RAISE EXCEPTION 'Каталог или наличие изменились. Повторите сверку.';
  END IF;
  IF NOT EXISTS (SELECT FROM plan WHERE actual IS DISTINCT FROM target) THEN RAISE NOTICE 'Повторный запуск. Изменений нет.'; RETURN; END IF;
  IF EXISTS (SELECT FROM plan WHERE actual IS DISTINCT FROM expected) THEN RAISE EXCEPTION 'Старые цены изменились. Операция отменена.'; END IF;
  IF mode='--preview' THEN RAISE NOTICE 'Проверено 8. Изменений 8. Без записи.'; RETURN; END IF;
  UPDATE "ProductVariant" v SET price=p.target,"updatedAt"=CURRENT_TIMESTAMP FROM plan p WHERE v.id=p.id AND v.price IS NOT DISTINCT FROM p.expected AND p.expected IS DISTINCT FROM p.target;
  GET DIAGNOSTICS affected=ROW_COUNT;
  IF affected<>8 OR (SELECT count(*) FROM plan p JOIN "ProductVariant" v ON v.id=p.id WHERE v.price IS NOT DISTINCT FROM p.target AND v."inStock"=p.stock)<>8 THEN
    RAISE EXCEPTION 'Сверка после обновления не прошла. Транзакция отменена.';
  END IF;
  RAISE NOTICE 'Изменено 8 цен. Наличие сохранено.';
END $check$;
COMMIT;
RETAIL_SQL
echo "IJOY RETAIL DB OK $mode"
) </dev/null
