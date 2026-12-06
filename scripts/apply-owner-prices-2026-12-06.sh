#!/usr/bin/env bash
(
set -Eeuo pipefail
trap 'rc=$?; printf "Обновление остановлено на строке %d (код %d).\n" "$LINENO" "$rc" >&2; exit "$rc"' ERR
case "$#:${1:-}" in
    0:) sim_only=off; echo 'Начинаю обновление прайса от 06.12.2026.' ;;
    1:--sim-only) sim_only=on; echo 'Проверяю 52 согласованные конфигурации iPhone по SIM.' ;;
    *) echo 'Допустимый параметр: --sim-only' >&2; exit 2 ;;
esac
cd /opt/ijoy
umask 077
db() { docker compose --env-file .env.docker exec -T postgres "$@"; }
backup_dir=/opt/ijoy/backups/owner-prices
mkdir -p "$backup_dir"
backup=$(mktemp "$backup_dir/2026-12-06.dump.XXXXXXXX")
# Compose attaches stdin even with -T. The dump must never consume the script.
db sh -ec 'exec pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc -t "\"Category\"" -t "\"Product\"" -t "\"ProductVariant\""' < /dev/null > "$backup"
if [[ ! -s "$backup" ]]; then
    echo "Резервная копия пуста: $backup. Обновление цен остановлено." >&2
    exit 1
