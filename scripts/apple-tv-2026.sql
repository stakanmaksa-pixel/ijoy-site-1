-- Apple support 149359 (specs and image), 101605 (A3593). Insert only.
BEGIN;
SET LOCAL lock_timeout = '4s';
SET LOCAL statement_timeout = '30s';
LOCK TABLE "Product", "ProductVariant" IN SHARE ROW EXCLUSIVE MODE;
DO $tv$
DECLARE
  category_id text;
  product_id constant text := 'ijoy-apple-tv-4k-a3593';
  variant_id constant text := 'ijoy-apple-tv-4k-a3593-128-black';
  model_slug constant text := 'apple-tv-4k-2026';
  title constant text := 'Apple TV 4K (4-го поколения, 2026)';
  photo constant text := '/catalog/product-photos/apple-tv-4k/2026-siri-remote.png';
BEGIN
  SELECT c.id INTO STRICT category_id FROM "Category" c JOIN "Product" p ON p."categoryId" = c.id
    WHERE c.slug='tv-pristavki' AND p.slug='appletv-apple-tv-4k-128-3' AND p.status='PUBLISHED';
  IF EXISTS (SELECT 1 FROM "Product" WHERE id <> product_id AND
    (slug=model_slug OR name ILIKE '%A3593%' OR
     (name ILIKE '%Apple TV%' AND name ~* '(2026|4th|4-го|A19)'))) THEN
    RAISE EXCEPTION 'Existing Apple TV 2026 requires review';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM "Product" WHERE id=product_id) THEN
    INSERT INTO "Product"(id,slug,name,brand,"categoryId",status,description,"colorImages",specs,highlights,"updatedAt")
    VALUES (product_id, model_slug, title, 'Apple', category_id, 'PUBLISHED',
      'Приставка для фильмов, сериалов и игр на телевизоре. Подключается к интернету по Wi-Fi или кабелю Ethernet. Для просмотра в 4K HDR нужны совместимый телевизор и подходящий контент. Кабель HDMI приобретается отдельно.',
      jsonb_build_object('Black', jsonb_build_array(photo)),
      '{"Модель":"A3593","Год выпуска":"2026","Процессор":"Apple A19","Память":"128 ГБ","Видео":"До 4K при 60 кадрах/с, Dolby Vision, HDR10+, HDR10","Подключение":"HDMI 2.1, Gigabit Ethernet, Wi-Fi 7, Bluetooth 6, Thread","Пульт":"Siri Remote 4-го поколения, USB-C","Размеры":"93,24 × 93,24 × 31 мм","Вес":"217 г"}'::jsonb,
      ARRAY['4K с поддержкой Dolby Vision и HDR10+', 'Чип A19 с аппаратным декодированием AV1', 'Wi-Fi 7 и гигабитный Ethernet'], now());
    INSERT INTO "ProductVariant"(id,"productId",memory,color,price,"inStock","updatedAt")
      VALUES(variant_id,product_id,'128GB','Black',NULL,false,now());
    RAISE NOTICE 'Added Apple TV A3593 with one inquiry option';
  END IF;
  IF (SELECT count(*) FROM "ProductVariant" WHERE "productId"=product_id)<>1 OR NOT EXISTS (
    SELECT 1 FROM "Product" p JOIN "ProductVariant" v ON v."productId"=p.id
    WHERE p.id=product_id AND p.name=title AND p.slug=model_slug AND p.status='PUBLISHED'
      AND p."categoryId"=category_id AND p."colorImages"->'Black'->>0=photo
      AND v.id=variant_id AND v.memory='128GB' AND v.color='Black' AND v.price IS NULL AND NOT v."inStock"
  ) THEN RAISE EXCEPTION 'Unexpected Apple TV state, no changes committed'; END IF;
END $tv$;
SELECT 'A3593 / 128GB / Black / inquiry' AS verified;
COMMIT;
