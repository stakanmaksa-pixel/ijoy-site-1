\set ON_ERROR_STOP on
BEGIN;
SET LOCAL lock_timeout = '10s';
LOCK TABLE "ProductVariant" IN SHARE ROW EXCLUSIVE MODE;

CREATE TEMP TABLE neo_prices (
    storage text, color text, retail integer, previous_price integer NOT NULL,
    PRIMARY KEY (storage, color)
) ON COMMIT DROP;
INSERT INTO neo_prices VALUES
    ('256GB', 'Silver', 68700, 68700), ('512GB', 'Silver', NULL, 71000),
    ('256GB', 'Citrus', 65700, 65700), ('512GB', 'Citrus', NULL, 70500),
    ('256GB', 'Indigo', 66000, 66000), ('512GB', 'Indigo', NULL, 70500),
    ('256GB', 'Blush', 68200, 68200),  ('512GB', 'Blush', 78200, 78200);

CREATE TEMP TABLE neo_offers ON COMMIT DROP AS
SELECT v.id, n.storage, n.color, n.retail, n.previous_price, v.price AS old_price,
       row_number() OVER (PARTITION BY n.storage, n.color ORDER BY
           (v.price IS NOT NULL) DESC, (v.sku IS NOT NULL) DESC, v.id) AS position
FROM "Product" p JOIN "ProductVariant" v ON v."productId" = p.id
JOIN neo_prices n ON v.color = n.color
 AND v.memory IN (n.storage, '8GB / ' || n.storage || ' SSD')
WHERE p.slug = 'macbook-neo-13'
  AND (v.region IS NULL OR v.region IN ('A18, 8GB, 2026', 'A18 Pro, 8GB, 2026', 'A18 Pro · 2026'));

DO $validate$
BEGIN
    IF (SELECT count(*) FROM neo_offers WHERE position = 1) <> 8 THEN
        RAISE EXCEPTION 'В каталоге должны присутствовать все восемь конфигураций MacBook Neo.';
    END IF;
    IF EXISTS (SELECT 1 FROM neo_offers WHERE old_price IS NOT NULL AND old_price <> previous_price) THEN
        RAISE EXCEPTION 'Цена MacBook Neo изменилась после сверки. Обновление отменено.';
    END IF;
END
$validate$;

UPDATE "ProductVariant" AS v
SET memory = '8GB / ' || n.storage || ' SSD', region = 'A18 Pro · 2026',
    price = CASE WHEN n.position = 1 THEN n.retail END, "updatedAt" = now()
FROM neo_offers n WHERE v.id = n.id AND
    (v.memory, v.region, v.price) IS DISTINCT FROM
    ('8GB / ' || n.storage || ' SSD', 'A18 Pro · 2026', CASE WHEN n.position = 1 THEN n.retail END);

UPDATE "Product" SET description = trim(regexp_replace(description, '\s*В наличии с 23 сентября\.?', '', 'gi')),
    "updatedAt" = now()
WHERE slug IN ('iphone-18-pro', 'iphone-18-pro-max') AND description ~* 'В наличии с 23 сентября';

UPDATE "Article" SET title = 'Добро пожаловать в новый блог Айджой', "updatedAt" = now()
WHERE slug = 'dobro-pozhalovat' AND title = 'Добро пожаловать в новый блог iJoy';

SELECT n.color, n.storage, v.region, coalesce(v.price::integer::text, 'Уточняйте у менеджера') AS price
FROM neo_offers n JOIN "ProductVariant" v ON v.id = n.id
WHERE n.position = 1 ORDER BY n.color, n.storage;
COMMIT;