fi
db pg_restore -l < "$backup" > /dev/null
echo "Резервная копия каталога: $backup"
db sh -ec 'exec psql -X -v ON_ERROR_STOP=1 -v "sim_only=$1" -U "$POSTGRES_USER" -d "$POSTGRES_DB"' sh "$sim_only" <<'PRICE_SQL'
BEGIN ISOLATION LEVEL SERIALIZABLE;
SET LOCAL ijoy.sim_only TO :'sim_only';
SET LOCAL lock_timeout = '8s';
SET LOCAL statement_timeout = '90s';
LOCK TABLE "Product", "ProductVariant" IN SHARE ROW EXCLUSIVE MODE;
CREATE TEMP TABLE price_feed (
    slug text NOT NULL, memory text, color text, region text,
    supplier_sku text, retail integer NOT NULL CHECK (retail > 0),
    action text NOT NULL CHECK (action IN ('match','sim','add','neo')),
    previous_retail integer,
    UNIQUE NULLS NOT DISTINCT (slug, memory, color, region)
) ON COMMIT DROP;
CREATE TEMP TABLE creation_allowed (
    slug text PRIMARY KEY, name text NOT NULL, brand text NOT NULL,
    category text NOT NULL, category_name text NOT NULL, description text NOT NULL
) ON COMMIT DROP;
CREATE TEMP TABLE results (
    variant_id text PRIMARY KEY, retail integer NOT NULL, stock boolean NOT NULL
) ON COMMIT DROP;
CREATE TEMP TABLE observed (id text PRIMARY KEY, price numeric) ON COMMIT DROP;
INSERT INTO price_feed VALUES
  ('apple-20w-adapter-copy', NULL, NULL, NULL, NULL, 2600, 'match', 2600),
  ('airtag-2', '1 шт.', NULL, NULL, 'MFE94', 3900, 'add', NULL),
  ('apple-pencil-usb-c', NULL, 'White', NULL, NULL, 7700, 'match', NULL),
  ('apple-pencil-pro', NULL, 'White', NULL, NULL, 11000, 'match', 11100),
  ('magic-keyboard-ipad-pro-11-m5', NULL, 'Black', NULL, 'MWR23', 27500, 'match', 27700),
  ('airpods-4', NULL, NULL, NULL, NULL, 10100, 'match', 10100),
  ('airpods-pro-3', NULL, NULL, NULL, NULL, 18300, 'match', 18400),
  ('airpods-max-2-2026', NULL, 'Purple', NULL, NULL, 42000, 'match', 41500),
  ('apple-watch-se-3', '44 мм', 'Starlight', 'Sport Band (Starlight) S/M', 'MEHG4', 25600, 'match', 25400),
  ('apple-watch-se-3', '44 мм', 'Starlight', 'Sport Band (Starlight) M/L', 'MEHJ4', 25600, 'match', 25400),
  ('apple-watch-series-11', '46 мм', 'Space Gray', 'Sport Band (Black) S/M', 'MEV04', 33500, 'match', 33300),
  ('apple-watch-series-11', '46 мм', 'Space Gray', 'Sport Band (Black) M/L', 'MEV44', 33600, 'match', 33500),
  ('apple-watch-series-12', '42 мм', 'Black', 'Black Sport Band S/M', 'MJEA4', 33800, 'match', 33900),
  ('apple-watch-series-12', '42 мм', 'Space Gray', 'Navy Blue Sport Band S/M', 'MJE74', 34200, 'match', 34000),
  ('apple-watch-series-12', '42 мм', 'Space Gray', 'Navy Blue Sport Band M/L', 'MJE94', 35800, 'match', 35700),
  ('apple-watch-series-12', '42 мм', 'Light Gold', 'Sand Sport Band S/M', 'MJED4', 34200, 'match', NULL),
  ('apple-watch-series-12', '42 мм', 'Dark Bronze', 'Olive Sport Band S/M', 'MJEF4', 33700, 'match', 33900),
  ('apple-watch-series-12', '46 мм', 'Black', 'Black Sport Band S/M', 'MJEK4', 38500, 'add', 39000),
  ('apple-watch-series-12', '46 мм', 'Black', 'Black Sport Band M/L', 'MJEL4', 37600, 'match', 37500),
  ('apple-watch-series-12', '46 мм', 'Space Gray', 'Navy Blue Sport Band S/M', 'MJEH4', 39400, 'add', 38800),
  ('apple-watch-series-12', '46 мм', 'Space Gray', 'Navy Blue Sport Band M/L', 'MJEJ4', 38100, 'match', 38100),
  ('apple-watch-series-12', '46 мм', 'Light Gold', 'Sand Sport Band M/L', 'MJEP4', 38200, 'match', 38400),
  ('apple-watch-series-12', '46 мм', 'Dark Bronze', 'Olive Sport Band S/M', 'MJEQ4', 39400, 'match', 39200),
  ('apple-watch-series-12', '46 мм', 'Dark Bronze', 'Olive Sport Band M/L', 'MJEU4', 38000, 'match', 37900),
  ('apple-watch-series-12', '42 мм', 'Pearl White', 'Sand Sport Band S/M', 'MJGW4', 101700, 'match', NULL),
  ('ipad-a16', '128GB', 'Pink', 'Wi‑Fi', 'MD4E4', 43400, 'match', 42800),
  ('ipad-a16', '128GB', 'Yellow', 'Wi‑Fi', 'MD4D4', 42200, 'match', 42500),
  ('ipad-a16', '256GB', 'Blue', 'Wi‑Fi', 'MD4H4', 51400, 'match', NULL),
  ('ipad-a16', '256GB', 'Yellow', 'Wi‑Fi', 'MD4J4', 51200, 'match', NULL),
  ('ipad-pro-11-m5', '256GB', 'Space Black', 'Wi‑Fi · Стандартное стекло', 'MDWK4', 102400, 'match', 102200),
  ('macbook-neo-13', '8GB / 256GB SSD', 'Silver', NULL, 'MHFA4', 68700, 'neo', NULL),
  ('macbook-neo-13', '8GB / 256GB SSD', 'Blush', NULL, 'MHFH4', 68200, 'neo', NULL),
  ('macbook-neo-13', '8GB / 256GB SSD', 'Citrus', NULL, 'MHFD4', 65700, 'neo', 66200),
  ('macbook-neo-13', '8GB / 256GB SSD', 'Indigo', NULL, 'MHFF4', 66000, 'neo', 64600),
  ('macbook-neo-13', '8GB / 512GB SSD', 'Blush', NULL, 'MHFJ4', 78200, 'neo', 77700),
  ('macbook-air-13-m5', '16GB / 512GB SSD', 'Midnight', NULL, 'MDHE4', 107200, 'match', 106700),
  ('macbook-air-13-m5', '16GB / 512GB SSD', 'Silver', NULL, 'MDH74', 110700, 'match', NULL),
  ('macbook-air-13-m5', '16GB / 512GB SSD', 'Starlight', NULL, 'MDHA4', 108200, 'match', 105000),
  ('macbook-air-13-m5', '16GB / 512GB SSD', 'Sky Blue', NULL, 'MDHH4', 107200, 'match', 106700),
  ('macbook-air-13-m5', '24GB / 1TB SSD', 'Midnight', NULL, 'MDHG4', 151700, 'add', NULL),
  ('macbook-air-13-m5', '24GB / 1TB SSD', 'Starlight', NULL, 'MDHD4', 153700, 'add', NULL),
  ('macbook-air-15-m5', '16GB / 512GB SSD', 'Midnight', NULL, 'MDVH4', 124700, 'match', 124700),
  ('macbook-air-15-m5', '16GB / 512GB SSD', 'Silver', NULL, 'MDV94', 131200, 'match', 131700),
  ('macbook-air-15-m5', '16GB / 512GB SSD', 'Starlight', NULL, 'MDVD4', 125200, 'match', 124400),
  ('macbook-air-15-m5', '16GB / 512GB SSD', 'Sky Blue', NULL, 'MDVQ4', 124200, 'match', 123700),
  ('macbook-air-15-m5', '16GB / 1TB SSD', 'Midnight', NULL, 'MDVK4', 153200, 'match', NULL),
  ('macbook-air-15-m5', '16GB / 1TB SSD', 'Silver', NULL, 'MDVA4', 155200, 'match', NULL),
  ('macbook-air-15-m5', '16GB / 1TB SSD', 'Starlight', NULL, 'MDVE4', 151700, 'match', 151200),
  ('macbook-air-15-m5', '16GB / 1TB SSD', 'Sky Blue', NULL, 'MDVT4', 150700, 'match', 150200),
  ('macbook-air-15-m5', '24GB / 1TB SSD', 'Starlight', NULL, 'MDVF4', 170200, 'add', 170200),
  ('macbook-air-15-m5', '24GB / 1TB SSD', 'Sky Blue', NULL, 'MDVU4', 174700, 'add', NULL),
  ('mac-studio-m4-max', '36GB / 512GB SSD', 'Silver', 'M4 Max · 14 CPU / 32 GPU', 'MU963', 216200, 'add', NULL),
  ('samsung-galaxy-z-flip8', '12/256GB', 'Graphite', NULL, NULL, 78200, 'match', NULL),
  ('samsung-galaxy-tab-a11', '64GB', 'Gray', 'Wi‑Fi', NULL, 17000, 'match', NULL),
  ('samsung-galaxy-tab-s10-fe', '256GB', 'Gray', 'Wi‑Fi', NULL, 56900, 'match', NULL),
  ('samsung-galaxy-tab-s10-fe', '256GB', 'Silver', 'Wi‑Fi', NULL, 56900, 'match', NULL),
  ('samsung-galaxy-tab-s10-fe', '256GB', 'Blue', 'Wi‑Fi + 5G', NULL, 62200, 'match', NULL),
  ('fujifilm-instax-mini-41', NULL, 'Black', NULL, NULL, 19200, 'add', NULL),
  ('fujifilm-instax-mini-9', NULL, 'Cobalt Blue', NULL, NULL, 14200, 'add', NULL),
  ('instax-square-20', '20 кадров', NULL, NULL, NULL, 6200, 'add', NULL),
  ('google-fitbit-air', NULL, 'Lavender', 'Стандартная версия', NULL, 11700, 'match', 11700),
  ('yandex-station-street', NULL, 'Зеленый', NULL, NULL, 9700, 'add', NULL),
  ('yandex-station-street', NULL, 'Оранжевый', NULL, NULL, 9700, 'add', NULL),
  ('yandex-station-street', NULL, 'Фиолетовый', NULL, NULL, 9700, 'add', NULL),
  ('yandex-station-max', NULL, 'Green', NULL, NULL, 31200, 'add', 31200),
  ('iphone-14', '512GB', 'Blue', 'SIM+eSIM', NULL, 59500, 'match', 59200),
  ('iphone-15', '128GB', 'Black', 'SIM+eSIM', NULL, 57600, 'match', 57700),
  ('iphone-15', '128GB', 'Blue', 'SIM+eSIM', NULL, 57200, 'match', 57100),
  ('iphone-15', '256GB', 'Black', 'SIM+eSIM', NULL, 65200, 'match', 65400),
  ('iphone-15', '256GB', 'Blue', 'SIM+eSIM', NULL, 66000, 'match', 65800),
  ('iphone-16e', '128GB', 'Black', 'eSIM', NULL, 47700, 'match', 47900),
  ('iphone-16e', '256GB', 'White', '2 SIM', NULL, 51800, 'match', 52000),
  ('iphone-16e', '256GB', 'White', 'SIM+eSIM', NULL, 55700, 'match', 55700),
  ('iphone-16', '128GB', 'Black', 'SIM+eSIM', NULL, 66000, 'match', 65700),
  ('iphone-16', '128GB', 'White', 'SIM+eSIM', NULL, 66000, 'match', 65600),
  ('iphone-16', '128GB', 'Pink', 'SIM+eSIM', NULL, 66400, 'match', 66200),
  ('iphone-16', '128GB', 'Teal', 'SIM+eSIM', NULL, 65900, 'match', 65500),
  ('iphone-16', '128GB', 'Ultramarine', 'SIM+eSIM', NULL, 66200, 'match', 65900),
  ('iphone-16-plus', '128GB', 'White', 'SIM+eSIM', NULL, 71100, 'match', 71300),
  ('iphone-16-plus', '128GB', 'Pink', 'SIM+eSIM', NULL, 73400, 'match', 73600),
  ('iphone-16-plus', '128GB', 'Ultramarine', 'SIM+eSIM', NULL, 71100, 'match', 71200),
  ('iphone-16-plus', '256GB', 'Black', 'SIM+eSIM', NULL, 76400, 'match', 76200),
  ('iphone-16-plus', '256GB', 'White', 'SIM+eSIM', NULL, 78000, 'match', 78000),
  ('iphone-16-plus', '256GB', 'Teal', 'SIM+eSIM', NULL, 77400, 'match', 77700),
  ('iphone-16-plus', '512GB', 'Black', 'eSIM', NULL, 80100, 'match', 80000),
  ('iphone-16-plus', '512GB', 'White', 'SIM+eSIM', NULL, 90300, 'match', 90200),
  ('iphone-16-plus', '512GB', 'Ultramarine', 'SIM+eSIM', NULL, 90300, 'match', 90200),
  ('iphone-16-pro', '128GB', 'White Titanium', '2 SIM', NULL, 86900, 'match', 87200),
  ('iphone-16-pro', '128GB', 'Desert Titanium', '2 SIM', NULL, 91100, 'match', 91400),
  ('iphone-16-pro-max', '256GB', 'White Titanium', 'eSIM', NULL, 96900, 'match', 96700),
  ('iphone-16-pro-max', '256GB', 'Desert Titanium', 'SIM+eSIM', NULL, 97900, 'match', 97300),
  ('iphone-16-pro-max', '512GB', 'Black Titanium', 'eSIM', NULL, 111600, 'match', 111400),
  ('iphone-16-pro-max', '512GB', 'Natural Titanium', 'eSIM', NULL, 108200, 'match', 107700),
  ('iphone-air', '256GB', 'Blue', 'eSIM', NULL, 74900, 'match', 74600),
  ('iphone-air', '256GB', 'Gold', 'eSIM', NULL, 77800, 'match', 77700),
  ('iphone-air', '512GB', 'Gold', 'eSIM', NULL, 85200, 'match', 85200),
  ('iphone-air', '1TB', 'Blue', 'eSIM', NULL, 88100, 'match', 88300),
  ('iphone-17e', '256GB', 'White', 'SIM+eSIM', NULL, 67400, 'match', 66700),
  ('iphone-17e', '256GB', 'Pink', 'SIM+eSIM', NULL, 66400, 'match', 65600),
  ('iphone-17', '256GB', 'Black', 'SIM+eSIM', NULL, 78100, 'match', 78700),
  ('iphone-17', '256GB', 'White', 'SIM+eSIM', NULL, 78200, 'match', 78900),
  ('iphone-17', '256GB', 'Mist Blue', 'SIM+eSIM', NULL, 78500, 'match', 78800),
  ('iphone-17', '256GB', 'Lavender', 'SIM+eSIM', NULL, 78200, 'match', 78600),
  ('iphone-17', '256GB', 'Sage', 'SIM+eSIM', NULL, 78400, 'match', 78700),
  ('iphone-17', '512GB', 'Sage', 'eSIM', NULL, 92200, 'match', 92200),
  ('iphone-17', '512GB', 'Sage', 'SIM+eSIM', NULL, 97000, 'match', 94500),
  ('iphone-17-pro', '256GB', 'Silver', 'eSIM', NULL, 101700, 'match', 102700),
  ('iphone-17-pro', '256GB', 'Silver', 'SIM+eSIM', NULL, 106900, 'match', 106600),
  ('iphone-17-pro', '256GB', 'Deep Blue', 'eSIM', NULL, 99700, 'match', 99900),
  ('iphone-17-pro', '256GB', 'Deep Blue', 'SIM+eSIM', NULL, 104300, 'match', 103500),
  ('iphone-17-pro', '256GB', 'Cosmic Orange', 'eSIM', NULL, 96700, 'match', 97200),
  ('iphone-17-pro', '256GB', 'Cosmic Orange', 'SIM+eSIM', NULL, 98300, 'match', 98200),
  ('iphone-17-pro', '512GB', 'Silver', 'eSIM', NULL, 115400, 'match', 116200),
  ('iphone-17-pro', '512GB', 'Deep Blue', 'eSIM', NULL, 117400, 'match', 116200),
  ('iphone-17-pro', '512GB', 'Cosmic Orange', 'eSIM', NULL, 114600, 'match', 114800),
  ('iphone-17-pro', '512GB', 'Cosmic Orange', 'SIM+eSIM', NULL, 118500, 'match', 118600),
  ('iphone-17-pro', '1TB', 'Silver', 'eSIM', NULL, 142900, 'match', NULL),
  ('iphone-17-pro', '1TB', 'Deep Blue', 'eSIM', NULL, 129900, 'match', 130400),
  ('iphone-17-pro', '1TB', 'Cosmic Orange', 'eSIM', NULL, 123700, 'match', 123400),
  ('iphone-17-pro', '1TB', 'Cosmic Orange', 'SIM+eSIM', NULL, 134900, 'match', 135000),
  ('iphone-17-pro-max', '256GB', 'Silver', 'eSIM', NULL, 107900, 'match', 107600),
  ('iphone-17-pro-max', '256GB', 'Silver', 'SIM+eSIM', NULL, 113900, 'match', 114200),
  ('iphone-17-pro-max', '256GB', 'Deep Blue', 'eSIM', NULL, 102400, 'match', 102600),
  ('iphone-17-pro-max', '256GB', 'Deep Blue', 'SIM+eSIM', NULL, 109000, 'match', 108400),
  ('iphone-17-pro-max', '256GB', 'Cosmic Orange', 'eSIM', NULL, 98600, 'match', 99500),
  ('iphone-17-pro-max', '256GB', 'Cosmic Orange', 'SIM+eSIM', NULL, 104900, 'match', 105200),
  ('iphone-17-pro-max', '512GB', 'Silver', 'SIM+eSIM', NULL, 143000, 'match', 141700),
  ('iphone-17-pro-max', '512GB', 'Deep Blue', 'eSIM', NULL, 121700, 'match', 122400),
  ('iphone-17-pro-max', '512GB', 'Deep Blue', 'SIM+eSIM', NULL, 134200, 'match', 135200),
  ('iphone-17-pro-max', '512GB', 'Cosmic Orange', 'eSIM', NULL, 118000, 'match', 119500),
  ('iphone-17-pro-max', '512GB', 'Cosmic Orange', 'SIM+eSIM', NULL, 127300, 'match', 127100),
  ('iphone-17-pro-max', '1TB', 'Silver', 'SIM+eSIM', NULL, 161400, 'match', 162000),
  ('iphone-17-pro-max', '1TB', 'Deep Blue', 'eSIM', NULL, 138700, 'match', 138400),
  ('iphone-17-pro-max', '1TB', 'Deep Blue', 'SIM+eSIM', NULL, 160200, 'match', 161500),
  ('iphone-17-pro-max', '1TB', 'Cosmic Orange', 'eSIM', NULL, 134900, 'match', 135400),
  ('iphone-17-pro-max', '1TB', 'Cosmic Orange', 'SIM+eSIM', NULL, 156700, 'match', 156900),
  ('iphone-17-pro-max', '2TB', 'Silver', 'eSIM', NULL, 158900, 'match', 159200),
  ('iphone-17-pro-max', '2TB', 'Deep Blue', 'eSIM', NULL, 143900, 'match', 143700),
  ('iphone-17-pro-max', '2TB', 'Deep Blue', 'SIM+eSIM', NULL, 173000, 'match', 173200),
  ('iphone-17-pro-max', '2TB', 'Cosmic Orange', 'eSIM', NULL, 140200, 'match', 140500),
  ('iphone-17-pro-max', '2TB', 'Cosmic Orange', 'SIM+eSIM', NULL, 162700, 'match', 162700),
  ('iphone-18-pro', '256GB', 'Black', 'eSIM', NULL, 113400, 'sim', 113700),
  ('iphone-18-pro', '256GB', 'Black', 'SIM+eSIM', NULL, 124200, 'sim', 125200),
  ('iphone-18-pro', '256GB', 'Silver', 'eSIM', NULL, 113200, 'sim', 113700),
  ('iphone-18-pro', '256GB', 'Glacier', 'eSIM', NULL, 113100, 'sim', 113700),
  ('iphone-18-pro', '256GB', 'Glacier', 'SIM+eSIM', NULL, 120200, 'sim', 121100),
  ('iphone-18-pro', '256GB', 'Burgundy', 'eSIM', NULL, 116700, 'sim', 117200),
  ('iphone-18-pro', '256GB', 'Burgundy', 'SIM+eSIM', NULL, 121400, 'sim', 122200),
  ('iphone-18-pro', '512GB', 'Black', 'eSIM', NULL, 134000, 'sim', 135400),
  ('iphone-18-pro', '512GB', 'Black', 'SIM+eSIM', NULL, 143000, 'sim', 143600),
  ('iphone-18-pro', '512GB', 'Silver', 'eSIM', NULL, 139700, 'sim', 141200),
  ('iphone-18-pro', '512GB', 'Silver', 'SIM+eSIM', NULL, 145000, 'sim', 146000),
  ('iphone-18-pro', '512GB', 'Glacier', 'eSIM', NULL, 132400, 'sim', 133400),
  ('iphone-18-pro', '512GB', 'Glacier', 'SIM+eSIM', NULL, 144700, 'sim', 146100),
  ('iphone-18-pro', '512GB', 'Burgundy', 'eSIM', NULL, 134400, 'sim', 136200),
  ('iphone-18-pro', '512GB', 'Burgundy', 'SIM+eSIM', NULL, 148700, 'sim', 149200),
  ('iphone-18-pro', '1TB', 'Black', 'SIM+eSIM', NULL, 176900, 'sim', 177800),
  ('iphone-18-pro', '1TB', 'Silver', 'SIM+eSIM', NULL, 179900, 'sim', 183000),
  ('iphone-18-pro', '2TB', 'Black', 'eSIM', NULL, 212200, 'sim', NULL),
  ('iphone-18-pro', '2TB', 'Silver', 'eSIM', NULL, 212200, 'sim', NULL),
  ('iphone-18-pro', '2TB', 'Glacier', 'eSIM', NULL, 212200, 'sim', NULL),
  ('iphone-18-pro-max', '256GB', 'Black', 'eSIM', NULL, 120900, 'sim', 120400),
  ('iphone-18-pro-max', '256GB', 'Black', 'SIM+eSIM', NULL, 128100, 'sim', 128200),
  ('iphone-18-pro-max', '256GB', 'Silver', 'eSIM', NULL, 120500, 'sim', 120700),
  ('iphone-18-pro-max', '256GB', 'Silver', 'SIM+eSIM', NULL, 130200, 'sim', 128200),
  ('iphone-18-pro-max', '256GB', 'Glacier', 'eSIM', NULL, 120700, 'sim', 120400),
  ('iphone-18-pro-max', '256GB', 'Glacier', 'SIM+eSIM', NULL, 130700, 'sim', 131700),
  ('iphone-18-pro-max', '256GB', 'Burgundy', 'eSIM', NULL, 123700, 'sim', 123700),
  ('iphone-18-pro-max', '256GB', 'Burgundy', 'SIM+eSIM', NULL, 131200, 'sim', 133200),
  ('iphone-18-pro-max', '512GB', 'Black', 'eSIM', NULL, 138400, 'sim', 138700),
  ('iphone-18-pro-max', '512GB', 'Silver', 'eSIM', NULL, 139200, 'sim', NULL),
  ('iphone-18-pro-max', '512GB', 'Silver', 'SIM+eSIM', NULL, 152200, 'sim', 154200),
  ('iphone-18-pro-max', '512GB', 'Glacier', 'eSIM', NULL, 138400, 'sim', 138900),
  ('iphone-18-pro-max', '512GB', 'Glacier', 'SIM+eSIM', NULL, 152500, 'sim', 152200),
  ('iphone-18-pro-max', '512GB', 'Burgundy', 'eSIM', NULL, 139200, 'sim', 140700),
  ('iphone-18-pro-max', '512GB', 'Burgundy', 'SIM+eSIM', NULL, 156700, 'sim', 153800),
  ('iphone-18-pro-max', '1TB', 'Black', 'eSIM', NULL, 177700, 'sim', NULL),
  ('iphone-18-pro-max', '1TB', 'Black', 'SIM+eSIM', NULL, 190200, 'sim', 193200),
  ('iphone-18-pro-max', '1TB', 'Silver', 'SIM+eSIM', NULL, 189900, 'sim', 193000),
  ('iphone-18-pro-max', '1TB', 'Glacier', 'eSIM', NULL, 182200, 'sim', NULL),
  ('iphone-18-pro-max', '1TB', 'Glacier', 'SIM+eSIM', NULL, 192800, 'sim', 194400),
  ('iphone-18-pro-max', '1TB', 'Burgundy', 'eSIM', NULL, 178100, 'sim', 179200),
  ('iphone-18-pro-max', '2TB', 'Black', 'eSIM', NULL, 224400, 'sim', 226200),
  ('iphone-18-pro-max', '2TB', 'Black', 'SIM+eSIM', NULL, 244200, 'sim', NULL),
  ('iphone-18-pro-max', '2TB', 'Silver', 'SIM+eSIM', NULL, 253200, 'sim', 249700),
  ('iphone-18-pro-max', '2TB', 'Glacier', 'SIM+eSIM', NULL, 244400, 'sim', NULL),
  ('iphone-18-pro-max', '2TB', 'Burgundy', 'SIM+eSIM', NULL, 248400, 'sim', 249200),
  ('iphone-duo', '256GB', 'Night Sky', 'eSIM', NULL, 192200, 'sim', NULL),
  ('iphone-duo', '256GB', 'Star White', 'eSIM', NULL, 193200, 'sim', NULL),
  ('iphone-duo', '512GB', 'Night Sky', 'eSIM', NULL, 215200, 'sim', NULL),
  ('iphone-duo', '512GB', 'Star White', 'eSIM', NULL, 216200, 'sim', NULL),
  ('iphone-duo', '1TB', 'Night Sky', 'eSIM', NULL, 269200, 'sim', NULL),
  ('iphone-duo', '1TB', 'Star White', 'eSIM', NULL, 265200, 'sim', NULL);

