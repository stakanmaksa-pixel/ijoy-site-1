import { strict as assert } from "node:assert";
import { test } from "node:test";
import { catalogSearch, phonesFirst } from "../../src/lib/catalogSearch";
import { countMatches, type Offer } from "../../src/lib/catalogFiltering";

const model = (name: string, brand = "Apple", category = "Телефоны") => ({
  name, slug: name.toLowerCase().replaceAll(" ", "-"), brand, category: { name: category },
});
const iphone = model("iPhone 17 Pro");
const variants = [
  { memory: "256GB", color: "Deep Blue", region: "eSIM" },
  { memory: "256GB", color: "Silver", region: "SIM+eSIM" },
  { memory: "512GB", color: "Deep Blue", region: "SIM+eSIM" },
  { memory: "1TB", color: "Cosmic Orange", region: "eSIM" },
];
const matches = (query: string) => variants.filter(catalogSearch(query)!(iphone).accepts);

test("known terms typed with the opposite keyboard layout and English categories", () => {
  for (const q of ["fqajy 17 ghj 256", "шзрщту 17 зкщ 256", "phones Apple 256", "смартфоны apple 256"]) {
    assert.deepEqual(matches(q), variants.slice(0, 2), q);
  }
  assert.deepEqual(matches("шзрщту 17 зкщ 128"), []);
});

test("Russian, English and mixed queries keep the model and the capacity together", () => {
  for (const q of ["айфон 17 про 256", " iPhone 17 Pro 256GB ", "айфон 17 Pro 256 ГБ", "iPhone17pro 256гб", "АЙФОН17ПРО 256"]) {
    assert.deepEqual(matches(q), variants.slice(0, 2), q);
  }
  assert.deepEqual(matches("iPhone 17 Pro 1 тб"), [variants[3]]);
  assert.deepEqual(matches("айфон 17 про 1024 GB"), [variants[3]]);
  assert.deepEqual(matches("iPhone 17 Pro 128"), []);
  assert.deepEqual(matches("iPhone 17 Pro Max"), []);
});

test("eSIM, physical SIM and two SIM cards are distinct, even with Cyrillic spellings", () => {
  for (const q of ["еСИМ", "eSIM", "е-сим"]) assert.deepEqual(matches(q), [variants[0], variants[3]], q);
  for (const q of ["SIM + eSIM", "сим+есим", "сим есим", "сим плюс есим", "nano-sim + eSIM", "1 SIM + eSIM"]) {
    assert.deepEqual(matches(q), [variants[1], variants[2]], q);
  }
  assert.deepEqual(matches("2 сим"), []);
  assert.ok(catalogSearch("2 SIM")!(iphone).accepts({ ...variants[1], region: "2 SIM" }));
});

test("a color in either language must belong to the requested storage and SIM", () => {
  for (const q of ["синий 256 esim", "айфон 17 про Deep Blue 256", "256 гб тёмно-синий", "iPhone 17 Pro, 256, Deep Blue, eSIM"]) {
    assert.deepEqual(matches(q), [variants[0]], q);
  }
  assert.deepEqual(matches("256 синий сим+есим"), []);
  assert.deepEqual(matches("оранжевый 1 ТБ"), [variants[3]]);
  assert.deepEqual(matches("silver 256"), [variants[1]]);
  const index = [{ ...iphone, offers: matches("айфон 17 Pro 256").map<Offer>(v => [v.memory, v.color, v.region, 90000, true]) }];
  assert.equal(countMatches(index, { shade: ["Синий"], region: ["SIM+eSIM"] }), 0);
  assert.equal(countMatches(index, { shade: ["Синий"], region: ["eSIM"] }), 1);
});

test("Samsung RAM, laptop chips and capacities are matched on the selected version", () => {
  const samsung = model("Samsung Galaxy S26 Ultra", "Samsung");
  const offer = { memory: "12/256GB", color: "Black", region: null };
  for (const q of ["самсунг с26 ультра 12/256 чёрный", "Samsung S26 Ultra 256", "самсунг галакси s26 256 гб"]) {
    assert.ok(catalogSearch(q)!(samsung).accepts(offer), q);
  }
  assert.equal(catalogSearch("самсунг 8/256")!(samsung).accepts(offer), false);
  const mac = model("MacBook Air 13", "Apple", "Ноутбуки");
  const version = { memory: "512GB", color: "Midnight", region: "M5, 16GB, 2026" };
  for (const q of ["макбук эйр 13 м5 16/512", "MacBook Air M5 13", "мак бук Air 13 512 ГБ"]) {
    assert.ok(catalogSearch(q)!(mac).accepts(version), q);
  }
  assert.equal(catalogSearch("макбук m4")!(mac).accepts(version), false);
});

test("headphones, tablets and non-Apple lines support mixed spelling", () => {
  for (const [q, name, brand, category] of [
    ["эйрподс про 3", "AirPods Pro 3", "Apple", "Наушники"],
    ["Air подсы Pro 3", "AirPods Pro 3", "Apple", "Наушники"],
    ["айпад эйр 11", "iPad Air 11", "Apple", "Планшеты"],
    ["гугл Pixel 11 про", "Google Pixel 11 Pro", "Google", "Телефоны"],
    ["самсунг s26 плюс", "Samsung Galaxy S26+", "Samsung", "Телефоны"],
  ]) {
    assert.equal(catalogSearch(q)!(model(name, brand, category)).constrained, false, q);
  }
});

test("model ranking and alternative links do not override the requested generation", () => {
  const query = catalogSearch("айфон 17 про 8 тб")!;
  assert.ok(query(iphone).rank < query(model("iPhone 17 Pro Max")).rank);
  assert.ok(query(iphone).suggest);
  assert.equal(query(model("iPhone 17")).suggest, false);
  assert.equal(query(model("iPhone 18 Pro")).suggest, false);
  assert.equal(catalogSearch("айфон неизвестный")!(iphone).suggest, false);
  assert.equal(catalogSearch("   "), null);
  assert.deepEqual(matches("%_!"), []);
  const categories = ["desktop", "chasy", "telefony", "noutbuki"].map(slug => ({ slug }));
  assert.deepEqual(categories.sort(phonesFirst).map(c => c.slug), ["telefony", "desktop", "chasy", "noutbuki"]);
});
