import { strict as assert } from "node:assert";
import test from "node:test";
import { dysonSections, dysonTypes } from "../../src/lib/dysonSections";
import types from "../../src/lib/dysonGroups.json";
import lineup from "../../src/lib/deviceLineup.json";
import { catalogHref, readCatalogQuery } from "../../src/lib/catalogFiltering";

test("the Dyson shelf and colour guide have the same 26 models in eight sections", () => {
  const rows = lineup.filter(item => item.group === "Dyson");
  const sections = dysonSections(rows);
  assert.deepEqual(sections.map(s => s.name), dysonTypes);
  assert.deepEqual(sections.map(s => s.models.length), [4, 3, 3, 5, 4, 4, 2, 1]);
  assert.deepEqual(sections.flatMap(s => s.models.map(m => m.slug)).sort(), Object.keys(types).sort());
  for (const name of dysonTypes) {
    const url = new URL(catalogHref({ categorySlug: "daisony", search: name }), "https://example.test");
    const { filters } = readCatalogQuery(Object.fromEntries(url.searchParams));
    assert.equal(filters.search, name);
    assert.equal(filters.categorySlug, "daisony");
  }
});

test("empty groups disappear, in-group order is stable, and future models are retained", () => {
  const rows = [{ slug: "dyson-v15-detect" }, { slug: "future" }, { slug: "dyson-camerajet" }, { slug: "dyson-gen5detect-absolute" }];
  const sections = dysonSections(rows);
  assert.deepEqual(sections.map(s => s.models), [[rows[0], rows[3]], [rows[2]], [rows[1]]]);
  assert.deepEqual(dysonSections([]), []);
});