INSERT INTO creation_allowed VALUES
  ('airtag-2', 'Apple AirTag (2-го поколения), 1 шт.', 'Apple', 'aksessuary', 'Аксессуары', 'Одна поисковая метка Apple AirTag второго поколения. Артикул MFE94.'),
  ('mac-studio-m4-max', 'Mac Studio с M4 Max', 'Apple', 'nastolnye-kompyutery', 'Настольные компьютеры', 'Настольный компьютер с M4 Max, 14-ядерным CPU и 32-ядерным GPU. Объединённая память 36 ГБ, SSD 512 ГБ. Цвет Silver, артикул MU963.'),
  ('fujifilm-instax-mini-9', 'Fujifilm Instax mini 9', 'Fujifilm', 'ekshn-kamery', 'Экшн-камеры', 'Камера моментальной печати для плёнки формата instax mini. Цвет Cobalt Blue.'),
  ('instax-square-20', 'Фотоплёнка Fujifilm instax SQUARE, 20 кадров', 'Fujifilm', 'aksessuary', 'Аксессуары', 'Картриджи для камер формата instax SQUARE. В упаковке 20 кадров.'),
  ('yandex-station-street', 'Яндекс Станция Стрит', 'Яндекс', 'umnye-kolonki', 'Умные колонки', 'Портативная колонка Яндекса. Доступные цвета — зелёный, оранжевый и фиолетовый.'),
  ('yandex-station-max', 'Яндекс Станция Макс', 'Яндекс', 'umnye-kolonki', 'Умные колонки', 'Зелёная Яндекс Станция Макс с Алисой.'),
  ('fujifilm-instax-mini-41', 'Fujifilm Instax mini 41', 'Fujifilm', 'ekshn-kamery', 'Экшн-камеры', 'Камера моментальной печати для плёнки формата instax mini. Цвет корпуса Black.');

