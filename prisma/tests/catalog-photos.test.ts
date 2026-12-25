import { strict as assert } from "node:assert";
import { test } from "node:test";
import { existsSync, readFileSync } from "node:fs";
import { catalogPhotoStyle, resolveCatalogPhoto, withCatalogFallback } from "../../src/lib/catalogPhotos";
import { pickVariantImages } from "../../src/lib/pickCoverImage";
import { colorToHex } from "../../src/lib/colorSwatch";
import outlines from "../../src/lib/catalogOutlines.json";

test("the six iPhone 14 covers use the correct Apple finish and real transparency", () => {
  const cases = [
    ["Yellow", "legacy-bd5938a3d3"], ["Red", "restore-3703c7a5f0"], ["Blue", "restore-b55847ebc2"],
    ["Purple", "restore-17aedabcda"], ["Starlight", "restore-b32d2802b5"], ["Midnight", "restore-7ea9531cc6"],
  ];
  for (const [color, id] of cases) {
    const source = "/uploads/products/iphone-14/" + id + "-01.webp";
    const photo = pickVariantImages([], { [color]: [source] }, {color})[0];
    assert(photo.includes("/apple-original/iphone-14-" + color.toLowerCase() + "-select-"));
    assert.equal(readFileSync("public" + photo)[25], 6, "PNG must have an alpha channel");
    assert.equal(resolveCatalogPhoto(photo), photo);
    assert.deepEqual(catalogPhotoStyle(photo), {});
  }
  assert.notEqual(colorToHex("Blue", "iphone-14"), colorToHex("Blue", "iphone-15"));
});

test("Mac Studio fallback is limited to the exact model and never replaces an upload", () => {
  const orig = ["/uploads/products/mac-studio-m4-max/owner.jpg"];
  assert.equal(withCatalogFallback("mac-studio-m4-max", orig), orig);
  assert.deepEqual(withCatalogFallback("mac-studio-m3-ultra", []), []);
  const [photo] = withCatalogFallback("mac-studio-m4-max", []);
  assert(existsSync("public" + photo));
});

test("all CSS silhouettes are local, match their resolution and leave editor photos alone", () => {
  const custom = "/uploads/products/iphone-14/new-cover.jpg";
  assert.equal(resolveCatalogPhoto(custom), custom);
  assert.deepEqual(catalogPhotoStyle(custom), {});
  for (const [source, id] of Object.entries(outlines)) {
    assert.match(id, /^[a-f0-9]{16}$/);
    const url = "/catalog/outlines/" + id + ".svg";
    assert(catalogPhotoStyle(source).mask?.toString().includes(url));
    assert(existsSync("public" + url));
    assert.match(readFileSync("public" + url, "utf8"), /viewBox="0 0 \d+ \d+"/);
  }
});
