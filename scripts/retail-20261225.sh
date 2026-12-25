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
  ('123cb1cb-f29c-4089-ae78-bf5d510068e0', 'airtag-2', '1 шт.', NULL, NULL, 4000, 4000, true),
  ('cmtp20v8o00030unrhrohiec6', 'apple-pencil-usb-c', NULL, 'White', NULL, 7700, 10100, true),
  ('cmtp20v9900050unrm430i49y', 'apple-pencil-pro', NULL, 'White', NULL, 11100, 13500, true),
  ('cmt8opkqq00a20up9rekrh4le', 'airpods-4-anc', NULL, NULL, NULL, 12200, 11500, true),
  ('cmubqbwhm000s0uqgaosklvsj', 'airpods-5', NULL, NULL, 'USB‑C Charging Case', 12500, 12800, true),
  ('cmubqbwi1000u0uqg27jrls2b', 'airpods-5-wireless', NULL, NULL, 'Wireless Charging Case', 14800, 15200, true),
  ('cmt8opkr600a60up9h7url4wy', 'airpods-pro-3', NULL, NULL, NULL, 18100, 18500, true),
  ('cmt8opkrn00af0up9tcjvb3is', 'airpods-max-2-2026', NULL, 'Midnight', NULL, 41200, 52700, true),
  ('cmt8opkrn00ac0up9z29eshha', 'airpods-max-2-2026', NULL, 'Starlight', NULL, 54700, 52400, true),
  ('cmt8opkrn00ad0up9b34e1ii1', 'airpods-max-2-2026', NULL, 'Blue', NULL, 40300, 53200, true),
  ('cmt8opkrn00ab0up954oz5qgp', 'airpods-max-2-2026', NULL, 'Purple', NULL, 42000, 49200, true),
  ('cmvqu3s4x00001smxqx3lchs6', 'apple-watch-series-12', '42 мм', 'Space Gray', 'Navy Blue Sport Band M/L', 35800, 35700, true),
  ('cmvqu3u2d00002kmxncvixom1', 'apple-watch-series-12', '42 мм', 'Light Gold', 'Sand Sport Band S/M', 33700, 35700, true),
  ('cmubqbwh5000k0uqga2i72jkc', 'apple-watch-series-12', '46 мм', 'Black', 'Black Sport Band M/L', 37700, 37700, true),
  ('cmvqu3u3300022kmxavr316cr', 'apple-watch-series-12', '46 мм', 'Light Gold', 'Sand Sport Band M/L', 38100, 37800, true),
  ('cmubqbwh5000g0uqgk2wute0p', 'apple-watch-series-12', '46 мм', 'Dark Bronze', 'Olive Sport Band M/L', 37300, 36800, true),
  ('cmt8opkt000b60up9unjsfxrr', 'apple-watch-ultra-3', '49 мм', 'Natural Titanium', 'Trail Loop (Blue/Bright Blue) M/L', 59000, 57200, true),
  ('cmvqn3vuo00010unw4j79euq7', 'ipad-mini-a20-pro', '128GB', 'Midnight', 'Wi‑Fi · Стандартное стекло', NULL, 65700, false),
  ('cmvqn3vuo00050unwalox3dap', 'ipad-mini-a20-pro', '256GB', 'Midnight', 'Wi‑Fi · Стандартное стекло', NULL, 78700, false),
  ('cmvqn3vuo00090unwzgrn6wp9', 'ipad-mini-a20-pro', '256GB', 'Starlight', 'Wi‑Fi · Стандартное стекло', NULL, 77700, false),
  ('cmvqn3vuo00070unwg6qhavv9', 'ipad-mini-a20-pro', '256GB', 'Midnight', 'Wi‑Fi + Cellular · Стандартное стекло', NULL, 95700, false),
  ('cmvqn3vuo000b0unwx1j351cu', 'ipad-mini-a20-pro', '256GB', 'Starlight', 'Wi‑Fi + Cellular · Стандартное стекло', NULL, 95200, false),
  ('cmvqn3vuo00060unwdrof648p', 'ipad-mini-a20-pro', '256GB', 'Midnight', 'Wi‑Fi · Нанотекстурное стекло', NULL, 90200, false),
  ('cmvqn3vuo000a0unwsepz77vl', 'ipad-mini-a20-pro', '256GB', 'Starlight', 'Wi‑Fi · Нанотекстурное стекло', NULL, 90200, false),
  ('cmvqn3vuo00080unwybqy80b2', 'ipad-mini-a20-pro', '256GB', 'Midnight', 'Wi‑Fi + Cellular · Нанотекстурное стекло', NULL, 110200, false),
  ('cmvqn3vuo000d0unwklh32fa0', 'ipad-mini-a20-pro', '512GB', 'Midnight', 'Wi‑Fi · Стандартное стекло', NULL, 99700, false),
  ('cmvqn3vuo000h0unw27bf9h5o', 'ipad-mini-a20-pro', '512GB', 'Starlight', 'Wi‑Fi · Стандартное стекло', NULL, 99700, false),
  ('cmvqn3vuo000e0unwwpxkhg4p', 'ipad-mini-a20-pro', '512GB', 'Midnight', 'Wi‑Fi · Нанотекстурное стекло', NULL, 106200, false),
  ('cmvqn3vuo000i0unwqwbkci8z', 'ipad-mini-a20-pro', '512GB', 'Starlight', 'Wi‑Fi · Нанотекстурное стекло', NULL, 106200, false),
  ('cmvqn3vuo000f0unw6cojqtc4', 'ipad-mini-a20-pro', '512GB', 'Midnight', 'Wi‑Fi + Cellular · Стандартное стекло', NULL, 120200, false),
  ('cmvqn3vuo000j0unwx5d3vfqz', 'ipad-mini-a20-pro', '512GB', 'Starlight', 'Wi‑Fi + Cellular · Стандартное стекло', NULL, 120200, false),
  ('cmvqn3vuo000g0unwogher5br', 'ipad-mini-a20-pro', '512GB', 'Midnight', 'Wi‑Fi + Cellular · Нанотекстурное стекло', NULL, 149700, false),
  ('cmtip59kk00ae0umo13btim9t', 'ipad-a16', '128GB', 'Silver', 'Wi‑Fi', 43800, 42200, true),
  ('cmtip59kk00ab0umoq22jtaxu', 'ipad-a16', '128GB', 'Blue', 'Wi‑Fi', 42800, 42200, true),
  ('cmtip59kk00ad0umot39n4osu', 'ipad-a16', '128GB', 'Yellow', 'Wi‑Fi', 42200, 46200, true),
  ('cmtip59kk00ac0umoovnr487v', 'ipad-a16', '128GB', 'Pink', 'Wi‑Fi', 44600, 45200, true),
  ('cmtip59kk00ai0umolvqsy7fk', 'ipad-a16', '256GB', 'Silver', 'Wi‑Fi', NULL, 54200, true),
  ('cmtip59kk00af0umoe612rpay', 'ipad-a16', '256GB', 'Blue', 'Wi‑Fi', 52400, 53000, true),
  ('cmtip59kk00ah0umo3vv1gzuo', 'ipad-a16', '256GB', 'Yellow', 'Wi‑Fi', 51200, 53100, true),
  ('cmtip59k1009d0umonjauqgw1', 'ipad-air-11-m4', '128GB', 'Space Gray', 'Wi‑Fi', NULL, 65500, true),
  ('cmtip59k1009e0umo7hcpched', 'ipad-air-11-m4', '128GB', 'Blue', 'Wi‑Fi', NULL, 62400, true),
  ('cmtip59k1009f0umo9tt1ltux', 'ipad-air-11-m4', '128GB', 'Purple', 'Wi‑Fi', NULL, 66700, true),
  ('cmtip59k1009h0umo5nr5x325', 'ipad-air-11-m4', '256GB', 'Space Gray', 'Wi‑Fi', NULL, 80700, true),
  ('cmtip59b7003v0umo2k6avaed', 'macbook-neo-13', '8GB / 256GB SSD', 'Silver', 'A18 Pro · 2026', 66000, 64200, true),
  ('cmt8opkw500d60up9co2y6ctu', 'macbook-neo-13', '8GB / 512GB SSD', 'Citrus', 'A18 Pro · 2026', NULL, 74200, true),
  ('cmtip59ld00b60umoo9d9tq5l', 'macbook-air-13-m5', '16GB / 512GB SSD', 'Silver', NULL, 110200, 107700, true),
  ('cmtip59ld00b70umops03ma4x', 'macbook-air-13-m5', '16GB / 512GB SSD', 'Starlight', NULL, 107200, 106100, true),
  ('cmtip59ld00bc0umo4xhjhtaz', 'macbook-air-13-m5', '16GB / 1TB SSD', 'Midnight', NULL, NULL, 136200, true),
  ('cmtip59ld00ba0umouvfiais4', 'macbook-air-13-m5', '16GB / 1TB SSD', 'Silver', NULL, NULL, 136100, true),
  ('cmtip59ld00bb0umodzusc2f3', 'macbook-air-13-m5', '16GB / 1TB SSD', 'Starlight', NULL, NULL, 144700, true),
  ('cmtip59lo00bx0umo25ob8w74', 'macbook-air-15-m5', '16GB / 512GB SSD', 'Midnight', NULL, 125700, 126100, true),
  ('cmtip59lo00bw0umo5xsj10ex', 'macbook-air-15-m5', '16GB / 512GB SSD', 'Starlight', NULL, 127700, 129200, true),
  ('cmtip59lo00bu0umoiohwmqkz', 'macbook-air-15-m5', '16GB / 512GB SSD', 'Sky Blue', NULL, 124200, 125900, true),
  ('cmtip59lo00by0umozyy5nia2', 'macbook-air-15-m5', '16GB / 1TB SSD', 'Sky Blue', NULL, 153700, 152700, true),
  ('ca39a26d-c060-40dc-8a8c-5bcac230e2a3', 'fujifilm-instax-mini-9', NULL, 'Cobalt Blue', NULL, 14200, 13200, true),
  ('17a2e6dd-e2d3-4d65-a617-61fa6421793a', 'yandex-station-street', NULL, 'Зеленый', NULL, 9700, 11700, true),
  ('44916a21-ddf7-42af-bf40-f57ddf19587e', 'yandex-station-street', NULL, 'Оранжевый', NULL, 9700, 11700, true),
  ('bedbe613-5ed5-4b4e-ae18-9d68421357a4', 'yandex-station-street', NULL, 'Фиолетовый', NULL, 9700, 11700, true),
  ('cmt8opkar000t0up9zvwvj8ab', 'iphone-15', '128GB', 'Black', 'SIM+eSIM', 58300, 58200, true),
  ('cmt8opkar000u0up9cont7rhy', 'iphone-15', '128GB', 'Blue', 'SIM+eSIM', 58300, 58200, true),
  ('cmt8opkar000v0up9sm55q1zq', 'iphone-15', '256GB', 'Black', 'SIM+eSIM', 66800, 66700, true),
  ('cmt8opkar000w0up97v6mbdi2', 'iphone-15', '256GB', 'Blue', 'SIM+eSIM', 66400, 67700, true),
  ('cmt8opkdt001c0up9kze4deo6', 'iphone-16e', '128GB', 'Black', 'eSIM', 49800, 50000, true),
  ('cmt8opkdt001d0up91b4kxzbs', 'iphone-16e', '128GB', 'Black', 'SIM+eSIM', 46800, 52700, true),
  ('cmt8opkdt001g0up9ms20gml5', 'iphone-16e', '128GB', 'White', 'SIM+eSIM', 46800, 52700, true),
  ('cmt8opkdt001j0up9ypo76scg', 'iphone-16e', '256GB', 'Black', 'SIM+eSIM', 50000, 57200, true),
  ('cmt8opkdt001m0up9m4qem16i', 'iphone-16e', '256GB', 'White', 'SIM+eSIM', 55700, 57700, true),
  ('cmt8opkeh001q0up9riv5hrsl', 'iphone-16', '128GB', 'Black', 'SIM+eSIM', 66100, 66000, true),
  ('cmt8opkeh001w0up9pkjt13of', 'iphone-16', '128GB', 'White', 'SIM+eSIM', 65800, 65900, true),
  ('cmt8opkeh001u0up9sqzz0720', 'iphone-16', '128GB', 'Pink', 'SIM+eSIM', 66800, 66700, true),
  ('cmt8opkeh001y0up90mwds3fn', 'iphone-16', '128GB', 'Teal', 'SIM+eSIM', 65800, 65700, true),
  ('cmt8opkeh001s0up95mk0j91d', 'iphone-16', '128GB', 'Ultramarine', 'SIM+eSIM', 66100, 66000, true),
  ('cmt8opkfr002s0up9758uzq2s', 'iphone-16-plus', '128GB', 'White', 'SIM+eSIM', 71500, 71400, true),
  ('cmt8opkfr002m0up9nsw1b9fh', 'iphone-16-plus', '128GB', 'Pink', 'SIM+eSIM', 74200, 74400, true),
  ('cmt8opkfr002q0up913jsc4s1', 'iphone-16-plus', '128GB', 'Ultramarine', 'SIM+eSIM', 72800, 72500, true),
  ('cmt8opkgw003j0up9wjch6oop', 'iphone-16-pro', '128GB', 'White Titanium', '2 SIM', 86900, 88100, true),
  ('cmt8opkgw003f0up9ewb8nicp', 'iphone-16-pro', '128GB', 'Desert Titanium', '2 SIM', 92700, 92200, true),
  ('cmt8opkht00400up9rw0k1v8t', 'iphone-16-pro-max', '256GB', 'White Titanium', 'eSIM', 98600, 98000, true),
  ('cmt8opkht00430up9k8nr5kqb', 'iphone-16-pro-max', '256GB', 'Desert Titanium', 'SIM+eSIM', 98900, 99200, true),
  ('cmt8opkht00460up925e9wi8s', 'iphone-16-pro-max', '512GB', 'Natural Titanium', 'eSIM', 110900, 109200, true),
  ('cmt8opkht004b0up9tj0ozo6h', 'iphone-16-pro-max', '512GB', 'Desert Titanium', 'SIM+eSIM', 126900, 125100, true),
  ('cmt8opkht004d0up9k62o1arv', 'iphone-16-pro-max', '512GB', 'Black Titanium', 'SIM+eSIM', 130400, 130200, true),
  ('cmt8opkjv005l0up9prgp7nfc', 'iphone-air', '256GB', 'Black', 'eSIM', 77900, 77700, true),
  ('cmt8opkjv005n0up93r43k9h7', 'iphone-air', '256GB', 'White', 'eSIM', 82400, 83200, true),
  ('cmt8opkjv005m0up9onnluppl', 'iphone-air', '256GB', 'Blue', 'eSIM', 77900, 77700, true),
  ('cmt8opkjv005o0up91o7wri9l', 'iphone-air', '256GB', 'Gold', 'eSIM', 78600, 79700, true),
  ('cmt8opkjv005r0up9icgfj4th', 'iphone-air', '512GB', 'White', 'eSIM', 95300, 92000, true),
  ('cmt8opkjv005q0up99u073tm5', 'iphone-air', '512GB', 'Blue', 'eSIM', 94900, 92000, true),
  ('cmt8opkjv005s0up9nvjsa8bf', 'iphone-air', '512GB', 'Gold', 'eSIM', 90900, 90200, true),
  ('cmt8opkjv005u0up9xhqv2tdb', 'iphone-air', '1TB', 'Blue', 'eSIM', 103400, 99700, true),
  ('cmt8opkjv005w0up984w8a9u8', 'iphone-air', '1TB', 'Gold', 'eSIM', 103400, 103700, true),
  ('cmt8opkii004n0up9s5b9qo7c', 'iphone-17e', '256GB', 'Black', 'SIM+eSIM', 69600, 69700, true),
  ('cmt8opkii004r0up99w2yjq3o', 'iphone-17e', '256GB', 'Pink', 'SIM+eSIM', 68700, 69200, true),
  ('cmt8opkj400500up9r5yqcdlg', 'iphone-17', '256GB', 'Black', 'SIM+eSIM', 78700, 78000, true),
  ('cmt8opkj400540up94xoz4y1v', 'iphone-17', '256GB', 'White', 'SIM+eSIM', 79400, 79200, true),
  ('cmt8opkj400520up9pzljtcvs', 'iphone-17', '256GB', 'Mist Blue', 'SIM+eSIM', 78900, 78700, true),
  ('cmt8opkj400560up94y3dgids', 'iphone-17', '256GB', 'Lavender', 'SIM+eSIM', 79100, 78700, true),
  ('cmt8opkj400580up9fippd8xa', 'iphone-17', '256GB', 'Sage', 'SIM+eSIM', 78700, 78500, true),
  ('cmt8opkj4005a0up9kvfysfhs', 'iphone-17', '512GB', 'Black', 'SIM+eSIM', 98700, 97200, true),
  ('cmt8opkj5005e0up9xz6kzfwd', 'iphone-17', '512GB', 'White', 'SIM+eSIM', 109400, 108200, true),
  ('cmt8opkj5005g0up9nt9cwxcr', 'iphone-17', '512GB', 'Lavender', 'SIM+eSIM', 90200, 110200, true),
  ('cmt8opkkd00620up9te9z31q8', 'iphone-17-pro', '256GB', 'Silver', 'eSIM', 106900, 107200, true),
  ('cmt8opkkd00630up91lf54d6l', 'iphone-17-pro', '256GB', 'Silver', 'SIM+eSIM', 106300, 106200, true),
  ('cmt8opkkd005y0up962afk5hd', 'iphone-17-pro', '256GB', 'Deep Blue', 'eSIM', 102700, 102700, true),
  ('cmt8opkkd005z0up99a5p2yzf', 'iphone-17-pro', '256GB', 'Deep Blue', 'SIM+eSIM', 106400, 106400, true),
  ('cmt8opkkd00600up9wncpoclt', 'iphone-17-pro', '256GB', 'Cosmic Orange', 'eSIM', 95800, 96000, true),
  ('cmt8opkkd00610up90mx4p3op', 'iphone-17-pro', '256GB', 'Cosmic Orange', 'SIM+eSIM', 101000, 102700, true),
  ('cmt8opkkd00680up9z1x78q0t', 'iphone-17-pro', '512GB', 'Silver', 'eSIM', 119100, 120000, true),
  ('cmt8opkkd00690up909yt4vmq', 'iphone-17-pro', '512GB', 'Silver', 'SIM+eSIM', 146700, 145000, true),
  ('cmt8opkkd00640up93e2bd8gl', 'iphone-17-pro', '512GB', 'Deep Blue', 'eSIM', 122400, 120000, true),
  ('cmt8opkkd00650up9iwfrww39', 'iphone-17-pro', '512GB', 'Deep Blue', 'SIM+eSIM', 145000, 142700, true),
  ('cmt8opkkd00660up9w84sghrh', 'iphone-17-pro', '512GB', 'Cosmic Orange', 'eSIM', 114600, 115400, true),
  ('cmt8opkkd00670up9u46dmukh', 'iphone-17-pro', '512GB', 'Cosmic Orange', 'SIM+eSIM', 124400, 125000, true),
  ('cmt8opkkd006a0up9nuxbook2', 'iphone-17-pro', '1TB', 'Deep Blue', 'eSIM', 130400, 131200, true),
  ('cmt8opkkd006c0up91al7dcp7', 'iphone-17-pro', '1TB', 'Cosmic Orange', 'eSIM', 125200, 126200, true),
  ('cmt8opkku006l0up923vspar5', 'iphone-17-pro-max', '256GB', 'Silver', 'eSIM', 108000, 108200, true),
  ('cmt8opkku006m0up9nfz5df97', 'iphone-17-pro-max', '256GB', 'Silver', 'SIM+eSIM', 113800, 114200, true),
  ('cmt8opkku006h0up9ygyay25o', 'iphone-17-pro-max', '256GB', 'Deep Blue', 'eSIM', 103000, 104000, true),
  ('cmt8opkku006i0up9vs1gh34d', 'iphone-17-pro-max', '256GB', 'Deep Blue', 'SIM+eSIM', 110600, 111000, true),
  ('cmt8opkku006j0up987bbmtnb', 'iphone-17-pro-max', '256GB', 'Cosmic Orange', 'eSIM', 99500, 100000, true),
  ('cmt8opkku006k0up9fdw4o2tg', 'iphone-17-pro-max', '256GB', 'Cosmic Orange', 'SIM+eSIM', 106700, 107400, true),
  ('cmt8opkku006r0up9aoga3ild', 'iphone-17-pro-max', '512GB', 'Silver', 'eSIM', 122400, 123100, true),
  ('cmt8opkku006n0up9eidxbjrr', 'iphone-17-pro-max', '512GB', 'Deep Blue', 'eSIM', 122900, 122700, true),
  ('cmt8opkku006p0up9ordfxx57', 'iphone-17-pro-max', '512GB', 'Cosmic Orange', 'eSIM', 117900, 118200, true),
  ('cmt8opkku006q0up9hdwscttz', 'iphone-17-pro-max', '512GB', 'Cosmic Orange', 'SIM+eSIM', 132400, 132200, true),
  ('cmt8opkku006t0up9grrptjga', 'iphone-17-pro-max', '1TB', 'Deep Blue', 'eSIM', 141900, 141700, true),
  ('cmt8opkku006u0up99i1841t0', 'iphone-17-pro-max', '1TB', 'Deep Blue', 'SIM+eSIM', 160400, 159200, true),
  ('cmt8opkku006v0up9fxusm5gf', 'iphone-17-pro-max', '1TB', 'Cosmic Orange', 'eSIM', 134700, 135100, true),
  ('cmt8opkku00730up9qoxlkfrq', 'iphone-17-pro-max', '2TB', 'Silver', 'eSIM', 160500, 160700, true),
  ('cmt8opkku006z0up97r0h63we', 'iphone-17-pro-max', '2TB', 'Deep Blue', 'eSIM', 144400, 143700, true),
  ('cmt8opkku00700up9fmepz72f', 'iphone-17-pro-max', '2TB', 'Deep Blue', 'SIM+eSIM', 175100, 173000, true),
  ('cmt8opkku00710up9ea87vrvl', 'iphone-17-pro-max', '2TB', 'Cosmic Orange', 'eSIM', 141400, 141700, true),
  ('cmt8opkku00720up90ebo6qit', 'iphone-17-pro-max', '2TB', 'Cosmic Orange', 'SIM+eSIM', 163900, 163000, true),
  ('73790fa2-1b0b-44f1-bde8-88e07a06af7f', 'iphone-18-pro', '256GB', 'Black', 'eSIM', 114200, 114700, true),
  ('d26a6c71-d792-4941-b184-3462ee2c5660', 'iphone-18-pro', '256GB', 'Black', 'SIM+eSIM', 121800, 122700, true),
  ('402d3765-69b8-4f9e-b9bb-fa1368f282a6', 'iphone-18-pro', '256GB', 'Silver', 'eSIM', 113700, 119200, true),
  ('ee658cb8-22cc-4a06-bae7-f83355b1850c', 'iphone-18-pro', '256GB', 'Silver', 'SIM+eSIM', 122600, 123700, true),
  ('f72ab1b4-3fb2-4f8c-baa9-ec232d2fde3b', 'iphone-18-pro', '256GB', 'Glacier', 'eSIM', 116900, 116700, true),
  ('b9b488c4-e2d2-48fc-990b-1e5d76db3956', 'iphone-18-pro', '256GB', 'Glacier', 'SIM+eSIM', 120400, 121100, true),
  ('00709527-d452-4ef2-89fd-f0bcba17ca6a', 'iphone-18-pro', '256GB', 'Burgundy', 'eSIM', 113900, 114700, true),
  ('c9586b62-85ac-4259-8994-b6a352d26702', 'iphone-18-pro', '256GB', 'Burgundy', 'SIM+eSIM', 119800, 120700, true),
  ('54bbf798-41e6-43d8-9afe-b716c4994221', 'iphone-18-pro', '512GB', 'Black', 'eSIM', 130800, 132200, true),
  ('fb296061-6e7d-4ab5-aada-3e118f596985', 'iphone-18-pro', '512GB', 'Black', 'SIM+eSIM', 144400, 145100, true),
  ('96686055-414b-4a5a-a005-c9ec44ca8d4d', 'iphone-18-pro', '512GB', 'Silver', 'SIM+eSIM', 142900, 143700, true),
  ('42b9c018-1649-4dff-953f-90fcb7df7e55', 'iphone-18-pro', '512GB', 'Glacier', 'eSIM', 132400, 140200, true),
  ('31d451cc-edc6-4d85-92fc-46359bc652e3', 'iphone-18-pro', '512GB', 'Glacier', 'SIM+eSIM', 142200, 143200, true),
  ('5ebe2f68-5ae0-4f51-87b8-06d8a13675ed', 'iphone-18-pro', '512GB', 'Burgundy', 'eSIM', 134200, 137200, true),
  ('f04d83a8-ee5b-44ae-9010-9ba6788ce328', 'iphone-18-pro', '512GB', 'Burgundy', 'SIM+eSIM', 142400, 143200, true),
  ('b5d39c47-8c99-46da-ab2b-635bf646afac', 'iphone-18-pro', '1TB', 'Black', 'SIM+eSIM', 175800, 181200, true),
  ('2160a19f-d19e-47bb-b628-39765ab397db', 'iphone-18-pro', '1TB', 'Silver', 'SIM+eSIM', 179900, 190200, true),
  ('aaf19b7e-a136-46d5-8208-fcff419a5d44', 'iphone-18-pro-max', '256GB', 'Black', 'eSIM', 121000, 122200, true),
  ('0cfdc291-a031-4a20-b885-f1044011f7fa', 'iphone-18-pro-max', '256GB', 'Black', 'SIM+eSIM', 129300, 130200, true),
  ('bae52320-9931-4eb0-911c-4d5848bb6fc6', 'iphone-18-pro-max', '256GB', 'Silver', 'eSIM', 121000, 121700, true),
  ('e8cebff6-9660-47ac-89ff-e61750f8f425', 'iphone-18-pro-max', '256GB', 'Silver', 'SIM+eSIM', 129500, 131000, true),
  ('5a4803f8-50b6-4504-ac6e-7faaf1677781', 'iphone-18-pro-max', '256GB', 'Glacier', 'eSIM', 119500, 126000, true),
  ('a99ed713-48ba-409d-a283-cc7ae68cc4cb', 'iphone-18-pro-max', '256GB', 'Glacier', 'SIM+eSIM', 129700, 130200, true),
  ('9b149fdc-fd78-450a-bf65-7a78d5b09da2', 'iphone-18-pro-max', '256GB', 'Burgundy', 'eSIM', 122700, 125100, true),
  ('23299f60-7f5b-45f5-bf2f-0a0df54404ce', 'iphone-18-pro-max', '256GB', 'Burgundy', 'SIM+eSIM', 131200, 134200, true),
  ('b1c9cfcc-35af-487b-b6b6-b18b207c4010', 'iphone-18-pro-max', '512GB', 'Black', 'eSIM', 137700, 150200, true),
  ('6c752b9d-9d39-47bc-a45a-0b4d6d8de73d', 'iphone-18-pro-max', '512GB', 'Black', 'SIM+eSIM', 154000, 155700, true),
  ('3c817e06-29be-4ed8-ad8a-55268b7be176', 'iphone-18-pro-max', '512GB', 'Silver', 'SIM+eSIM', 157300, 160200, true),
  ('37278920-7fb1-431b-bdac-898741037c6e', 'iphone-18-pro-max', '512GB', 'Glacier', 'SIM+eSIM', 154000, 157200, true),
  ('e722195e-7164-4ccb-b60a-ac0ae5e1bc89', 'iphone-18-pro-max', '512GB', 'Burgundy', 'eSIM', 144800, 149200, true),
  ('f5fe23d3-bb63-404a-9981-2d986e00370c', 'iphone-18-pro-max', '512GB', 'Burgundy', 'SIM+eSIM', 155700, 157700, true),
  ('ad84fed1-871d-4041-a84e-4a6457e1b1a0', 'iphone-18-pro-max', '1TB', 'Black', 'eSIM', 175000, 176700, true),
  ('21eb9b2b-9922-4b2a-8614-3055cff3a5a8', 'iphone-18-pro-max', '1TB', 'Black', 'SIM+eSIM', 193700, 196000, true),
  ('222e112c-5673-43af-9aa9-aca6032ed8d1', 'iphone-18-pro-max', '1TB', 'Silver', 'SIM+eSIM', 189900, 203200, true),
  ('321be3ea-32fb-4c61-8075-197f97788ed7', 'iphone-18-pro-max', '1TB', 'Glacier', 'eSIM', 175700, 176200, true),
  ('25ed4b1e-9d8f-4a22-84e0-144e2d8baa56', 'iphone-18-pro-max', '1TB', 'Glacier', 'SIM+eSIM', 192800, 203700, true),
  ('22b266dd-457e-4d59-baf6-16ba7a5dc657', 'iphone-18-pro-max', '2TB', 'Black', 'eSIM', 223300, 223900, true),
  ('c467474b-9718-459e-99c3-83dfdf223afc', 'iphone-18-pro-max', '2TB', 'Black', 'SIM+eSIM', 241500, 242700, true),
  ('f6ea4f61-3779-4024-b5cc-d66e720d7c08', 'iphone-18-pro-max', '2TB', 'Silver', 'SIM+eSIM', 245500, 248700, true),
  ('50d79e94-4b6d-4c01-8e65-d4c163e84d91', 'iphone-18-pro-max', '2TB', 'Glacier', 'SIM+eSIM', 247400, 245100, true),
  ('cmu2itqwv000z0uukno9pyag2', 'iphone-duo', '256GB', 'Night Sky', 'eSIM', 188800, 189200, true),
  ('cmu2itqwv00100uukmgqvyulx', 'iphone-duo', '256GB', 'Star White', 'eSIM', 188600, 189700, true),
  ('cmu2itqwv00110uuk4k2y5c6c', 'iphone-duo', '512GB', 'Night Sky', 'eSIM', 212600, 217200, true),
  ('cmu2itqwv00120uukaytz6q6s', 'iphone-duo', '512GB', 'Star White', 'eSIM', 207600, 212200, true),
  ('cmu2itqwv00140uukcskoh75n', 'iphone-duo', '1TB', 'Star White', 'eSIM', 242600, 252200, true);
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
  IF mode NOT IN ('--preview','--apply','--rollback') OR (SELECT count(*) FROM feed)<>178 OR
    (SELECT count(*) FROM plan)<>178 OR (SELECT count(DISTINCT id) FROM plan)<>178 OR
    EXISTS (SELECT 1 FROM plan WHERE actual_id<>id OR stock IS DISTINCT FROM available) THEN
    RAISE EXCEPTION 'Каталог или наличие изменились. Повторите сверку.';
  END IF;
  IF NOT EXISTS (SELECT FROM plan WHERE actual IS DISTINCT FROM target) THEN RAISE NOTICE 'Повторный запуск. Изменений нет.'; RETURN; END IF;
  IF EXISTS (SELECT FROM plan WHERE actual IS DISTINCT FROM expected) THEN RAISE EXCEPTION 'Старые цены изменились. Операция отменена.'; END IF;
  IF mode='--preview' THEN RAISE NOTICE 'Проверено 178. Изменений 174. Без записи.'; RETURN; END IF;
  UPDATE "ProductVariant" v SET price=p.target,"updatedAt"=CURRENT_TIMESTAMP FROM plan p WHERE v.id=p.id AND v.price IS NOT DISTINCT FROM p.expected AND p.expected IS DISTINCT FROM p.target;
  GET DIAGNOSTICS affected=ROW_COUNT;
  IF affected<>174 OR (SELECT count(*) FROM plan p JOIN "ProductVariant" v ON v.id=p.id WHERE v.price IS NOT DISTINCT FROM p.target AND v."inStock"=p.stock)<>178 THEN
    RAISE EXCEPTION 'Сверка после обновления не прошла. Транзакция отменена.';
  END IF;
  RAISE NOTICE 'Изменено 174 цен. Наличие сохранено.';
END $check$;
COMMIT;
RETAIL_SQL
echo "IJOY RETAIL DB OK $mode"
) </dev/null
