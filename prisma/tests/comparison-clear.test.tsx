import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { CompareTable } from "../../src/components/CompareTable";
import { clearComparison, comparisonHref, comparisonName, saveComparison, toggleComparison } from "../../src/lib/comparison";

const models = ["iphone-17", "iphone-18-pro", "apple-watch-series-12"].map(slug => ({
  slug, name: "Model " + slug, colors: [], images: [], colorImages: null, minPrice: null, hasStock: false, specs: null,
}));

test("comparison exposes a single clear action for one, two, three or unpublished models", () => {
  for (const count of [0, 1, 2, 3]) {
    const markup = renderToStaticMarkup(<CompareTable models={models.slice(0, count)} />);
    assert.equal((markup.match(/Очистить всё/g) ?? []).length, Number(count > 0));
    assert.equal((markup.match(/title="Убрать из сравнения"/g) ?? []).length, count);
  }
  assert.match(renderToStaticMarkup(<CompareTable models={[]} unavailable />), /Очистить всё/);
  assert.match(renderToStaticMarkup(<CompareTable models={models} updating />), /<button[^>]*disabled[^>]*>[^]*?Очистить всё/);
});

test("clearing removes only comparison keys and a new pick starts a fresh comparison", t => {
  const other = [["ijoy:cart:v1", "cart"], ["ijoy:favorites:v2", "favorites"]] as const;
  const storage = new Map<string, string>(other);
  const original = Object.getOwnPropertyDescriptor(globalThis, "window");
  t.after(() => {
    if (original) Object.defineProperty(globalThis, "window", original);
    else Reflect.deleteProperty(globalThis, "window");
  });
  Object.defineProperty(globalThis, "window", {configurable: true, value: {localStorage: {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
    removeItem: (key: string) => storage.delete(key),
  }}});
  saveComparison(models);
  const key = "ijoy:comparison:v1";
  assert.deepEqual(JSON.parse(storage.get(key)!), models.map(m => m.slug));
  assert.equal(comparisonName(models[1].slug), models[1].name);
  clearComparison();
  assert.deepEqual([...storage], other);
  assert.equal(comparisonHref([]), "/compare");
  toggleComparison("iphone-17");
  assert.equal(comparisonName("iphone-17"), "iPhone 17");
  assert.deepEqual(JSON.parse(storage.get(key)!), ["iphone-17"]);
  clearComparison(models);
  assert.deepEqual([...storage], other);
});
