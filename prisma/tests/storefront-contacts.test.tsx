import { test } from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import ContactsPage from "../../src/app/contacts/page";
import { Footer } from "../../src/components/Footer";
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
    assert(!html.includes("https://vk.ru/") && !html.includes("https://t.me/ijoyru"));
    assert(!html.includes("<form") && !html.includes("api/orders"));
    assert(!html.includes("example-selection"));
  }
  assert(product(null).includes("Уточнить цену"));
  assert(product(113400).includes("256 ГБ") && product(113400).includes("eSIM"));
});

test("contacts and footer share the exact public Telegram and VK destinations", () => {
  const links = ["https://t.me/ijoyshop", "https://t.me/ijoyru", "https://vk.ru/iphonejoy"];
  for (const section of [<ContactsPage key="page" />, <Footer key="footer" />]) {
    const html = renderToStaticMarkup(section);
    assert(html.includes('href="tel:+79852179135"'));
    const group = html.match(/<nav[^>]*aria-label="Telegram и ВКонтакте"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
    assert(group, "contact navigation is labelled for both services");
    const anchors = [...group.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>/g)];
    assert.deepEqual(anchors.map(match => match[1]), links);
    for (const [anchor] of anchors) {
      assert(anchor.includes('target="_blank"') && anchor.includes('rel="noopener noreferrer"'));
    }
    assert(group.includes("Сообщество ВКонтакте"));
  }
});