INSERT INTO observed VALUES
  ('cmufraeim00070uqlkgexzxap', 1000),
  ('cmtp20v8o00030unrhrohiec6', 8100),
  ('cmtp20v9900050unrm430i49y', 11000),
  ('cmtrsn4a200020vnymnykt3e2', 39350),
  ('cmt8opkqj00a00up9kmvh3ufc', 9400),
  ('cmt8opkr600a60up9h7url4wy', 17300),
  ('cmt8opkrn00ab0up954oz5qgp', 39400),
  ('cmtp0rpvz000t0uo50ev6vuu1', NULL),
  ('cmtp0rpw0000u0uo5elv2129f', NULL),
  ('cmtp0rpup000g0uo5q3ai638w', NULL),
  ('cmt8opksr00az0up9hanjwn63', 30800),
  ('cmubqbwh5000j0uqgsgjxnctr', NULL),
  ('cmubqbwh5000l0uqg2t80bnea', NULL),
  ('cmvqu3s4x00001smxqx3lchs6', NULL),
  ('cmvqu3u2d00002kmxncvixom1', NULL),
  ('cmubqbwh5000f0uqg6d24ahhz', NULL),
  ('cmubqbwh5000k0uqga2i72jkc', NULL),
  ('cmubqbwh5000m0uqgbfvntwhd', NULL),
  ('cmvqu3u3300022kmxavr316cr', NULL),
  ('cmvqu3u3700032kmxtu3fo42o', NULL),
  ('cmubqbwh5000g0uqgk2wute0p', NULL),
  ('cmubqbwh3000d0uqg4pm0y5le', NULL),
  ('cmtip59kk00ac0umoovnr487v', NULL),
  ('cmtip59kk00ad0umot39n4osu', NULL),
  ('cmtip59kk00af0umoe612rpay', NULL),
  ('cmtip59kk00ah0umo3vv1gzuo', NULL),
  ('cmt8opkud00c00up9esqem431', 96000),
  ('cmtip59b7003v0umo2k6avaed', NULL),
  ('cmtip59b7003w0umo5y07uorl', NULL),
  ('cmtip59b7003x0umojyxxkjcu', NULL),
  ('cmtip59b7003y0umo3mr2omn1', NULL),
  ('cmtip59b700400umo6i0nrqu7', NULL),
  ('cmtip59ld00b80umowv4uaxhn', NULL),
  ('cmtip59ld00b60umoo9d9tq5l', NULL),
  ('cmtip59ld00b70umops03ma4x', NULL),
  ('cmtip59ld00b50umodhjpv5sw', NULL),
  ('cmtip59lo00bx0umo25ob8w74', NULL),
  ('cmtip59lo00bv0umowschtpyf', NULL),
  ('cmtip59lo00bw0umo5xsj10ex', NULL),
  ('cmtip59lo00bu0umoiohwmqkz', NULL),
  ('cmtip59lo00c10umo7pznav3r', NULL),
  ('cmtip59lo00bz0umosiqwl6h6', NULL),
  ('cmtip59lo00c00umofbgqkzg9', NULL),
  ('cmtip59lo00by0umozyy5nia2', NULL),
  ('cmtip59ep006k0umo4v7kkfz5', NULL),
  ('cmtu7c53p00230uqh1p2xxe6z', NULL),
  ('cmtu7c51t001i0uqhoakf6m4h', NULL),
  ('cmtu7c51x001k0uqhesdl5fd7', NULL),
  ('cmtu7c522001n0uqh3ultjfoj', NULL),
  ('cmtru3ogm002y0ule5s977eex', 11500),
  ('cmt8opk9l000n0up9sx8fdfqt', 52200),
  ('cmt8opkar000t0up9zvwvj8ab', 52900),
  ('cmt8opkar000u0up9cont7rhy', 51200),
  ('cmt8opkar000v0up9sm55q1zq', 61300),
  ('cmt8opkar000w0up97v6mbdi2', 62600),
  ('cmt8opkdt001c0up9kze4deo6', 43900),
  ('cmt8opkdt001n0up9xijlu651', 46000),
  ('cmt8opkdt001m0up9m4qem16i', NULL),
  ('cmt8opkeh001q0up9riv5hrsl', 60400),
  ('cmt8opkeh001w0up9pkjt13of', 61100),
  ('cmt8opkeh001u0up9sqzz0720', 62600),
  ('cmt8opkeh001y0up90mwds3fn', 60800),
  ('cmt8opkeh001s0up95mk0j91d', 61400),
  ('cmt8opkfr002s0up9758uzq2s', 65600),
  ('cmt8opkfr002m0up9nsw1b9fh', 66000),
  ('cmt8opkfr002q0up913jsc4s1', 65600),
  ('cmt8opkfr002u0up9incj2h7n', NULL),
  ('cmt8opkfr00320up9ojljnkah', 76800),
  ('cmt8opkfr002y0up9l9jo1411', 76600),
  ('cmt8opkfr00350up9en20q6fo', 75000),
  ('cmt8opkfr003c0up9aw8lpriw', NULL),
  ('cmt8opkfr003a0up9hae0il8m', 89400),
  ('cmt8opkgw003j0up9wjch6oop', 78400),
  ('cmt8opkgw003f0up9ewb8nicp', 84600),
  ('cmt8opkht00400up9rw0k1v8t', 95200),
  ('cmt8opkht00430up9k8nr5kqb', 94400),
  ('cmt8opkht004c0up9qi9uobem', 105800),
  ('cmt8opkht00460up925e9wi8s', 105500),
  ('cmt8opkjv005m0up9onnluppl', 69800),
  ('cmt8opkjv005o0up91o7wri9l', 72000),
  ('cmt8opkjv005s0up9nvjsa8bf', 77500),
  ('cmt8opkjv005u0up9xhqv2tdb', 82800),
  ('cmt8opkii004p0up9szrpgvkx', 54900),
  ('cmt8opkii004r0up99w2yjq3o', 54700),
  ('cmt8opkj400500up9r5yqcdlg', 73500),
  ('cmt8opkj400540up94xoz4y1v', 73200),
  ('cmt8opkj400520up9pzljtcvs', 73200),
  ('cmt8opkj400560up94y3dgids', 73900),
  ('cmt8opkj400580up9fippd8xa', 73600),
  ('cmt8opkj5005j0up9g51pwe0h', 89000),
  ('cmt8opkj5005i0up9rim8aknu', 90200),
  ('cmt8opkkd00620up9te9z31q8', 95900),
  ('cmt8opkkd00630up91lf54d6l', 99700),
  ('cmt8opkkd005y0up962afk5hd', 96100),
  ('cmt8opkkd005z0up99a5p2yzf', 98500),
  ('cmt8opkkd00600up9wncpoclt', 93800),
  ('cmt8opkkd00610up90mx4p3op', 97200),
  ('cmt8opkkd00680up9z1x78q0t', 111000),
  ('cmt8opkkd00640up93e2bd8gl', 114300),
  ('cmt8opkkd00660up9w84sghrh', 110200),
  ('cmt8opkkd00670up9u46dmukh', 116800),
  ('cmt8opkkd006e0up9c6p83x7q', 127700),
  ('cmt8opkkd006a0up9nuxbook2', 122900),
  ('cmt8opkkd006c0up91al7dcp7', 122200),
  ('cmt8opkkd006d0up92xix2w3e', 129900),
  ('cmt8opkku006l0up923vspar5', 102900),
  ('cmt8opkku006m0up9nfz5df97', 110400),
  ('cmt8opkku006h0up9ygyay25o', 102200),
  ('cmt8opkku006i0up9vs1gh34d', 109800),
  ('cmt8opkku006j0up987bbmtnb', 102400),
  ('cmt8opkku006k0up9fdw4o2tg', 108400),
  ('cmt8opkku006s0up9zze6aezi', 130300),
  ('cmt8opkku006n0up9eidxbjrr', 119200),
  ('cmt8opkku006o0up9914o3cnh', 128200),
  ('cmt8opkku006p0up9ordfxx57', 118800),
  ('cmt8opkku006q0up9hdwscttz', 127800),
  ('cmt8opkku006y0up98fv6xgn1', 147700),
  ('cmt8opkku006t0up9grrptjga', 134600),
  ('cmt8opkku006u0up99i1841t0', 145500),
  ('cmt8opkku006v0up9fxusm5gf', 133900),
  ('cmt8opkku006w0up9vh5cynqc', 150000),
  ('cmt8opkku00730up9qoxlkfrq', NULL),
  ('cmt8opkku006z0up97r0h63we', 151300),
  ('cmt8opkku00700up9fmepz72f', 170900),
  ('cmt8opkku00710up9ea87vrvl', 148000),
  ('cmt8opkku00720up90ebo6qit', 168500);
