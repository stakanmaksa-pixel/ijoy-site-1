import { variantImageKey } from "./pickCoverImage";

// Colour-specific catalogue photos for older imports. Leave editor uploads
// and photos attached to a particular SKU intact.
const air = { "Sky Blue": "air-sky-blue", Starlight: "air-starlight", Midnight: "air-midnight", Silver: "air-silver" };
const pro = { "Space Black": "pro-space-black", Silver: "pro-silver" };
const stock: Record<string, Record<string, string>> = {
  "samsung-galaxy-s25-plus": { "Silver Shadow": "s25-silver", "Icy Blue": "s25-blue", Navy: "s25-navy", Mint: "s25-mint" },
  "samsung-galaxy-z-fold8": { Graphite: "fold8-graphite", Cream: "fold8-cream", Lavender: "fold8-lavender", Pistachio: "fold8-pistachio" },
  "samsung-galaxy-z-flip8": { Graphite: "flip8-graphite", Cream: "flip8-cream", Pink: "flip8-pink", Mint: "flip8-mint" },
  "macbook-air-13-m5": air, "macbook-air-15-m5": air,
  "macbook-air-13-m4": air, "macbook-air-15-m4": air, "macbook-air-15-2025-m4": air,
  "macbook-pro-14-m5": pro, "macbook-pro-16-m5": pro,
};

export function catalogFinishes(slug: string, value: unknown): Record<string, string[]> | null {
  const gallery = value as Record<string, string[]> | null;
  if (slug === "apple-watch-series-12" &&
      gallery?.["Light Gold"]?.[0] === "/catalog/product-photos/september-2026/apple-watch-series-12-light-gold.jpg") {
    // The colour-only cover has a Burgundy strap. Apple Store MJED4, MJEN4 and MJEP4 use Sand.
    const result = { ...gallery };
    for (const [size, strap] of [[42, "S/M"], [46, "S/M"], [46, "M/L"]] as const) {
      const key = variantImageKey({ memory: size + " мм", color: "Light Gold", region: "Sand Sport Band " + strap });
      if (!result[key]?.length) result[key] = [`/catalog/product-photos/apple-watches/series12-light-gold-sand-${size}.png`];
    }
    return result;
  }
  if (slug === "dyson-airwrap-complete-long-hs05" && !gallery?.["Copper/Nickel"]?.length) {
    return { ...gallery, "Copper/Nickel": ["/catalog/product-photos/dyson/legacy-hs05.png"] };
  }
  if (!Object.hasOwn(stock, slug)) return gallery;
  const result = { ...gallery };
  for (const [color, file] of Object.entries(stock[slug])) {
    if (!Object.keys(result).some(key => key.toLowerCase() === color.toLowerCase() && result[key]?.length)) {
      result[color] = [`/catalog/product-photos/finishes/${file}.jpg`];
    }
  }
  return result;
}
