bash <<'IJOY_PRICE_RUN'
set -euo pipefail
cd /opt/ijoy
umask 077
db() { docker compose --env-file .env.docker exec -T postgres "$@"; }
backup_dir=/opt/ijoy/backups/owner-prices
mkdir -p "$backup_dir"
backup=$(mktemp "$backup_dir/2026-12-06.dump.XXXXXXXX")
db sh -ec 'exec pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc -t "\"Category\"" -t "\"Product\"" -t "\"ProductVariant\""' > "$backup"
test -s "$backup"
db pg_restore -l < "$backup" > /dev/null
echo "Резервная копия каталога: $backup"
db sh -ec 'exec psql -X -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"' <<'PRICE_SQL'
BEGIN ISOLATION LEVEL SERIALIZABLE;
SET LOCAL lock_timeout = '8s';
SET LOCAL statement_timeout = '90s';
LOCK TABLE "Product", "ProductVariant" IN SHARE ROW EXCLUSIVE MODE;
CREATE TEMP TABLE price_feed (
    slug text NOT NULL, memory text, color text, region text,
    supplier_sku text, retail integer NOT NULL CHECK (retail > 0),
    action text NOT NULL CHECK (action IN ('match','sim','add','neo')),
    UNIQUE NULLS NOT DISTINCT (slug, memory, color, region)
) ON COMMIT DROP;
CREATE TEMP TABLE creation_allowed (
    slug text PRIMARY KEY, name text NOT NULL, brand text NOT NULL,
    category text NOT NULL, category_name text NOT NULL
) ON COMMIT DROP;
CREATE TEMP TABLE results (
    variant_id text PRIMARY KEY, retail integer NOT NULL, stock boolean NOT NULL
) ON COMMIT DROP;
CREATE TEMP TABLE observed (id text PRIMARY KEY, price numeric) ON COMMIT DROP;
INSERT INTO price_feed VALUES
  ('iphone-18-pro', '1TB', 'Silver', 'SIM+eSIM', NULL, 183000, 'sim'),
  ('iphone-18-pro', '1TB', 'Burgundy', 'SIM+eSIM', NULL, 180200, 'sim'),
  ('iphone-18-pro-max', '256GB', 'Black', 'eSIM', NULL, 120400, 'sim'),
  ('iphone-18-pro-max', '256GB', 'Black', 'SIM+eSIM', NULL, 128200, 'sim'),
  ('iphone-18-pro-max', '256GB', 'Silver', 'eSIM', NULL, 120700, 'sim'),
  ('iphone-18-pro-max', '256GB', 'Silver', 'SIM+eSIM', NULL, 128200, 'sim'),
  ('iphone-18-pro-max', '256GB', 'Glacier', 'eSIM', NULL, 120400, 'sim'),
  ('iphone-18-pro-max', '256GB', 'Glacier', 'SIM+eSIM', NULL, 131700, 'sim'),
  ('iphone-18-pro-max', '256GB', 'Burgundy', 'eSIM', NULL, 123700, 'sim'),
  ('iphone-18-pro-max', '256GB', 'Burgundy', 'SIM+eSIM', NULL, 133200, 'sim'),
  ('iphone-18-pro-max', '512GB', 'Black', 'eSIM', NULL, 138700, 'sim'),
  ('iphone-18-pro-max', '512GB', 'Black', 'SIM+eSIM', NULL, 150200, 'sim'),
  ('iphone-18-pro-max', '512GB', 'Silver', 'SIM+eSIM', NULL, 154200, 'sim'),
  ('iphone-18-pro-max', '512GB', 'Glacier', 'eSIM', NULL, 138900, 'sim'),
  ('iphone-18-pro-max', '512GB', 'Glacier', 'SIM+eSIM', NULL, 152200, 'sim'),
  ('iphone-18-pro-max', '512GB', 'Burgundy', 'eSIM', NULL, 140700, 'sim'),
  ('iphone-18-pro-max', '512GB', 'Burgundy', 'SIM+eSIM', NULL, 153800, 'sim'),
  ('iphone-18-pro-max', '1TB', 'Black', 'SIM+eSIM', NULL, 193200, 'sim'),
  ('iphone-18-pro-max', '1TB', 'Silver', 'SIM+eSIM', NULL, 193000, 'sim'),
  ('iphone-18-pro-max', '1TB', 'Glacier', 'SIM+eSIM', NULL, 194400, 'sim'),
  ('iphone-18-pro-max', '1TB', 'Burgundy', 'SIM+eSIM', NULL, 192200, 'sim'),
  ('iphone-18-pro-max', '1TB', 'Burgundy', 'eSIM', NULL, 179200, 'sim'),
  ('iphone-18-pro-max', '2TB', 'Black', 'eSIM', NULL, 226200, 'sim'),
  ('iphone-18-pro-max', '2TB', 'Silver', 'eSIM', NULL, 224200, 'sim'),
  ('iphone-18-pro-max', '2TB', 'Silver', 'SIM+eSIM', NULL, 249700, 'sim'),
  ('iphone-18-pro-max', '2TB', 'Burgundy', 'SIM+eSIM', NULL, 249200, 'sim'),
  ('iphone-17', '512GB', 'Mist Blue', 'eSIM', NULL, 91700, 'match'),
  ('iphone-17', '512GB', 'Mist Blue', 'SIM+eSIM', NULL, 94800, 'match'),
  ('iphone-17', '512GB', 'Lavender', 'eSIM', NULL, 99200, 'match'),
  ('iphone-17', '512GB', 'Sage', 'eSIM', NULL, 92200, 'match'),
  ('iphone-17', '512GB', 'Sage', 'SIM+eSIM', NULL, 94500, 'match'),
  ('iphone-17-pro', '256GB', 'Silver', 'eSIM', NULL, 102700, 'match'),
  ('iphone-17-pro', '256GB', 'Silver', 'SIM+eSIM', NULL, 106600, 'match'),
  ('iphone-17-pro', '256GB', 'Deep Blue', 'eSIM', NULL, 99900, 'match'),
  ('iphone-17-pro', '256GB', 'Deep Blue', 'SIM+eSIM', NULL, 103500, 'match'),
  ('iphone-17-pro', '256GB', 'Cosmic Orange', 'eSIM', NULL, 97200, 'match'),
  ('iphone-17-pro', '256GB', 'Cosmic Orange', 'SIM+eSIM', NULL, 98200, 'match'),
  ('iphone-17-pro', '512GB', 'Silver', 'eSIM', NULL, 116200, 'match'),
  ('iphone-17-pro', '512GB', 'Silver', 'SIM+eSIM', NULL, 139200, 'match'),
  ('iphone-17-pro', '512GB', 'Deep Blue', 'eSIM', NULL, 116200, 'match'),
  ('iphone-17-pro', '512GB', 'Deep Blue', 'SIM+eSIM', NULL, 126400, 'match'),
  ('iphone-17-pro', '512GB', 'Cosmic Orange', 'eSIM', NULL, 114800, 'match'),
  ('iphone-17-pro', '512GB', 'Cosmic Orange', 'SIM+eSIM', NULL, 118600, 'match'),
  ('iphone-17-pro', '1TB', 'Deep Blue', 'eSIM', NULL, 130400, 'match'),
  ('iphone-17-pro', '1TB', 'Cosmic Orange', 'eSIM', NULL, 123400, 'match'),
  ('iphone-17-pro', '1TB', 'Cosmic Orange', 'SIM+eSIM', NULL, 135000, 'match'),
  ('iphone-17-pro-max', '256GB', 'Silver', 'eSIM', NULL, 107600, 'match'),
  ('iphone-17-pro-max', '256GB', 'Silver', 'SIM+eSIM', NULL, 114200, 'match'),
  ('iphone-17-pro-max', '256GB', 'Deep Blue', 'eSIM', NULL, 102600, 'match'),
  ('iphone-17-pro-max', '256GB', 'Deep Blue', 'SIM+eSIM', NULL, 108400, 'match'),
  ('iphone-17-pro-max', '256GB', 'Cosmic Orange', 'eSIM', NULL, 99500, 'match'),
  ('iphone-17-pro-max', '256GB', 'Cosmic Orange', 'SIM+eSIM', NULL, 105200, 'match'),
  ('iphone-17-pro-max', '512GB', 'Silver', 'eSIM', NULL, 124200, 'match'),
  ('iphone-17-pro-max', '512GB', 'Silver', 'SIM+eSIM', NULL, 141700, 'match'),
  ('iphone-17-pro-max', '512GB', 'Deep Blue', 'eSIM', NULL, 122400, 'match'),
  ('iphone-17-pro-max', '512GB', 'Deep Blue', 'SIM+eSIM', NULL, 135200, 'match'),
  ('iphone-17-pro-max', '512GB', 'Cosmic Orange', 'eSIM', NULL, 119500, 'match'),
  ('iphone-17-pro-max', '512GB', 'Cosmic Orange', 'SIM+eSIM', NULL, 127100, 'match'),
  ('iphone-17-pro-max', '1TB', 'Silver', 'SIM+eSIM', NULL, 162000, 'match'),
  ('iphone-17-pro-max', '1TB', 'Deep Blue', 'eSIM', NULL, 138400, 'match'),
  ('iphone-17-pro-max', '1TB', 'Deep Blue', 'SIM+eSIM', NULL, 161500, 'match'),
  ('iphone-17-pro-max', '1TB', 'Cosmic Orange', 'eSIM', NULL, 135400, 'match'),
  ('iphone-17-pro-max', '1TB', 'Cosmic Orange', 'SIM+eSIM', NULL, 156900, 'match'),
  ('iphone-17-pro-max', '2TB', 'Silver', 'eSIM', NULL, 159200, 'match'),
  ('iphone-17-pro-max', '2TB', 'Deep Blue', 'eSIM', NULL, 143700, 'match'),
  ('iphone-17-pro-max', '2TB', 'Deep Blue', 'SIM+eSIM', NULL, 173200, 'match'),
  ('iphone-17-pro-max', '2TB', 'Cosmic Orange', 'eSIM', NULL, 140500, 'match'),
  ('iphone-17-pro-max', '2TB', 'Cosmic Orange', 'SIM+eSIM', NULL, 162700, 'match'),
  ('iphone-18-pro', '256GB', 'Black', 'eSIM', NULL, 113700, 'sim'),
  ('iphone-18-pro', '256GB', 'Black', 'SIM+eSIM', NULL, 125200, 'sim'),
  ('iphone-18-pro', '256GB', 'Silver', 'eSIM', NULL, 113700, 'sim'),
  ('iphone-18-pro', '256GB', 'Silver', 'SIM+eSIM', NULL, 122200, 'sim'),
  ('iphone-18-pro', '256GB', 'Glacier', 'eSIM', NULL, 113700, 'sim'),
  ('iphone-18-pro', '256GB', 'Glacier', 'SIM+eSIM', NULL, 121100, 'sim'),
  ('iphone-18-pro', '256GB', 'Burgundy', 'eSIM', NULL, 117200, 'sim'),
  ('iphone-18-pro', '256GB', 'Burgundy', 'SIM+eSIM', NULL, 122200, 'sim'),
  ('iphone-18-pro', '512GB', 'Black', 'eSIM', NULL, 135400, 'sim'),
  ('iphone-18-pro', '512GB', 'Black', 'SIM+eSIM', NULL, 143600, 'sim'),
  ('iphone-18-pro', '512GB', 'Silver', 'eSIM', NULL, 141200, 'sim'),
  ('iphone-18-pro', '512GB', 'Silver', 'SIM+eSIM', NULL, 146000, 'sim'),
  ('iphone-18-pro', '512GB', 'Glacier', 'eSIM', NULL, 133400, 'sim'),
  ('iphone-18-pro', '512GB', 'Glacier', 'SIM+eSIM', NULL, 146100, 'sim'),
  ('iphone-18-pro', '512GB', 'Burgundy', 'SIM+eSIM', NULL, 149200, 'sim'),
  ('iphone-18-pro', '512GB', 'Burgundy', 'eSIM', NULL, 136200, 'sim'),
  ('iphone-18-pro', '1TB', 'Black', 'SIM+eSIM', NULL, 177800, 'sim'),
  ('google-fitbit-air', NULL, 'Lavender', 'Стандартная версия', NULL, 11700, 'match'),
  ('yandex-station-max', NULL, 'Green', NULL, NULL, 31200, 'add'),
  ('iphone-14', '512GB', 'Blue', 'SIM+eSIM', NULL, 59200, 'match'),
  ('iphone-15', '128GB', 'Black', 'SIM+eSIM', NULL, 57700, 'match'),
  ('iphone-15', '128GB', 'Blue', 'SIM+eSIM', NULL, 57100, 'match'),
  ('iphone-15', '256GB', 'Black', 'SIM+eSIM', NULL, 65400, 'match'),
  ('iphone-15', '256GB', 'Blue', 'SIM+eSIM', NULL, 65800, 'match'),
  ('iphone-16e', '128GB', 'Black', 'eSIM', NULL, 47900, 'match'),
  ('iphone-16e', '256GB', 'Black', '2 SIM', NULL, 53300, 'match'),
  ('iphone-16e', '256GB', 'Black', 'SIM+eSIM', NULL, 55500, 'match'),
  ('iphone-16e', '256GB', 'White', '2 SIM', NULL, 52000, 'match'),
  ('iphone-16e', '256GB', 'White', 'SIM+eSIM', NULL, 55700, 'match'),
  ('iphone-16', '128GB', 'Black', 'SIM+eSIM', NULL, 65700, 'match'),
  ('iphone-16', '128GB', 'White', 'SIM+eSIM', NULL, 65600, 'match'),
  ('iphone-16', '128GB', 'Pink', 'SIM+eSIM', NULL, 66200, 'match'),
  ('iphone-16', '128GB', 'Teal', 'SIM+eSIM', NULL, 65500, 'match'),
  ('iphone-16', '128GB', 'Ultramarine', 'SIM+eSIM', NULL, 65900, 'match'),
  ('iphone-16-plus', '128GB', 'Black', 'SIM+eSIM', NULL, 71700, 'match'),
  ('iphone-16-plus', '128GB', 'White', 'SIM+eSIM', NULL, 71300, 'match'),
  ('iphone-16-plus', '128GB', 'Pink', 'SIM+eSIM', NULL, 73600, 'match'),
  ('iphone-16-plus', '128GB', 'Teal', 'SIM+eSIM', NULL, 73200, 'match'),
  ('iphone-16-plus', '128GB', 'Ultramarine', 'SIM+eSIM', NULL, 71200, 'match'),
  ('iphone-16-plus', '256GB', 'Black', 'SIM+eSIM', NULL, 76200, 'match'),
  ('iphone-16-plus', '256GB', 'White', 'SIM+eSIM', NULL, 78000, 'match'),
  ('iphone-16-plus', '256GB', 'Pink', 'SIM+eSIM', NULL, 79700, 'match'),
  ('iphone-16-plus', '256GB', 'Teal', 'SIM+eSIM', NULL, 77700, 'match'),
  ('iphone-16-plus', '256GB', 'Ultramarine', 'SIM+eSIM', NULL, 78700, 'match'),
  ('iphone-16-plus', '512GB', 'Black', 'eSIM', NULL, 80000, 'match'),
  ('iphone-16-plus', '512GB', 'White', 'SIM+eSIM', NULL, 90200, 'match'),
  ('iphone-16-plus', '512GB', 'Ultramarine', 'SIM+eSIM', NULL, 90200, 'match'),
  ('iphone-16-pro', '128GB', 'Desert Titanium', '2 SIM', NULL, 91400, 'match'),
  ('iphone-16-pro', '128GB', 'White Titanium', '2 SIM', NULL, 87200, 'match'),
  ('iphone-16-pro-max', '256GB', 'White Titanium', 'eSIM', NULL, 96700, 'match'),
  ('iphone-16-pro-max', '256GB', 'Desert Titanium', 'SIM+eSIM', NULL, 97300, 'match'),
  ('iphone-16-pro-max', '512GB', 'Black Titanium', 'eSIM', NULL, 111400, 'match'),
  ('iphone-16-pro-max', '512GB', 'Natural Titanium', 'eSIM', NULL, 107700, 'match'),
  ('iphone-air', '256GB', 'Black', 'eSIM', NULL, 83200, 'match'),
  ('iphone-air', '256GB', 'Blue', 'eSIM', NULL, 74600, 'match'),
  ('iphone-air', '256GB', 'Gold', 'eSIM', NULL, 77700, 'match'),
  ('iphone-air', '512GB', 'Gold', 'eSIM', NULL, 85200, 'match'),
  ('iphone-air', '1TB', 'Blue', 'eSIM', NULL, 88300, 'match'),
  ('iphone-17e', '256GB', 'Black', 'SIM+eSIM', NULL, 67200, 'match'),
  ('iphone-17e', '256GB', 'Pink', 'SIM+eSIM', NULL, 65600, 'match'),
  ('iphone-17e', '256GB', 'White', 'SIM+eSIM', NULL, 66700, 'match'),
  ('iphone-17e', '512GB', 'Pink', 'SIM+eSIM', NULL, 81500, 'match'),
  ('iphone-17', '256GB', 'Black', 'SIM+eSIM', NULL, 78700, 'match'),
  ('iphone-17', '256GB', 'White', 'SIM+eSIM', NULL, 78900, 'match'),
  ('iphone-17', '256GB', 'Mist Blue', 'SIM+eSIM', NULL, 78800, 'match'),
  ('iphone-17', '256GB', 'Lavender', 'SIM+eSIM', NULL, 78600, 'match'),
  ('iphone-17', '256GB', 'Sage', 'SIM+eSIM', NULL, 78700, 'match'),
  ('iphone-17', '512GB', 'Black', 'SIM+eSIM', NULL, 92700, 'match'),
  ('apple-20w-adapter-copy', NULL, NULL, NULL, NULL, 2600, 'match'),
  ('apple-pencil-pro', NULL, 'White', NULL, NULL, 11100, 'match'),
  ('magic-keyboard-ipad-pro-11-m5', NULL, 'Black', NULL, NULL, 27700, 'match'),
  ('airpods-4', NULL, NULL, NULL, NULL, 10100, 'match'),
  ('airpods-pro-3', NULL, NULL, NULL, NULL, 18400, 'match'),
  ('airpods-4-anc', NULL, NULL, NULL, NULL, 11100, 'match'),
  ('airpods-5', NULL, NULL, 'USB‑C Charging Case', NULL, 12700, 'match'),
  ('airpods-max-2-2026', NULL, 'Purple', NULL, NULL, 41500, 'match'),
  ('apple-watch-se-3', '40 мм', 'Starlight', 'Sport Band (Starlight) S/M', 'MEH34', 22900, 'match'),
  ('apple-watch-se-3', '44 мм', 'Starlight', 'Sport Band (Starlight) S/M', 'MEHG4', 25400, 'match'),
  ('apple-watch-se-3', '44 мм', 'Starlight', 'Sport Band (Starlight) M/L', 'MEHJ4', 25400, 'match'),
  ('apple-watch-series-11', '42 мм', 'Jet Black', 'Sport Band (Black) M/L', 'MEQU4', 30800, 'match'),
  ('apple-watch-series-11', '46 мм', 'Space Gray', 'Sport Band (Black) S/M', 'MEV04', 33300, 'match'),
  ('apple-watch-series-11', '46 мм', 'Space Gray', 'Sport Band (Black) M/L', 'MEV44', 33500, 'match'),
  ('apple-watch-series-11', '46 мм', 'Silver', 'Sport Band (Purple Fog) M/L', 'MEVA4', 34100, 'match'),
  ('apple-watch-series-12', '42 мм', 'Black', 'Black Sport Band S/M', 'MJEA4', 33900, 'match'),
  ('apple-watch-series-12', '42 мм', 'Space Gray', 'Navy Blue Sport Band M/L', 'MJE94', 35700, 'match'),
  ('apple-watch-series-12', '42 мм', 'Dark Bronze', 'Olive Sport Band S/M', 'MJEF4', 33900, 'match'),
  ('apple-watch-series-12', '42 мм', 'Space Gray', 'Navy Blue Sport Band S/M', 'MJE74', 34000, 'match'),
  ('apple-watch-series-12', '46 мм', 'Space Gray', 'Navy Blue Sport Band M/L', 'MJEJ4', 38100, 'match'),
  ('apple-watch-series-12', '46 мм', 'Light Gold', 'Sand Sport Band M/L', 'MJEP4', 38400, 'match'),
  ('apple-watch-series-12', '46 мм', 'Dark Bronze', 'Olive Sport Band S/M', 'MJEQ4', 39200, 'match'),
  ('apple-watch-series-12', '46 мм', 'Dark Bronze', 'Olive Sport Band M/L', 'MJEU4', 37900, 'match'),
  ('apple-watch-series-12', '46 мм', 'Black', 'Black Sport Band M/L', 'MJEL4', 37500, 'match'),
  ('apple-watch-series-12', '46 мм', 'Black', 'Black Sport Band S/M', 'MJEK4', 39000, 'add'),
  ('apple-watch-series-12', '46 мм', 'Space Gray', 'Navy Blue Sport Band S/M', 'MJEH4', 38800, 'add'),
  ('apple-watch-ultra-3', '49 мм', 'Black Titanium', 'Ocean Band (Black)', 'MF0J4', 57200, 'match'),
  ('apple-watch-ultra-3', '49 мм', 'Natural Titanium', 'Ocean Band (Anchor Blue)', 'MEWH4', 57700, 'match'),
  ('apple-watch-ultra-4', '49 мм', 'Natural Titanium', 'Ocean Band (Translucent Gray)', 'MJAD4', 66900, 'match'),
  ('ipad-a16', '128GB', 'Silver', 'Wi‑Fi', 'MD3Y4', 43200, 'match'),
  ('ipad-a16', '128GB', 'Pink', 'Wi‑Fi', 'MD4E4', 42800, 'match'),
  ('ipad-a16', '128GB', 'Yellow', 'Wi‑Fi', 'MD4D4', 42500, 'match'),
  ('ipad-a16', '128GB', 'Blue', 'Wi‑Fi', 'MD4A4', 42000, 'match'),
  ('ipad-a16', '256GB', 'Silver', 'Wi‑Fi', 'MD4G4', 52200, 'match'),
  ('ipad-air-11-m4', '128GB', 'Space Gray', 'Wi‑Fi', 'MH304', 64200, 'match'),
  ('ipad-air-11-m4', '128GB', 'Blue', 'Wi‑Fi', 'MH314', 63200, 'match'),
  ('ipad-air-11-m4', '256GB', 'Purple', 'Wi‑Fi', 'MH394', 76500, 'match'),
  ('ipad-pro-11-m5', '256GB', 'Space Black', 'Wi‑Fi · Стандартное стекло', 'MDWK4', 102200, 'match'),
  ('macbook-neo-13', '8GB / 256GB SSD', 'Indigo', NULL, 'MHFF4', 64600, 'neo'),
  ('macbook-neo-13', '8GB / 256GB SSD', 'Citrus', NULL, 'MHFD4', 66200, 'neo'),
  ('macbook-neo-13', '8GB / 512GB SSD', 'Silver', NULL, 'MHFC4', 76700, 'neo'),
  ('macbook-neo-13', '8GB / 512GB SSD', 'Blush', NULL, 'MHFJ4', 77700, 'neo'),
  ('macbook-neo-13', '8GB / 512GB SSD', 'Indigo', NULL, 'MHFG4', 75400, 'neo'),
  ('macbook-air-13-m5', '16GB / 512GB SSD', 'Midnight', NULL, 'MDHE4', 106700, 'match'),
  ('macbook-air-13-m5', '16GB / 512GB SSD', 'Starlight', NULL, 'MDHA4', 105000, 'match'),
  ('macbook-air-13-m5', '16GB / 512GB SSD', 'Sky Blue', NULL, 'MDHH4', 106700, 'match'),
  ('macbook-air-13-m5', '16GB / 1TB SSD', 'Sky Blue', NULL, 'MDHJ4', 132200, 'match'),
  ('macbook-air-13-m5', '16GB / 1TB SSD', 'Midnight', NULL, 'MDHF4', 129200, 'match'),
  ('macbook-air-15-m5', '16GB / 512GB SSD', 'Midnight', NULL, 'MDVH4', 124700, 'match'),
  ('macbook-air-15-m5', '16GB / 512GB SSD', 'Silver', NULL, 'MDV94', 131700, 'match'),
  ('macbook-air-15-m5', '16GB / 512GB SSD', 'Starlight', NULL, 'MDVD4', 124400, 'match'),
  ('macbook-air-15-m5', '16GB / 512GB SSD', 'Sky Blue', NULL, 'MDVQ4', 123700, 'match'),
  ('macbook-air-15-m5', '16GB / 1TB SSD', 'Starlight', NULL, 'MDVE4', 151200, 'match'),
  ('macbook-air-15-m5', '16GB / 1TB SSD', 'Sky Blue', NULL, 'MDVT4', 150200, 'match'),
  ('macbook-air-15-m5', '24GB / 1TB SSD', 'Starlight', NULL, 'MDVF4', 170200, 'add');

