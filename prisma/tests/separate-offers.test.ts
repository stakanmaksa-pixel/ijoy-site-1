import assert from "node:assert/strict";
import { test } from "node:test";
import { parsePriceListText, separateOffer } from "../../src/lib/priceImport";
import { planMatchedPriceUpdates } from "../../src/lib/priceImportBulk";

const regular = "iPhone 17 256 Black 🇮🇳 1 Sim + eSim - 80.000₽";
test("an introductory explanation does not hide the rest of the price list", () => {
  const intro = "В прайсе появились iPhone CPO, CPO REPACK и ASIS\n• ASIS — обменные iPhone в оригинальной коробке.";
  assert.equal(parsePriceListText(intro + "\n" + regular).length, 1);
});
test("separates special offers from automatic and existing price batches", () => {
  assert.equal(separateOffer(regular.replace("Black", "Black НЕАКТИВ")), false);
  for (const mark of ["CPO", "CPO REPACK", "AS IS", "ASIS", "Demo CPO", "(Актив, новый)", "(вскрыт)", "царапанная коробка", "2 Sim + eSim"]) {
    const rawLine = regular.replace(" - ", " " + mark + " - ");
    assert.equal(parsePriceListText(rawLine + "\n" + regular).length, 1, mark);
    const plan = planMatchedPriceUpdates([{id:"a",matchedVariantId:"b",parsedModel:"iPhone",parsedPrice:"50000",rawLine}]);
    assert.deepEqual(plan, {lineIds:[],variants:[]});
  }
});
test("a condition heading cannot change ordinary prices", () => {
  const block = "CPO REPACK\n" + regular + "\n[[PRICE_SOURCE_BOUNDARY]]\n" + regular;
  assert.equal(parsePriceListText(block).length, 1);
});
