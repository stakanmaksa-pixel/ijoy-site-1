import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { colorToHex, swatchStyle } from "../../src/lib/colorSwatch";
import { catalogFinishes } from "../../src/lib/catalogFinishPhotos";
import { hasColorPhoto, pickCoverImage, pickVariantImages, variantImageKey } from "../../src/lib/pickCoverImage";
import { catalogInquiry } from "../../src/lib/catalogInquiry";
import { catalogSearch } from "../../src/lib/catalogSearch";
import apple from "../../src/lib/appleLineup.json";
import lineup from "../../src/lib/deviceLineup.json";
import bounds from "../../src/lib/finishPhotoBounds.json";

test("finish is specific to the model and multi-tone finishes keep the full gradient", () => {
  assert.equal(colorToHex(" Glacier ", "iphone-18-pro"), "#e8f2ff");
  assert.equal(colorToHex("Citrus", "macbook-neo-13"), "#dddc8c");
  assert.notEqual(colorToHex("Blue", "ipad-a16"), colorToHex("Blue", "ipad-air-11-m4"));
  assert.match(swatchStyle("Orange Ocean", "huawei-pura-90s-pro-max").backgroundImage!, /linear-gradient/);
  assert.equal(swatchStyle("Black", "iphone-17").backgroundImage, undefined);
});

test("do not substitute other finishes or identify a shared photo as colour-specific", () => {
  const map = { Green: ["/green.jpg"] };
  assert.deepEqual(pickVariantImages([], map, { color: "Red" }), []);
  assert.equal(pickCoverImage(["/green.jpg"], map, "Red"), null);
  assert.equal(pickCoverImage([], map), "/green.jpg");
  assert.equal(pickCoverImage(["/all.jpg"], map, "Red"), "/all.jpg");
  assert.equal(pickCoverImage([], map, " GREEN "), "/green.jpg");
  assert.equal(hasColorPhoto({ ...map, Red: ["/green.jpg"] }, { color: "Red" }), false);
  const v = { color: "Green", region: "M/L" };
  assert.deepEqual(pickVariantImages([], { ...map, [variantImageKey(v)]: ["/strap.png"] }, v), ["/strap.png"]);
  assert.equal(hasColorPhoto(map, {color:"Green"}), true);
});

test("fallback photos fill gaps while preserving editor photos and source dimensions", () => {
  const photos = catalogFinishes("samsung-galaxy-z-flip8", { Pink: ["/editor.png"] });
  assert.equal(photos?.Pink[0], "/editor.png");
  assert.ok(photos?.Mint[0].includes("flip8-mint"));
  for (const [file, b] of Object.entries(bounds)) {
    assert.ok(existsSync("public" + file), file);
    assert.ok(b.x >= 0 && b.y >= 0 && b.w > 0 && b.h > 0 && b.x+b.w <= b.width && b.y+b.h <= b.height, file);
  }
});

test("the 2026 Apple TV has a distinct lookup and an inquiry until priced", () => {
  const model = apple.find(item => item.slug === "apple-tv-4k-2026")!;
  const product = { name: model.model, brand: "Apple", slug: model.slug!, category: { name: "ТВ-приставки" } };
  const prior = { ...product, name: "Apple TV 4K (3-го поколения)", slug: "appletv-apple-tv-4k-128-3" };
  const variant = { memory: "128GB", color: "Black", region: null };
  for (const q of ["эпл тв 2026", "Apple TV 4K 2026", "Эппл ТВ 4К 128 ГБ 2026", "A3593"]) {
    const matcher = catalogSearch(q)!;
    assert.ok(matcher(product).accepts(variant), q);
    assert.ok(!matcher(prior).accepts(variant), q);
  }
  assert.ok(catalogInquiry(product.slug, null));
  assert.ok(!catalogInquiry(prior.slug, null));
  assert.ok(!catalogInquiry(product.slug, 1));
  assert.ok(existsSync("public/catalog/product-photos/apple-tv-4k/2026-siri-remote.png"));
});

test("Dyson enquiries never replace a priced offer or another category", () => {
  assert.equal(catalogInquiry("dyson-v15-detect", 50000), false);
  assert.equal(catalogInquiry("iphone-18-pro", null), false);
  for (const m of lineup.filter(m => m.group === "Dyson")) {
    assert.ok(m.slug && catalogInquiry(m.slug, null));
    for (const c of m.colors) assert.notEqual(colorToHex(c.match, m.slug!), "#c7c7cc", m.model);
  }
});
