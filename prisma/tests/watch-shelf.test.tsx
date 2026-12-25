import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { ProductCard } from "../../src/components/ProductCard";
import { WatchShelf } from "../../src/components/WatchShelf";
import { catalogFinishes } from "../../src/lib/catalogFinishPhotos";
import { hasColorPhoto, pickVariantImages, variantImageKey } from "../../src/lib/pickCoverImage";
import { variantCountLabel } from "../../src/lib/variantLabels";

const slug = "apple-watch-series-12";
const name = "Apple Watch Series 12";
const offer = { id: "sand", color: "Light Gold", memory: "42 мм", region: "Sand Sport Band S/M", price: 35000, inStock: true };

test("the model photo and button open all watches even for a filtered, sold-out or unpriced card", () => {
  for (const v of [offer, {...offer, price: null}, {...offer, inStock: false, price: null}]) {
    const html = renderToStaticMarkup(<ProductCard slug={slug} name={name} defaultVariantId={v.id}
      configuration={v} minPrice={v.price} hasStock={v.inStock} exactPrice watchOptionCount={23} />);
    assert.equal(html.split('href="/product/' + slug + '"').length - 1, 2);
    assert.doesNotMatch(html, /\?variant=|В корзину|request=price/);
    assert.match(html, /Выбрать вариант/);
    assert.match(html, /23 варианта/);
  }
  assert.equal(variantCountLabel(11), "11 вариантов");
  assert.equal(variantCountLabel(21), "21 вариант");
});

test("one photo card and exact offer link per configuration, including unavailable offers", () => {
  const variants = [{...offer, imageUrl: "/sand.png"},
    {...offer, id: "red", region: "Burgundy Sport Band S/M", price: null, inStock: false, imageUrl: "/red.png"}];
  const html = renderToStaticMarkup(<WatchShelf name={name} slug={slug} variants={variants} />);
  assert.equal(html.split("<article").length - 1, 2);
  for (const v of variants) {
    assert.ok(html.includes('href="/product/' + slug + '?variant=' + v.id + '"'));
    assert.ok(html.includes('src="' + v.imageUrl + '"'));
    assert.ok(html.includes(v.region));
  }
  assert.equal(html.split("В корзину").length - 1, 1);
});

test("Gold Sand has matching case photography without displacing Burgundy or a custom upload", () => {
  const red = "/catalog/product-photos/september-2026/apple-watch-series-12-light-gold.jpg";
  const gallery = { "Light Gold": [red] };
  for (const [size, strap] of [[42, "S/M"], [46, "S/M"], [46, "M/L"]]) {
    const v = {...offer, memory: size + " мм", region: "Sand Sport Band " + strap};
    const [photo] = pickVariantImages([], catalogFinishes(slug, gallery), v);
    assert.ok(photo.endsWith("sand-" + size + ".png") && existsSync("public" + photo));
    const edited = { ...gallery, [variantImageKey(v)]: ["/custom.jpg"] };
    assert.equal(pickVariantImages([], catalogFinishes(slug, edited), v)[0], "/custom.jpg");
  }
  assert.equal(pickVariantImages([], catalogFinishes(slug, gallery), {...offer, region: "Burgundy Sport Band S/M"})[0], red);
  assert.ok(hasColorPhoto({ Silver: ["/s.png"], [variantImageKey({color: "Silver"})]: ["/s.png"] }, { color: "Silver" }));
});