DELETE FROM price_feed WHERE current_setting('ijoy.sim_only') = 'on' AND action <> 'sim';
DO $apply$
DECLARE
    f price_feed%ROWTYPE;
    allowed creation_allowed%ROWTYPE;
    p "Product"%ROWTYPE;
    v "ProductVariant"%ROWTYPE;
    candidate_ids text[];
    generic_ids text[];
    cat_id text;
    wanted_stock boolean;
    changed integer := 0;
BEGIN
    FOR f IN SELECT * FROM price_feed ORDER BY slug, memory, color, region LOOP
        SELECT * INTO p FROM "Product" WHERE slug = f.slug;
        IF NOT FOUND THEN
            SELECT * INTO allowed FROM creation_allowed WHERE slug = f.slug;
            IF NOT FOUND THEN
                RAISE NOTICE 'Пропуск, карточка отсутствует: % / % / % / %', f.slug, f.memory, f.color, f.region;
                CONTINUE;
            END IF;
            IF EXISTS (SELECT 1 FROM "Product" WHERE lower(name) IN (lower(allowed.name), lower('Apple ' || allowed.name))) THEN
                RAISE NOTICE 'Пропуск, похожее название под другим адресом: %', allowed.name;
                CONTINUE;
            END IF;
            SELECT id INTO cat_id FROM "Category" WHERE slug = allowed.category;
            IF NOT FOUND THEN
                INSERT INTO "Category" (id, name, slug, "updatedAt")
                VALUES (gen_random_uuid()::text, allowed.category_name, allowed.category, now())
                RETURNING id INTO cat_id;
            END IF;
            INSERT INTO "Product" (id, slug, name, brand, description, status, "categoryId", "updatedAt")
            VALUES (gen_random_uuid()::text, f.slug, allowed.name, allowed.brand, allowed.description, 'PUBLISHED', cat_id, now())
            RETURNING * INTO p;
            IF f.slug = 'yandex-station-max' THEN
                UPDATE "Product" SET images = ARRAY['/catalog/product-photos/owner-price-2026-10-27/yandex-max-green.png']
                WHERE id = p.id;
            END IF;
        END IF;
        IF p.status <> 'PUBLISHED' THEN
            RAISE NOTICE 'Пропуск, карточка не опубликована: %', f.slug;
            CONTINUE;
        END IF;
        SELECT array_agg(id) INTO candidate_ids FROM "ProductVariant"
        WHERE "productId" = p.id AND color IS NOT DISTINCT FROM f.color
          AND CASE WHEN f.action = 'neo' THEN
                (upper(sku) = f.supplier_sku OR upper(sku) ~ ('^' || f.supplier_sku || '[A-Z]{1,3}/A$')
                 OR upper(coalesce("rawLabel", '')) ~ ('\m' || f.supplier_sku || '\M'))
                AND memory IN (f.memory, split_part(replace(f.memory, ' SSD', ''), ' / ', 2))
              WHEN f.action = 'add' AND f.slug IN ('macbook-air-13-m5', 'macbook-air-15-m5') THEN
                memory = f.memory AND (region IS NULL OR region = 'M5 · 2026')
              ELSE memory IS NOT DISTINCT FROM f.memory AND region IS NOT DISTINCT FROM f.region END;
        IF candidate_ids IS NULL AND f.action = 'neo' AND concat_ws(' ', p.description, p.specs->>'Процессор', p.specs->>'Чип') ~* '\mA18\s+Pro\M' THEN
            SELECT array_agg(id) INTO candidate_ids FROM "ProductVariant"
            WHERE "productId" = p.id AND memory = f.memory AND color = f.color AND (region IS NULL OR region = 'A18 Pro · 2026');
        END IF;
        IF cardinality(candidate_ids) > 1 THEN
            RAISE EXCEPTION 'Дубли для % / % / % / %. Транзакция отменена.', f.slug, f.memory, f.color, f.region;
        ELSIF candidate_ids IS NOT NULL THEN
            SELECT * INTO STRICT v FROM "ProductVariant" WHERE id = candidate_ids[1];
            IF f.supplier_sku IS NOT NULL AND upper(coalesce(v.sku,'')) ~ '^M[A-Z0-9]{4}([A-Z]{1,3}/A)?$'
               AND left(upper(v.sku), 5) <> f.supplier_sku THEN
                RAISE NOTICE 'Пропуск, разные артикулы: % и %', v.sku, f.supplier_sku;
                CONTINUE;
            END IF;
        ELSE
            IF f.action NOT IN ('sim','add') THEN
                RAISE NOTICE 'Пропуск, нет точного совпадения: % / % / % / % / %', f.slug, f.memory, f.color, f.region, f.supplier_sku;
                CONTINUE;
            END IF;
            generic_ids := NULL;
            IF f.action = 'sim' THEN
                SELECT array_agg(id) INTO generic_ids FROM "ProductVariant"
                WHERE "productId" = p.id AND memory = f.memory AND color = f.color AND region IS NULL;
            END IF;
            v.id := NULL;
            IF cardinality(generic_ids) = 1 THEN
                -- Only an unused, empty placeholder can acquire a different meaning.
                UPDATE "ProductVariant" AS placeholder SET region = f.region, "updatedAt" = now()
                WHERE placeholder.id = generic_ids[1] AND placeholder.price IS NULL AND NOT placeholder."inStock"
                  AND placeholder.sku IS NULL AND placeholder."rawLabel" IS NULL
                  AND NOT EXISTS (SELECT 1 FROM "OrderItem" WHERE "variantId" = placeholder.id)
                  AND NOT EXISTS (SELECT 1 FROM "PriceImportLine" WHERE "matchedVariantId" = placeholder.id)
                RETURNING placeholder.* INTO v;
            END IF;
            IF v.id IS NULL THEN
                INSERT INTO "ProductVariant" (id, "productId", memory, color, region, sku, "inStock", "updatedAt")
                VALUES (gen_random_uuid()::text, p.id, f.memory, f.color, f.region, f.supplier_sku, false, now())
                RETURNING * INTO v;
            END IF;
        END IF;
        IF EXISTS (SELECT 1 FROM observed o WHERE o.id = v.id AND o.price IS DISTINCT FROM v.price)
           AND (f.previous_retail IS NULL OR v.price IS DISTINCT FROM f.previous_retail)
           AND v.price IS DISTINCT FROM f.retail THEN
            RAISE EXCEPTION 'Цена % менялась после сверки каталога. Обновите снимок перед повтором.', v.id;
        END IF;
        IF f.action IN ('sim','add') AND v.price IS NOT NULL AND v.price IS DISTINCT FROM f.retail
           AND (f.previous_retail IS NULL OR v.price IS DISTINCT FROM f.previous_retail)
           AND NOT EXISTS (SELECT 1 FROM observed o WHERE o.id = v.id) THEN
            RAISE EXCEPTION 'Обнаружена новая цена после сверки каталога: % / % / % / %. Транзакция отменена.', f.slug, f.memory, f.color, f.region;
        END IF;
        wanted_stock := true;
        INSERT INTO results VALUES (v.id, f.retail, wanted_stock);
        IF v.price IS DISTINCT FROM f.retail OR v."inStock" IS DISTINCT FROM wanted_stock THEN
            UPDATE "ProductVariant" SET price = f.retail, "inStock" = wanted_stock, "updatedAt" = now() WHERE id = v.id;
            changed := changed + 1;
        END IF;
    END LOOP;
    IF current_setting('ijoy.sim_only') = 'on' AND (SELECT count(*) FROM results) <> 52 THEN
        RAISE EXCEPTION 'Проверено % из 52 согласованных конфигураций SIM. Изменения отменены.', (SELECT count(*) FROM results);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM results) OR EXISTS (
        SELECT 1 FROM results r LEFT JOIN "ProductVariant" checked ON checked.id = r.variant_id
        WHERE checked.id IS NULL OR checked.price IS DISTINCT FROM r.retail OR checked."inStock" IS DISTINCT FROM r.stock
    ) THEN RAISE EXCEPTION 'Контроль цен не прошёл. Изменения отменены.'; END IF;
    RAISE NOTICE 'Проверено конфигураций: %. Изменено цен или статусов: %. Строк для отдельной сверки: %.',
        (SELECT count(*) FROM results), changed, (SELECT count(*) FROM price_feed) - (SELECT count(*) FROM results);
END
$apply$;
COMMIT;
PRICE_SQL
echo 'Обновлённый прайс от 06.12.2026 применён. Точные цены проверены внутри транзакции.'
)
