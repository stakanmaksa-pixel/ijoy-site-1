import { test } from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { CallbackForm } from "../../src/components/CallbackForm";
import { ProductOrder } from "../../src/components/ProductOrder";
import { CONTACTS } from "../../src/lib/contacts";

test("help and product dialogs keep the phone and Telegram contact channels", () => {
  const sample = { id: "example-selection", memory: "256GB", color: "Black", region: "eSIM", inStock: true };
  const help = renderToStaticMarkup(<CallbackForm title="Помощь" source="test" />);
  const product = (price: number | null) => renderToStaticMarkup(<ProductOrder productSlug="iphone-18-pro"
    productName="iPhone 18 Pro" selected={{ ...sample, price }} onClose={() => {}} />);
  for (const html of [help, product(113400), product(null)]) {
    assert(html.includes('href="' + CONTACTS.phoneHref + '"'));
    assert(html.includes('href="' + CONTACTS.telegramChatUrl + '"'));
    assert(!html.includes("<form") && !html.includes("api/orders"));
    assert(!html.includes("example-selection"));
  }
  assert(product(null).includes("Уточнить цену"));
  assert(product(113400).includes("256 ГБ") && product(113400).includes("eSIM"));
});
