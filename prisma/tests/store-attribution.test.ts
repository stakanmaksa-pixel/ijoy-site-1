import { test } from "node:test";
import assert from "node:assert/strict";
import { activeCounter, campaignQuery, configuredCampaign, measurementPath } from "../../src/lib/storeAttribution";

const click = "1234567890123456789";
const utm = "utm_source=yandex&utm_medium=cpc&utm_campaign=ijoy_search_moscow";

test("the approved counter belongs only to the production shop, never to a preview or another project", () => {
  const shop = new URL("https://айджой.рф").host;
  for (const host of [shop, shop.toUpperCase(), shop + ":443"]) {
    assert.equal(activeCounter(host, undefined, true), 116038750);
    assert.equal(activeCounter(host, "", true), 116038750);
    assert.equal(activeCounter(host, " 116038750 ", true), 116038750);
    assert.equal(activeCounter(host, "116038750", false), 0);
    for (const setting of ["0", "false", "invalid", "100490308", "98156919", "0116038750"]) {
      assert.equal(activeCounter(host, setting, true), 0);
    }
  }
  for (const host of [null, "", shop + ".invalid", "test." + shop, shop + ":3000", "iphonejoy.ru",
    "persiamoscowclub.ru", "localhost:3000", "127.0.0.1:8080", "[::1]", "another.example," + shop]) {
    assert.equal(activeCounter(host, undefined, true), 0);
    assert.equal(activeCounter(host, "116038750", true), 0);
  }
  assert.equal(activeCounter("127.0.0.1:3000", "19", true), 19);
  assert.equal(activeCounter("staging.example", "19", true), 0);
});

test("rebuild the approved campaign only, independent of filters or untrusted fields", () => {
  assert.equal(campaignQuery("?q=test&" + utm + "&yclid=" + click +
    "&utm_term=example&phone=79990000000&text=example&referrer=other&email=test%40example.org"),
  "?yclid=" + click + "&" + utm);
  assert.equal(campaignQuery("?" + utm), "?" + utm);
  assert.equal(campaignQuery("?yclid=" + click + "&yclid=" + click + "&" + utm), "?" + utm);
  assert.equal(campaignQuery("?yclid=" + click + "&" + utm + "&utm_campaign=bad"), "?yclid=" + click);
  assert.equal(campaignQuery("?" + utm + "&utm%5Fmedium=other"), "");
  assert.equal(campaignQuery("?" + utm + "&q=" + "a".repeat(4096)), "");
});

test("do not treat a telephone, free text, encoded separators or ambiguous values as a click", () => {
  for (const value of ["", "0", "9990000000", "79990000000", "89990000000", "%2B79990000000",
    "123456789012345", "123456789012345678901", "0" + click, click + "a", click + "%0a",
    click + "%26q%3Dname", "test%40example.com", click + "&%79clid=unexpected"]) {
    assert.equal(campaignQuery("?yclid=" + value), "");
  }
});

test("only an exact campaign tuple or an explicitly configured numeric campaign is allowed", () => {
  const numeric = utm.replace("ijoy_search_moscow", "123456789");
  assert.equal(campaignQuery(numeric), "");
  assert.equal(campaignQuery(numeric, "123456788"), "");
  assert.equal(campaignQuery(numeric, "123456789"), "?" + numeric);
  assert.equal(campaignQuery("utm_source=yandex&utm_medium=cpc"), "");
  for (const value of ["79990000000", "9990000000", "0", "01234", "test", "0x1234", "1e9", "1%0a"]) {
    assert.equal(configuredCampaign(value), undefined);
    assert.equal(campaignQuery(utm.replace("ijoy_search_moscow", value), value), "");
  }
  for (const input of [utm + "_name", utm + "%40example.org", utm.replace("cpc", "custom"),
    utm.replace("yandex", "unknown"), utm + "&utm_source=yandex", "utm_campaign=ijoy_search_moscow"]) {
    assert.equal(campaignQuery(input), "");
  }
});

test("only known public pages are measured and dynamic slugs never leave the site", () => {
  for (const path of ["/", "/catalog", "/catalog/apple", "/catalog/colors", "/catalog/iphone-special",
    "/blog", "/cart", "/compare", "/contacts", "/delivery", "/favorites", "/reviews", "/trade-in", "/warranty"]) {
    assert.equal(measurementPath(path), path);
  }
  assert.equal(measurementPath("/product/iphone-18-pro"), "/product");
  assert.equal(measurementPath("/blog/test-article"), "/blog/article");
  for (const path of ["/admin", "/ADMIN/login", "/api/orders", "/legal/privacy", "/unknown", "/%61dmin",
    "/product/79990000000", "/blog/name%40example.org", "//example.org", "/product/test/other",
    "/catalog?q=secret", "/product/test%2Fother", "/product/..", "/catalog#private", "/blog/" + "a".repeat(130)]) {
    assert.equal(measurementPath(path), null);
  }
});
