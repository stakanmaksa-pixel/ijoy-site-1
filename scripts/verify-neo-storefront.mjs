import assert from "node:assert/strict";

const base = "https://айджой.рф";
const prices = {
  Silver: [68700, null],
  Blush: [68200, 78200],
  Citrus: [65700, null],
  Indigo: [66000, null],
};

async function page(path) {
  const response = await fetch(new URL(path, base), { cache: "no-store", signal: AbortSignal.timeout(20000) });
  assert.equal(response.status, 200, path + " — ошибка HTTP");
  return (await response.text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
}

const neo = await page("/product/macbook-neo-13");
assert.match(neo, /<title>[^<]*Айджой<\/title>/);
const cards = [...neo.matchAll(/<a\b[^>]*\bhref="\/product\/macbook-neo-13\?variant=[^"]+"[^>]*>([\s\S]*?)<\/a>/g)]
  .map(match => match[1].replace(/<[^>]+>/g, "|").replace(/&nbsp;|\s+/g, " "));
assert.equal(cards.length, 8, "На витрине должно быть восемь вариантов Neo");
for (const [color, pair] of Object.entries(prices)) {
  for (const [i, size] of ["256GB", "512GB"].entries()) {
    const matches = cards.filter(card => card.includes(color) && card.includes(size));
    const label = color + " " + size;
    assert.equal(matches.length, 1, label);
    assert.match(matches[0], /A18 Pro/, label);
    const price = pair[i];
    if (price === null) {
      assert(matches[0].includes("Уточняйте у менеджера") && !matches[0].includes("₽"), label);
    } else {
      const shown = matches[0].match(/\d[\d ]* ?₽/g) ?? [];
      assert.deepEqual(shown.map(text => Number(text.replace(/\D/g, ""))), [price], label);
    }
    console.log(label + " — " + (price === null ? "Уточняйте у менеджера" : price + " ₽"));
  }
}
for (const slug of ["iphone-18-pro", "iphone-18-pro-max"]) {
  const html = await page("/product/" + slug);
  assert.match(html, /<h1\b[^>]*>iPhone 18 Pro(?: Max)?<\/h1>/i);
  assert.doesNotMatch(html, /в наличии с 23 сентября/i);
}
for (const logo of ["/brand/logo.svg", "/brand/logo-light.svg"]) {
  assert((await page(logo)).includes("Айджой"), logo);
}
console.log("Проверка айджой.рф пройдена: восемь вариантов Neo, обе модели iPhone 18 и название магазина.");
