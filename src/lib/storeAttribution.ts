// This is the public counter ID, never a management credential. A blank
// Compose value selects it only for the verified shop domain. An explicit
// zero (or a mismatched production ID) disables tracking before hydration.
export const shopCounter = 116038750;
export const shopOrigin = "https://xn--80aigkc3a.xn--p1ai";
export function activeCounter(host: string | null, setting?: string, production = false): number {
  const domain = host?.toLowerCase().replace(/:443$/, "");
  const value = setting?.trim() ?? "";
  if (production && domain === new URL(shopOrigin).hostname) {
    return !value || value === String(shopCounter) ? shopCounter : 0;
  }
  // Isolated QA may opt in to a synthetic ID. Never reuse the shop counter.
  if (!host || !/^(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?$/i.test(host)) return 0;
  const n = /^[1-9]\d{0,14}$/.test(value) ? Number(value) : 0;
  return n === shopCounter ? 0 : n;
}

// Public routes are opt-in. Never use an arbitrary slug or 404 as a page address.
const pages = new Set([
  "/", "/blog", "/cart", "/catalog", "/catalog/apple", "/catalog/colors",
  "/catalog/iphone-special", "/compare", "/contacts", "/delivery", "/favorites",
  "/reviews", "/trade-in", "/warranty",
]);

export function measurementPath(path: string): string | null {
  if (pages.has(path)) return path;
  // Group detail pages without sending user-controlled path segments.
  if (path.length > 128 || /\d{7}/.test(path)) return null;
  const detail = /^\/(product|blog)\/[a-zA-Z0-9]+(?:-[a-zA-Z0-9]+)*$/.exec(path);
  if (!detail) return null;
  return detail[1] === "product" ? "/product" : "/blog/article";
}

export function configuredCampaign(id?: string) {
  return id && /^[1-9][0-9]{0,8}$/.test(id) ? id : undefined;
}

// Only the result may stay in memory while the visitor considers consent.
export function campaignQuery(search: string, campaignId?: string): string {
  if (!search || search.length > 4096) return "";
  const input = new URLSearchParams(search);
  const output = new URLSearchParams();
  function single(key: string) {
    const values = input.getAll(key);
    return values.length === 1 ? values[0] : undefined;
  }

  // Reject short numeric strings, including phone numbers (up to 15 digits).
  const click = single("yclid");
  if (click && /^[1-9][0-9]{15,19}$/.test(click)) output.set("yclid", click);

  // Treat the three fields as one controlled campaign, not as free text.
  const campaign = single("utm_campaign");
  if (single("utm_source") === "yandex" && single("utm_medium") === "cpc" && campaign &&
      (campaign === "ijoy_search_moscow" || campaign === configuredCampaign(campaignId))) {
    output.set("utm_source", "yandex");
    output.set("utm_medium", "cpc");
    output.set("utm_campaign", campaign);
  }
  const query = output.toString();
  return query ? "?" + query : "";
}
