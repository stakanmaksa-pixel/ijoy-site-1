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
  backup=$(mktemp "$folder/retail-20261224.dump.XXXXXXXXXX")
  db sh -ec 'exec pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc -t "\"Category\"" -t "\"Product\"" -t "\"ProductVariant\""' < /dev/null > "$backup"
  test -s "$backup"
  db pg_restore -l < "$backup" > /dev/null
  echo "Резервная копия каталога $backup"
fi
db sh -ec 'exec psql -X -v ON_ERROR_STOP=1 -v "mode=$1" -U "$POSTGRES_USER" -d "$POSTGRES_DB"' sh "$mode" <<'RETAIL_SQL'
BEGIN ISOLATION LEVEL SERIALIZABLE;
SET LOCAL lock_timeout='8s';
SET LOCAL statement_timeout='60s';
SET LOCAL ijoy.mode TO :'mode';
LOCK TABLE "Category", "Product", "ProductVariant" IN SHARE ROW EXCLUSIVE MODE;
CREATE TEMP TABLE feed (
  id text PRIMARY KEY, slug text NOT NULL CHECK (slug LIKE 'iphone-%'), memory text NOT NULL,
  color text NOT NULL, region text NOT NULL, before_price integer NOT NULL CHECK (before_price>0),
  after_price integer NOT NULL CHECK (after_price>0), UNIQUE(slug,memory,color,region)
) ON COMMIT DROP;
INSERT INTO feed VALUES
  ('cmt8opkar000t0up9zvwvj8ab', 'iphone-15', '128GB', 'Black', 'SIM+eSIM', 57600, 58300),
  ('cmt8opkar000u0up9cont7rhy', 'iphone-15', '128GB', 'Blue', 'SIM+eSIM', 57200, 58300),
  ('cmt8opkar000v0up9sm55q1zq', 'iphone-15', '256GB', 'Black', 'SIM+eSIM', 65800, 66800),
  ('cmt8opkdt001c0up9kze4deo6', 'iphone-16e', '128GB', 'Black', 'eSIM', 47700, 49800),
  ('cmt8opkeh001q0up9riv5hrsl', 'iphone-16', '128GB', 'Black', 'SIM+eSIM', 65700, 66100),
  ('cmt8opkeh001w0up9pkjt13of', 'iphone-16', '128GB', 'White', 'SIM+eSIM', 66000, 65800),
  ('cmt8opkeh001u0up9sqzz0720', 'iphone-16', '128GB', 'Pink', 'SIM+eSIM', 66400, 66800),
  ('cmt8opkeh001y0up90mwds3fn', 'iphone-16', '128GB', 'Teal', 'SIM+eSIM', 65500, 65800),
  ('cmt8opkeh001s0up95mk0j91d', 'iphone-16', '128GB', 'Ultramarine', 'SIM+eSIM', 65800, 66100),
  ('cmt8opkfr002s0up9758uzq2s', 'iphone-16-plus', '128GB', 'White', 'SIM+eSIM', 70600, 71500),
  ('cmt8opkfr002m0up9nsw1b9fh', 'iphone-16-plus', '128GB', 'Pink', 'SIM+eSIM', 73200, 74200),
  ('cmt8opkfr002q0up913jsc4s1', 'iphone-16-plus', '128GB', 'Ultramarine', 'SIM+eSIM', 71400, 72800),
  ('cmt8opkfr002u0up9incj2h7n', 'iphone-16-plus', '256GB', 'Black', 'SIM+eSIM', 75900, 77300),
  ('cmt8opkfr00320up9ojljnkah', 'iphone-16-plus', '256GB', 'White', 'SIM+eSIM', 77000, 78600),
  ('cmt8opkfr002y0up9l9jo1411', 'iphone-16-plus', '256GB', 'Teal', 'SIM+eSIM', 76100, 77300),
  ('cmt8opkfr00300up9fgetu4ae', 'iphone-16-plus', '256GB', 'Ultramarine', 'SIM+eSIM', 76800, 78500),
  ('cmt8opkfr003c0up9aw8lpriw', 'iphone-16-plus', '512GB', 'White', 'SIM+eSIM', 90400, 91100),
  ('cmt8opkfr003a0up9hae0il8m', 'iphone-16-plus', '512GB', 'Ultramarine', 'SIM+eSIM', 90400, 93800),
  ('cmt8opkgw003f0up9ewb8nicp', 'iphone-16-pro', '128GB', 'Desert Titanium', '2 SIM', 91100, 92700),
  ('cmt8opkht00400up9rw0k1v8t', 'iphone-16-pro-max', '256GB', 'White Titanium', 'eSIM', 97400, 98600),
  ('cmt8opkht00430up9k8nr5kqb', 'iphone-16-pro-max', '256GB', 'Desert Titanium', 'SIM+eSIM', 97800, 98900),
  ('cmt8opkht00460up925e9wi8s', 'iphone-16-pro-max', '512GB', 'Natural Titanium', 'eSIM', 108200, 110900),
  ('cmt8opkht004b0up9tj0ozo6h', 'iphone-16-pro-max', '512GB', 'Desert Titanium', 'SIM+eSIM', 112200, 126900),
  ('cmt8opkht004d0up9k62o1arv', 'iphone-16-pro-max', '512GB', 'Black Titanium', 'SIM+eSIM', 117000, 130400),
  ('cmt8opkjv005l0up9prgp7nfc', 'iphone-air', '256GB', 'Black', 'eSIM', 77600, 77900),
  ('cmt8opkjv005n0up93r43k9h7', 'iphone-air', '256GB', 'White', 'eSIM', 80700, 82400),
  ('cmt8opkjv005m0up9onnluppl', 'iphone-air', '256GB', 'Blue', 'eSIM', 74900, 77900),
  ('cmt8opkjv005p0up9pix0bghk', 'iphone-air', '512GB', 'Black', 'eSIM', 89700, 99400),
  ('cmt8opkjv005r0up9icgfj4th', 'iphone-air', '512GB', 'White', 'eSIM', 92200, 95300),
  ('cmt8opkjv005q0up99u073tm5', 'iphone-air', '512GB', 'Blue', 'eSIM', 76900, 94900),
  ('cmt8opkjv005s0up9nvjsa8bf', 'iphone-air', '512GB', 'Gold', 'eSIM', 85200, 90900),
  ('cmt8opkjv005u0up9xhqv2tdb', 'iphone-air', '1TB', 'Blue', 'eSIM', 88100, 103400),
  ('cmt8opkjv005w0up984w8a9u8', 'iphone-air', '1TB', 'Gold', 'eSIM', 89000, 103400),
  ('cmt8opkii004o0up9g5k45pbj', 'iphone-17e', '256GB', 'Black', 'eSIM', 66100, 67600),
  ('cmt8opkii004n0up9s5b9qo7c', 'iphone-17e', '256GB', 'Black', 'SIM+eSIM', 68800, 69600),
  ('cmt8opkii004r0up99w2yjq3o', 'iphone-17e', '256GB', 'Pink', 'SIM+eSIM', 68200, 68700),
  ('cmt8opkj400500up9r5yqcdlg', 'iphone-17', '256GB', 'Black', 'SIM+eSIM', 78900, 78700),
  ('cmt8opkj400540up94xoz4y1v', 'iphone-17', '256GB', 'White', 'SIM+eSIM', 78100, 79400),
  ('cmt8opkj400520up9pzljtcvs', 'iphone-17', '256GB', 'Mist Blue', 'SIM+eSIM', 77400, 78900),
  ('cmt8opkj400560up94y3dgids', 'iphone-17', '256GB', 'Lavender', 'SIM+eSIM', 78400, 79100),
  ('cmt8opkj400580up9fippd8xa', 'iphone-17', '256GB', 'Sage', 'SIM+eSIM', 77600, 78700),
  ('cmt8opkj4005a0up9kvfysfhs', 'iphone-17', '512GB', 'Black', 'SIM+eSIM', 87400, 98700),
  ('cmt8opkj5005e0up9xz6kzfwd', 'iphone-17', '512GB', 'White', 'SIM+eSIM', 103100, 109400),
  ('cmt8opkj4005c0up9q7pvqk1q', 'iphone-17', '512GB', 'Mist Blue', 'SIM+eSIM', 104300, 103300),
  ('cmt8opkkd00620up9te9z31q8', 'iphone-17-pro', '256GB', 'Silver', 'eSIM', 105200, 106900),
  ('cmt8opkkd00630up91lf54d6l', 'iphone-17-pro', '256GB', 'Silver', 'SIM+eSIM', 106900, 106300),
  ('cmt8opkkd005y0up962afk5hd', 'iphone-17-pro', '256GB', 'Deep Blue', 'eSIM', 99700, 102700),
  ('cmt8opkkd005z0up99a5p2yzf', 'iphone-17-pro', '256GB', 'Deep Blue', 'SIM+eSIM', 104800, 106400),
  ('cmt8opkkd00600up9wncpoclt', 'iphone-17-pro', '256GB', 'Cosmic Orange', 'eSIM', 95600, 95800),
  ('cmt8opkkd00610up90mx4p3op', 'iphone-17-pro', '256GB', 'Cosmic Orange', 'SIM+eSIM', 98300, 101000),
  ('cmt8opkkd00680up9z1x78q0t', 'iphone-17-pro', '512GB', 'Silver', 'eSIM', 115000, 119100),
  ('cmt8opkkd00690up909yt4vmq', 'iphone-17-pro', '512GB', 'Silver', 'SIM+eSIM', 118300, 146700),
  ('cmt8opkkd00640up93e2bd8gl', 'iphone-17-pro', '512GB', 'Deep Blue', 'eSIM', 117900, 122400),
  ('cmt8opkkd00650up9iwfrww39', 'iphone-17-pro', '512GB', 'Deep Blue', 'SIM+eSIM', 118300, 145000),
  ('cmt8opkkd00660up9w84sghrh', 'iphone-17-pro', '512GB', 'Cosmic Orange', 'eSIM', 115100, 114600),
  ('cmt8opkkd00670up9u46dmukh', 'iphone-17-pro', '512GB', 'Cosmic Orange', 'SIM+eSIM', 129900, 124400),
  ('cmt8opkkd006a0up9nuxbook2', 'iphone-17-pro', '1TB', 'Deep Blue', 'eSIM', 129300, 130400),
  ('cmt8opkkd006c0up91al7dcp7', 'iphone-17-pro', '1TB', 'Cosmic Orange', 'eSIM', 124900, 125200),
  ('cmt8opkku006l0up923vspar5', 'iphone-17-pro-max', '256GB', 'Silver', 'eSIM', 107700, 108000),
  ('cmt8opkku006m0up9nfz5df97', 'iphone-17-pro-max', '256GB', 'Silver', 'SIM+eSIM', 114600, 113800),
  ('cmt8opkku006h0up9ygyay25o', 'iphone-17-pro-max', '256GB', 'Deep Blue', 'eSIM', 102400, 103000),
  ('cmt8opkku006i0up9vs1gh34d', 'iphone-17-pro-max', '256GB', 'Deep Blue', 'SIM+eSIM', 111200, 110600),
  ('cmt8opkku006j0up987bbmtnb', 'iphone-17-pro-max', '256GB', 'Cosmic Orange', 'eSIM', 98600, 99500),
  ('cmt8opkku006k0up9fdw4o2tg', 'iphone-17-pro-max', '256GB', 'Cosmic Orange', 'SIM+eSIM', 104900, 106700),
  ('cmt8opkku006r0up9aoga3ild', 'iphone-17-pro-max', '512GB', 'Silver', 'eSIM', 122600, 122400),
  ('cmt8opkku006n0up9eidxbjrr', 'iphone-17-pro-max', '512GB', 'Deep Blue', 'eSIM', 122300, 122900),
  ('cmt8opkku006p0up9ordfxx57', 'iphone-17-pro-max', '512GB', 'Cosmic Orange', 'eSIM', 117900, 117900),
  ('cmt8opkku006q0up9hdwscttz', 'iphone-17-pro-max', '512GB', 'Cosmic Orange', 'SIM+eSIM', 127300, 132400),
  ('cmt8opkku006t0up9grrptjga', 'iphone-17-pro-max', '1TB', 'Deep Blue', 'eSIM', 139100, 141900),
  ('cmt8opkku006u0up99i1841t0', 'iphone-17-pro-max', '1TB', 'Deep Blue', 'SIM+eSIM', 159300, 160400),
  ('cmt8opkku006v0up9fxusm5gf', 'iphone-17-pro-max', '1TB', 'Cosmic Orange', 'eSIM', 133900, 134700),
  ('cmt8opkku006w0up9vh5cynqc', 'iphone-17-pro-max', '1TB', 'Cosmic Orange', 'SIM+eSIM', 156800, 156400),
  ('cmt8opkku00730up9qoxlkfrq', 'iphone-17-pro-max', '2TB', 'Silver', 'eSIM', 156300, 160500),
  ('cmt8opkku006z0up97r0h63we', 'iphone-17-pro-max', '2TB', 'Deep Blue', 'eSIM', 143900, 144400),
  ('cmt8opkku00700up9fmepz72f', 'iphone-17-pro-max', '2TB', 'Deep Blue', 'SIM+eSIM', 173700, 175100),
  ('cmt8opkku00710up9ea87vrvl', 'iphone-17-pro-max', '2TB', 'Cosmic Orange', 'eSIM', 140200, 141400),
  ('cmt8opkku00720up90ebo6qit', 'iphone-17-pro-max', '2TB', 'Cosmic Orange', 'SIM+eSIM', 162900, 163900),
  ('73790fa2-1b0b-44f1-bde8-88e07a06af7f', 'iphone-18-pro', '256GB', 'Black', 'eSIM', 113400, 114200),
  ('d26a6c71-d792-4941-b184-3462ee2c5660', 'iphone-18-pro', '256GB', 'Black', 'SIM+eSIM', 123500, 121800),
  ('ee658cb8-22cc-4a06-bae7-f83355b1850c', 'iphone-18-pro', '256GB', 'Silver', 'SIM+eSIM', 124200, 122600),
  ('f72ab1b4-3fb2-4f8c-baa9-ec232d2fde3b', 'iphone-18-pro', '256GB', 'Glacier', 'eSIM', 113100, 116900),
  ('b9b488c4-e2d2-48fc-990b-1e5d76db3956', 'iphone-18-pro', '256GB', 'Glacier', 'SIM+eSIM', 121500, 120400),
  ('00709527-d452-4ef2-89fd-f0bcba17ca6a', 'iphone-18-pro', '256GB', 'Burgundy', 'eSIM', 116700, 113900),
  ('c9586b62-85ac-4259-8994-b6a352d26702', 'iphone-18-pro', '256GB', 'Burgundy', 'SIM+eSIM', 121400, 119800),
  ('54bbf798-41e6-43d8-9afe-b716c4994221', 'iphone-18-pro', '512GB', 'Black', 'eSIM', 130900, 130800),
  ('fb296061-6e7d-4ab5-aada-3e118f596985', 'iphone-18-pro', '512GB', 'Black', 'SIM+eSIM', 143700, 144400),
  ('96686055-414b-4a5a-a005-c9ec44ca8d4d', 'iphone-18-pro', '512GB', 'Silver', 'SIM+eSIM', 143700, 142900),
  ('31d451cc-edc6-4d85-92fc-46359bc652e3', 'iphone-18-pro', '512GB', 'Glacier', 'SIM+eSIM', 142600, 142200),
  ('5ebe2f68-5ae0-4f51-87b8-06d8a13675ed', 'iphone-18-pro', '512GB', 'Burgundy', 'eSIM', 130000, 134200),
  ('f04d83a8-ee5b-44ae-9010-9ba6788ce328', 'iphone-18-pro', '512GB', 'Burgundy', 'SIM+eSIM', 143000, 142400),
  ('aaf19b7e-a136-46d5-8208-fcff419a5d44', 'iphone-18-pro-max', '256GB', 'Black', 'eSIM', 119600, 121000),
  ('0cfdc291-a031-4a20-b885-f1044011f7fa', 'iphone-18-pro-max', '256GB', 'Black', 'SIM+eSIM', 130300, 129300),
  ('bae52320-9931-4eb0-911c-4d5848bb6fc6', 'iphone-18-pro-max', '256GB', 'Silver', 'eSIM', 119900, 121000),
  ('e8cebff6-9660-47ac-89ff-e61750f8f425', 'iphone-18-pro-max', '256GB', 'Silver', 'SIM+eSIM', 130200, 129500),
  ('a99ed713-48ba-409d-a283-cc7ae68cc4cb', 'iphone-18-pro-max', '256GB', 'Glacier', 'SIM+eSIM', 128600, 129700),
  ('9b149fdc-fd78-450a-bf65-7a78d5b09da2', 'iphone-18-pro-max', '256GB', 'Burgundy', 'eSIM', 122100, 122700),
  ('6c752b9d-9d39-47bc-a45a-0b4d6d8de73d', 'iphone-18-pro-max', '512GB', 'Black', 'SIM+eSIM', 150200, 154000),
  ('3c817e06-29be-4ed8-ad8a-55268b7be176', 'iphone-18-pro-max', '512GB', 'Silver', 'SIM+eSIM', 156400, 157300),
  ('49c4e71c-c104-4bff-b116-e560cedbcc0c', 'iphone-18-pro-max', '512GB', 'Glacier', 'eSIM', 138200, 144300),
  ('37278920-7fb1-431b-bdac-898741037c6e', 'iphone-18-pro-max', '512GB', 'Glacier', 'SIM+eSIM', 151500, 154000),
  ('e722195e-7164-4ccb-b60a-ac0ae5e1bc89', 'iphone-18-pro-max', '512GB', 'Burgundy', 'eSIM', 140900, 144800),
  ('f5fe23d3-bb63-404a-9981-2d986e00370c', 'iphone-18-pro-max', '512GB', 'Burgundy', 'SIM+eSIM', 153400, 155700),
  ('ad84fed1-871d-4041-a84e-4a6457e1b1a0', 'iphone-18-pro-max', '1TB', 'Black', 'eSIM', 176000, 175000),
  ('21eb9b2b-9922-4b2a-8614-3055cff3a5a8', 'iphone-18-pro-max', '1TB', 'Black', 'SIM+eSIM', 190200, 193700),
  ('321be3ea-32fb-4c61-8075-197f97788ed7', 'iphone-18-pro-max', '1TB', 'Glacier', 'eSIM', 175400, 175700),
  ('22b266dd-457e-4d59-baf6-16ba7a5dc657', 'iphone-18-pro-max', '2TB', 'Black', 'eSIM', 222900, 223300),
  ('c467474b-9718-459e-99c3-83dfdf223afc', 'iphone-18-pro-max', '2TB', 'Black', 'SIM+eSIM', 244700, 241500),
  ('f6ea4f61-3779-4024-b5cc-d66e720d7c08', 'iphone-18-pro-max', '2TB', 'Silver', 'SIM+eSIM', 248000, 245500),
  ('cmu2itqwv000z0uukno9pyag2', 'iphone-duo', '256GB', 'Night Sky', 'eSIM', 186400, 188800),
  ('cmu2itqwv00100uukmgqvyulx', 'iphone-duo', '256GB', 'Star White', 'eSIM', 187600, 188600),
  ('cmu2itqwv00110uuk4k2y5c6c', 'iphone-duo', '512GB', 'Night Sky', 'eSIM', 209200, 212600),
  ('cmu2itqwv00120uukaytz6q6s', 'iphone-duo', '512GB', 'Star White', 'eSIM', 206200, 207600),
  ('cmu2itqwv00140uukcskoh75n', 'iphone-duo', '1TB', 'Star White', 'eSIM', 257200, 242600);