INSERT INTO creation_allowed VALUES
  ('yandex-station-max', 'Яндекс Станция Макс', 'Яндекс', 'umnye-kolonki', 'Умные колонки');

INSERT INTO observed VALUES
  ('cmt8opkj4005d0up9ammgndkm', 86000),
  ('cmt8opkj4005c0up9q7pvqk1q', 87600),
  ('cmt8opkj5005h0up9lwn60o3k', NULL),
  ('cmt8opkj5005j0up9g51pwe0h', 89000),
  ('cmt8opkj5005i0up9rim8aknu', 90200),
  ('cmt8opkkd00620up9te9z31q8', 95900),
  ('cmt8opkkd00630up91lf54d6l', 99700),
  ('cmt8opkkd005y0up962afk5hd', 96100),
  ('cmt8opkkd005z0up99a5p2yzf', 98500),
  ('cmt8opkkd00600up9wncpoclt', 93800),
  ('cmt8opkkd00610up90mx4p3op', 97200),
  ('cmt8opkkd00680up9z1x78q0t', 111000),
  ('cmt8opkkd00690up909yt4vmq', 118300),
  ('cmt8opkkd00640up93e2bd8gl', 114300),
  ('cmt8opkkd00650up9iwfrww39', 118300),
  ('cmt8opkkd00660up9w84sghrh', 110200),
  ('cmt8opkkd00670up9u46dmukh', 116800),
  ('cmt8opkkd006a0up9nuxbook2', 122900),
  ('cmt8opkkd006c0up91al7dcp7', 122200),
  ('cmt8opkkd006d0up92xix2w3e', 129900),
  ('cmt8opkku006l0up923vspar5', 102900),
  ('cmt8opkku006m0up9nfz5df97', 110400),
  ('cmt8opkku006h0up9ygyay25o', 102200),
  ('cmt8opkku006i0up9vs1gh34d', 109800),
  ('cmt8opkku006j0up987bbmtnb', 102400),
  ('cmt8opkku006k0up9fdw4o2tg', 108400),
  ('cmt8opkku006r0up9aoga3ild', 119600),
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
  ('cmt8opkku00720up90ebo6qit', 168500),
  ('cmtru3ogm002y0ule5s977eex', 11500),
  ('cmt8opk9l000n0up9sx8fdfqt', 52200),
  ('cmt8opkar000t0up9zvwvj8ab', 52900),
  ('cmt8opkar000u0up9cont7rhy', 51200),
  ('cmt8opkar000v0up9sm55q1zq', 61300),
  ('cmt8opkar000w0up97v6mbdi2', 62600),
  ('cmt8opkdt001c0up9kze4deo6', 43900),
  ('cmt8opkdt001k0up9a3c7tbmt', 46000),
  ('cmt8opkdt001j0up9ypo76scg', 50000),
  ('cmt8opkdt001n0up9xijlu651', 46000),
  ('cmt8opkdt001m0up9m4qem16i', NULL),
  ('cmt8opkeh001q0up9riv5hrsl', 60400),
  ('cmt8opkeh001w0up9pkjt13of', 61100),
  ('cmt8opkeh001u0up9sqzz0720', 62600),
  ('cmt8opkeh001y0up90mwds3fn', 60800),
  ('cmt8opkeh001s0up95mk0j91d', 61400),
  ('cmt8opkfr002k0up995m7szb1', 65600),
  ('cmt8opkfr002s0up9758uzq2s', 65600),
  ('cmt8opkfr002m0up9nsw1b9fh', 66000),
  ('cmt8opkfr002o0up9k8qzh7ds', 66000),
  ('cmt8opkfr002q0up913jsc4s1', 65600),
  ('cmt8opkfr002u0up9incj2h7n', NULL),
  ('cmt8opkfr00320up9ojljnkah', 76800),
  ('cmt8opkfr002w0up97f64lm4f', 76800),
  ('cmt8opkfr002y0up9l9jo1411', 76600),
  ('cmt8opkfr00300up9fgetu4ae', 76800),
  ('cmt8opkfr00350up9en20q6fo', 75000),
  ('cmt8opkfr003c0up9aw8lpriw', NULL),
  ('cmt8opkfr003a0up9hae0il8m', 89400),
  ('cmt8opkgw003f0up9ewb8nicp', 84600),
  ('cmt8opkgw003j0up9wjch6oop', 78400),
  ('cmt8opkht00400up9rw0k1v8t', 95200),
  ('cmt8opkht00430up9k8nr5kqb', 94400),
  ('cmt8opkht004c0up9qi9uobem', 105800),
  ('cmt8opkht00460up925e9wi8s', 105500),
  ('cmt8opkjv005l0up9prgp7nfc', 72000),
  ('cmt8opkjv005m0up9onnluppl', 69800),
  ('cmt8opkjv005o0up91o7wri9l', 72000),
  ('cmt8opkjv005s0up9nvjsa8bf', 77500),
  ('cmt8opkjv005u0up9xhqv2tdb', 82800),
  ('cmt8opkii004n0up9s5b9qo7c', 55600),
  ('cmt8opkii004r0up99w2yjq3o', 54700),
  ('cmt8opkii004p0up9szrpgvkx', 54900),
  ('cmt8opkii004x0up9ejse5c03', 72300),
  ('cmt8opkj400500up9r5yqcdlg', 73500),
  ('cmt8opkj400540up94xoz4y1v', 73200),
  ('cmt8opkj400520up9pzljtcvs', 73200),
  ('cmt8opkj400560up94y3dgids', 73900),
  ('cmt8opkj400580up9fippd8xa', 73600),
  ('cmt8opkj4005a0up9kvfysfhs', 87400),
  ('cmufraeim00070uqlkgexzxap', 1000),
  ('cmtp20v9900050unrm430i49y', 11000),
  ('cmtrsn4a200020vnymnykt3e2', 39350),
  ('cmt8opkqj00a00up9kmvh3ufc', 9400),
  ('cmt8opkr600a60up9h7url4wy', 17300),
  ('cmt8opkqq00a20up9rekrh4le', 13200),
  ('cmubqbwhm000s0uqgaosklvsj', NULL),
  ('cmt8opkrn00ab0up954oz5qgp', 39400),
  ('cmtp0rpvt000r0uo5l2f7y2zi', NULL),
  ('cmtp0rpvz000t0uo50ev6vuu1', NULL),
  ('cmtp0rpw0000u0uo5elv2129f', NULL),
  ('cmt8opksr00as0up9aarrur1n', 28200),
  ('cmtp0rpup000g0uo5q3ai638w', NULL),
  ('cmt8opksr00az0up9hanjwn63', 30800),
  ('cmt8opksr00b00up9vb3mjl6l', 31000),
  ('cmubqbwh5000j0uqgsgjxnctr', NULL),
  ('cmvqu3s4x00001smxqx3lchs6', NULL),
  ('cmubqbwh5000f0uqg6d24ahhz', NULL),
  ('cmubqbwh5000l0uqg2t80bnea', NULL),
  ('cmubqbwh5000m0uqgbfvntwhd', NULL),
  ('cmvqu3u3300022kmxavr316cr', NULL),
  ('cmvqu3u3700032kmxtu3fo42o', NULL),
  ('cmubqbwh5000g0uqgk2wute0p', NULL),
  ('cmubqbwh5000k0uqga2i72jkc', NULL),
  ('cmt8opkt000b50up9pnxoxp8x', 58800),
  ('cmtp0rpto00070uo5vra1ub0h', NULL),
  ('cmtw73nyj00020ulfxevgsrdj', NULL),
  ('cmtip59kk00ae0umo13btim9t', NULL),
  ('cmtip59kk00ac0umoovnr487v', NULL),
  ('cmtip59kk00ad0umot39n4osu', NULL),
  ('cmtip59kk00ab0umoq22jtaxu', NULL),
  ('cmtip59kk00ai0umolvqsy7fk', NULL),
  ('cmtip59k1009d0umonjauqgw1', NULL),
  ('cmtip59k1009e0umo7hcpched', NULL),
  ('cmtip59k1009j0umol6d8c9m8', NULL),
  ('cmt8opkud00c00up9esqem431', 96000),
  ('cmtip59b7003y0umo3mr2omn1', NULL),
  ('cmtip59b7003x0umojyxxkjcu', NULL),
  ('cmtip59b7003z0umottk359n5', NULL),
  ('cmtip59b700400umo6i0nrqu7', NULL),
  ('cmtip59b700420umogesjis02', NULL),
  ('cmtip59ld00b80umowv4uaxhn', NULL),
  ('cmtip59ld00b70umops03ma4x', NULL),
  ('cmtip59ld00b50umodhjpv5sw', NULL),
  ('cmtip59ld00b90umotfir7mot', NULL),
  ('cmtip59ld00bc0umo4xhjhtaz', NULL),
  ('cmtip59lo00bx0umo25ob8w74', NULL),
  ('cmtip59lo00bv0umowschtpyf', NULL),
  ('cmtip59lo00bw0umo5xsj10ex', NULL),
  ('cmtip59lo00bu0umoiohwmqkz', NULL),
  ('cmtip59lo00c00umofbgqkzg9', NULL),
  ('cmtip59lo00by0umozyy5nia2', NULL);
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
            INSERT INTO "Product" (id, slug, name, brand, status, "categoryId", "updatedAt")
            VALUES (gen_random_uuid()::text, f.slug, allowed.name, allowed.brand, 'PUBLISHED', cat_id, now())
            RETURNING * INTO p;
            IF f.slug = 'yandex-station-max' THEN
                UPDATE "Product" SET images = ARRAY['/catalog/product-photos/owner-price-2026-10-27/yandex-max-green.png'],
                    description = 'Зелёная Яндекс Станция Макс с Алисой.'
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
              WHEN f.action = 'add' AND f.slug = 'macbook-air-15-m5' THEN
                memory = f.memory AND (region IS NULL OR region = 'M5 · 2026')
              ELSE memory IS NOT DISTINCT FROM f.memory AND region IS NOT DISTINCT FROM f.region END;
        IF candidate_ids IS NULL AND f.action = 'neo' AND concat_ws(' ', p.description, p.specs->>'Процессор', p.specs->>'Чип') ~* '\mA18\s+Pro\M' THEN
            SELECT array_agg(id) INTO candidate_ids FROM "ProductVariant"
            WHERE "productId" = p.id AND memory = f.memory AND color = f.color AND region IS NULL;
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
            IF generic_ids IS NOT NULL THEN
                SELECT * INTO STRICT v FROM "ProductVariant" WHERE id = generic_ids[1];
                IF cardinality(generic_ids) <> 1 OR v.price IS NOT NULL OR v."inStock" OR v.sku IS NOT NULL OR v."rawLabel" IS NOT NULL
                    OR EXISTS (SELECT 1 FROM "OrderItem" WHERE "variantId" = v.id)
                    OR EXISTS (SELECT 1 FROM "PriceImportLine" WHERE "matchedVariantId" = v.id) THEN
                    RAISE NOTICE 'Пропуск, общая модификация уже использована: % / % / %', f.slug, f.memory, f.color;
                    CONTINUE;
                END IF;
                UPDATE "ProductVariant" SET region = f.region, "updatedAt" = now() WHERE id = v.id RETURNING * INTO v;
            ELSE
                INSERT INTO "ProductVariant" (id, "productId", memory, color, region, sku, "inStock", "updatedAt")
                VALUES (gen_random_uuid()::text, p.id, f.memory, f.color, f.region, f.supplier_sku, false, now())
                RETURNING * INTO v;
            END IF;
        END IF;
        IF EXISTS (SELECT 1 FROM observed o WHERE o.id = v.id AND o.price IS DISTINCT FROM v.price)
           AND v.price IS DISTINCT FROM f.retail THEN
            RAISE EXCEPTION 'Цена % менялась после сверки каталога. Обновите снимок перед повтором.', v.id;
        END IF;
        IF f.action IN ('sim','add') AND v.price IS NOT NULL AND v.price IS DISTINCT FROM f.retail
           AND NOT EXISTS (SELECT 1 FROM observed o WHERE o.id = v.id) THEN
            RAISE EXCEPTION 'Обнаружена новая цена после сверки каталога: % / % / % / %. Транзакция отменена.', f.slug, f.memory, f.color, f.region;
        END IF;
        wanted_stock := CASE WHEN f.slug = 'airpods-5' OR f.slug = 'apple-watch-series-12' AND f.supplier_sku IN ('MJEA4','MJE94','MJEF4','MJEP4','MJEQ4','MJEU4','MJEL4','MJEK4','MJEH4') THEN true ELSE v."inStock" END;
        INSERT INTO results VALUES (v.id, f.retail, wanted_stock);
        IF v.price IS DISTINCT FROM f.retail OR v."inStock" IS DISTINCT FROM wanted_stock THEN
            UPDATE "ProductVariant" SET price = f.retail, "inStock" = wanted_stock, "updatedAt" = now() WHERE id = v.id;
            changed := changed + 1;
        END IF;
    END LOOP;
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
echo 'Прайс от 06.12.2026 применён. Точные цены проверены внутри транзакции.'
IJOY_PRICE_RUN
