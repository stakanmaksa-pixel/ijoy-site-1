import assert from "node:assert/strict";
import { test } from "node:test";
import { countMatches } from "../../src/lib/catalogFiltering";

const slug = "iphone-16-plus";
const iphone = {
  id: "plus", slug, name: "iPhone 16 Plus", status: "PUBLISHED", brand: "Apple",
  category: { name: "Телефоны", slug: "telefony" }, images: [], colorImages: null,
  specs: { "Память": "128 ГБ / 256 ГБ / 512 ГБ", "Процессор": "Apple A18" },
  variants: [
    { id: "large", memory: "512GB", color: "White", region: "2 SIM", price: 10000, inStock: true },
    { id: "medium", memory: "256GB", color: "Pink", region: "eSIM", price: 20000, inStock: true },
    { id: "blank", memory: null, color: "Pink", region: null, price: 30000, inStock: true },
    { id: "black", memory: "128GB", color: "Black", region: "SIM+eSIM", price: 65000, inStock: true },
    { id: "teal", memory: "128GB", color: "Teal", region: "eSIM", price: 67000, inStock: false },
  ],
};
const regular = { ...iphone, slug: "iphone-16", name: "iPhone 16", id: "regular" };

// Use the Prisma singleton's development hook before importing the server modules.
// The fake only reads local fixtures and never connects to a database.
const db = {
  product: {
    findMany: async () => [iphone],
    findUnique: async ({ where }: { where: { slug: string } }) => where.slug === slug ? iphone : regular,
  },
  productVariant: {
    findMany: async () => iphone.variants.map(variant => ({ ...variant, product: iphone })),
  },
};
Object.assign(globalThis, { prisma: db });
const catalog = import("../../src/lib/catalog");

test("iPhone 16 Plus uses only 128GB for price, card, filters and search", async () => {
  const { getCatalogResults, getCatalogFilterOptions, getProductsBySlugs } = await catalog;
  const { products, index } = await getCatalogResults({});
  assert.equal(products[0].minPrice, 65000);
  assert.equal(products[0].defaultVariantId, "black");
  assert.equal(products[0].variantCount, 2);
  assert.deepEqual(products[0].colors, ["Black", "Teal"]);
  assert.deepEqual(await getProductsBySlugs([slug]), products);
  assert.equal(countMatches(index, { memory: ["256GB"] }), 0);
  assert.equal(countMatches(index, { maxPrice: 50000 }), 0);
  assert.equal(countMatches(index, { memory: ["128GB"] }), 1);
  const options = await getCatalogFilterOptions({ productSlug: [slug] });
  assert.deepEqual(options.memory, ["128GB"]);
  assert.deepEqual(options.colors, ["Black", "Teal"]);
  assert.deepEqual(options.regions, ["SIM+eSIM", "eSIM"]);
  for (const filters of [{ search: "айфон 16 плюс 512" }, { memory: ["256GB"] }, { maxPrice: 50000 }]) {
    assert.deepEqual((await getCatalogResults(filters)).products, []);
  }
  const result = await getCatalogResults({ search: "iPhone 16 Plus 128 ГБ" });
  assert.equal(result.products[0].cardVariantId, "black");
});

test("detail, comparison and banners cannot expose larger capacities or alias old IDs", async () => {
  const { getProductBySlug, getDeviceCompareLineup, getFeaturedOffers, getPublishedOffer } = await catalog;
  const detail = await getProductBySlug(slug);
  assert.ok(detail);
  assert.equal(detail.minPrice, 65000);
  assert.deepEqual(detail.variants.map(v => v.id), ["black", "teal"]);
  assert.deepEqual(detail.variantAliases, {});
  assert.deepEqual(detail.specs, { "Память": "128 ГБ", "Процессор": "Apple A18" });
  const [comparison] = await getDeviceCompareLineup([slug]);
  assert.equal(comparison.minPrice, 65000);
  assert.equal(comparison.specs?.["Память"], "128 ГБ");
  assert.deepEqual(comparison.offers?.map(v => v.id), ["black", "teal"]);
  assert.equal(await getPublishedOffer(slug, { memory: "256GB", color: "Pink", region: "eSIM" }), null);
  assert.equal(await getFeaturedOffers(slug, "512GB", "2 SIM", ["White"]), null);
  const other = await getProductBySlug(regular.slug);
  assert.deepEqual(other?.variants, regular.variants);
  assert.deepEqual(other?.specs, regular.specs);
});

test("saved IDs in cart and favorites stay unavailable without a silent replacement", async () => {
  await catalog;
  const cart = await import("../../src/app/api/cart/route");
  const favorites = await import("../../src/app/api/favorites/route");
  for (const endpoint of [cart, favorites]) {
    const response = await endpoint.GET(new Request("http://localhost/?ids=large,teal,blank,medium,black"));
    const { items } = await response.json();
    assert.deepEqual(items.map((item: { variantId: string }) => item.variantId), ["teal", "black"]);
  }
});

test("no hidden price is advertised if all 128GB configurations disappear", async t => {
  const { getCatalogResults, getProductBySlug, getDeviceCompareLineup } = await catalog;
  const hidden = { ...iphone, variants: iphone.variants.slice(0, 3) };
  t.mock.method(db.product, "findMany", async () => [hidden]);
  t.mock.method(db.product, "findUnique", async () => hidden);
  const { products, index } = await getCatalogResults({});
  assert.deepEqual(products, []);
  assert.deepEqual(index, []);
  assert.equal(await getProductBySlug(slug), null);
  assert.deepEqual(await getDeviceCompareLineup([slug]), []);
});