CREATE TEMP TABLE plan ON COMMIT DROP AS
SELECT f.*, v.price AS actual, v.id AS actual_id, v."inStock" AS available,
       CASE WHEN current_setting('ijoy.mode')='--rollback' THEN f.after_price ELSE f.before_price END AS expected,
       CASE WHEN current_setting('ijoy.mode')='--rollback' THEN f.before_price ELSE f.after_price END AS target
FROM feed f
JOIN "Product" p ON p.slug=f.slug AND p.status='PUBLISHED'
JOIN "Category" c ON c.id=p."categoryId" AND c.slug='telefony'
JOIN "ProductVariant" v ON v."productId"=p.id AND v.memory=f.memory AND v.color=f.color AND v.region=f.region;

DO $check$
DECLARE
  mode text := current_setting('ijoy.mode');
  affected integer;
BEGIN
  IF mode NOT IN ('--preview','--apply','--rollback') OR
     (SELECT count(*) FROM feed)<>113 OR
     (SELECT count(*) FROM plan)<>113 OR
     (SELECT count(DISTINCT id) FROM plan)<>113 OR
     (SELECT count(*) FROM plan WHERE expected<>target)<>112 OR
     EXISTS (SELECT FROM plan WHERE actual_id<>id OR available IS NOT TRUE) THEN
    RAISE EXCEPTION 'Каталог, SIM, идентификаторы или наличие изменились. Обновление отменено.';
  END IF;
  IF NOT EXISTS (SELECT FROM plan WHERE actual IS DISTINCT FROM target) THEN
    RAISE NOTICE 'Все 113 цен уже соответствуют выбранной версии. Повторная запись не нужна.';
    RETURN;
  END IF;
  IF EXISTS (SELECT FROM plan WHERE actual IS DISTINCT FROM expected) THEN
    RAISE EXCEPTION 'С момента сверки изменились цены. Операция отменена. Нужна повторная сверка.';
  END IF;
  IF mode='--preview' THEN
    RAISE NOTICE 'Проверены 113 вариантов. Изменятся 112 цен. Записей не было.';
    RETURN;
  END IF;
  UPDATE "ProductVariant" v SET price=p.target, "updatedAt"=CURRENT_TIMESTAMP
  FROM plan p WHERE v.id=p.id AND v.price=p.expected AND p.expected<>p.target;
  GET DIAGNOSTICS affected=ROW_COUNT;
  IF affected<>112 OR (SELECT count(*) FROM plan p JOIN "ProductVariant" v ON v.id=p.id
       WHERE v.price=p.target AND v."inStock"=p.available)<>113 THEN
    RAISE EXCEPTION 'Итоговая проверка не пройдена. Транзакция отменена.';
  END IF;
  RAISE NOTICE 'Изменено 112 цен. Проверено 113 вариантов. Наличие сохранено.';
END
$check$;
COMMIT;
RETAIL_SQL
if [[ "$mode" = --preview ]]; then echo 'PREVIEW OK'; exit 0; fi
if [[ "$mode" = --rollback ]]; then echo 'ROLLBACK OK'; exit 0; fi
echo 'База обновлена. Проверяю главную по HTTPS.'
for i in 1 2 3; do
  if curl -fsS --compressed --connect-timeout 5 --max-time 25 -H 'Cache-Control: no-cache' "https://xn--80aigkc3a.xn--p1ai/?retail=20261224-$i-$(date +%s)" | grep -F 'data-price="116900"' >/dev/null; then
    echo 'IJOY PRICES OK — iPhone 18 Pro 256 GB Glacier eSIM 116 900 ₽'
    exit 0
  fi
  sleep 2
done
echo 'Транзакция завершена. Цена на главной пока не подтверждена. Проверьте витрину перед повторным запуском.' >&2
exit 3
) </dev/null
