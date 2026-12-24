import type { CatalogFilters } from "./catalog";
import { isIpadKeyboard, isSamsungPhone } from "./catalogPresentation";
import { colorLabel } from "./colorSwatch";

// Facets are public attributes only. Omit ids, prices from other categories,
// SKUs and supplier notes; keep variants separate for exact combinations.
export type Offer = [
  memory: string | null, color: string | null, region: string | null,
  price: number | null, inStock: boolean,
];
export type FacetProduct = { name: string; slug: string; brand: string | null; offers: Offer[] };

const families: [RegExp, string][] = [
  [/black|черн|obsidian|graphite|^midnight$|night sky|графит|чернил/, "Чёрный"],
  [/white|бел|frost|starlight|cream|arctic dawn|marble (mist|sands)/, "Белый"],
  [/silver|серебр/, "Серебристый"],
  [/pink|rose|розов|hibiscus|mauve/, "Розовый"],
  [/gold|золот/, "Золотой"],
  [/gray|grey|titanium|сер(?:ы|о)|slate|fog/, "Серый"],
  [/blue|син(?:и|е)|голуб|glacier|navy|cyan|бирюз|teal|midnight ocean|dry ice/, "Синий"],
  [/green|зелен|mint|мят|pistachio|olive|lime/, "Зелёный"],
  [/purple|lavender|violet|фиолет|лилов|сирен|лаванд/, "Фиолетовый"],
  [/\bred\b|красн|бургунд|burgundy|бордов|berry/, "Красный"],
  [/orange|coral|оранж|коралл|canyon/, "Оранжевый"],
  [/yellow|желт/, "Жёлтый"],
  [/brown|bronze|коричн|бронз|rye/, "Коричневый"],
  [/беж|beige|sand|песоч/, "Бежевый"],
];

export function colorFamily(color: string) {
  const name = color.trim().toLowerCase().replaceAll("ё", "е");
  return families.find(([pattern]) => pattern.test(name))?.[1] ?? colorLabel(color);
}

export function catalogMatcher(filters: CatalogFilters) {
  const { brand, productSlug, memory, color, shade, minPrice, maxPrice, onlyInStock } = filters;
  // Old Samsung phone URLs can have an obsolete region.
  const samsungOnly = productSlug?.length
    ? productSlug.every(isSamsungPhone)
    : filters.categorySlug === "telefony" && brand?.length === 1 && brand[0] === "Samsung";
  const region = samsungOnly ? undefined : filters.region;
  const hasVariantFilters = Boolean(memory?.length || color?.length || shade?.length || region?.length ||
    minPrice != null || maxPrice != null || onlyInStock);
  return {
    hasVariantFilters,
    model: (product: { slug: string; brand: string | null }) =>
      (!brand?.length || (product.brand != null && brand.includes(product.brand))) &&
      (!productSlug?.length || productSlug.includes(product.slug)),
    offer: ([size, finish, area, price, stock]: Offer) => {
      if (onlyInStock && !stock) return false;
      if (minPrice != null && (price == null || price < minPrice)) return false;
      if (maxPrice != null && (price == null || price > maxPrice)) return false;
      if (memory?.length && (!size || !memory.includes(size))) return false;
      if (region?.length && (!area || !region.includes(area))) return false;
      // Preserve exact legacy color links. New shade links match the whole family.
      if ((color?.length || shade?.length) &&
          !(finish && (color?.includes(finish) || shade?.includes(colorFamily(finish))))) return false;
      return true;
    },
  };
}

export function countMatches(index: FacetProduct[], filters: CatalogFilters) {
  const match = catalogMatcher(filters);
  return index.reduce((count, product) => {
    if (!match.model(product)) return count;
    // The catalog intentionally lists iPad keyboard finishes individually.
    if (isIpadKeyboard(product.slug)) return count + product.offers.filter(match.offer).length;
    return count + Number(!match.hasVariantFilters || product.offers.some(match.offer));
  }, 0);
}

export function productCount(value: number) {
  const units = value % 10;
  const teens = value % 100 >= 11 && value % 100 <= 14;
  const word = !teens && units === 1 ? "товар" : !teens && units >= 2 && units <= 4 ? "товара" : "товаров";
  return value + " " + word;
}

export type PriceSort = "asc" | "desc" | "";

type Params = Record<string, string | string[] | undefined>;

export function readCatalogQuery(params: Params) {
  const many = (key: string) => {
    const value = params[key];
    return [...new Set((Array.isArray(value) ? value : value ? [value] : []).filter(Boolean))];
  };
  const first = (key: string): string | undefined => many(key)[0];
  const price = (key: string) => {
    const value = Number(first(key));
    return Number.isFinite(value) && value >= 0 ? value : undefined;
  };
  const filters: CatalogFilters = {
    categorySlug: first("category"), search: first("q")?.trim(),
    brand: many("brand"), productSlug: many("product"), memory: many("memory"),
    shade: many("shade"), color: many("color"), region: many("region"),
    minPrice: price("minPrice"), maxPrice: price("maxPrice"), onlyInStock: first("inStock") === "1",
  };
  const sort = first("sort");
  return { filters, sort: sort === "asc" || sort === "desc" ? sort : "",
    page: Math.max(1, Math.trunc(Number(first("page"))) || 1) } as const;
}

export function catalogHref(filters: CatalogFilters, sort: PriceSort = "", page = 1) {
  const params = new URLSearchParams();
  if (filters.categorySlug) params.set("category", filters.categorySlug);
  if (filters.search) params.set("q", filters.search);
  for (const key of ["brand", "productSlug", "memory", "color", "shade", "region"] as const) {
    for (const value of filters[key] ?? []) params.append(key === "productSlug" ? "product" : key, value);
  }
  if (filters.minPrice != null) params.set("minPrice", String(filters.minPrice));
  if (filters.maxPrice != null) params.set("maxPrice", String(filters.maxPrice));
  if (filters.onlyInStock) params.set("inStock", "1");
  if (sort) params.set("sort", sort);
  if (page > 1) params.set("page", String(page));
  return params.size ? "/catalog?" + params.toString() : "/catalog";
}

export function byPrice(sort: Exclude<PriceSort, "">) {
  return (a: { minPrice: number | null }, b: { minPrice: number | null }) => {
    if (a.minPrice == null) return b.minPrice == null ? 0 : 1;
    if (b.minPrice == null) return -1;
    return sort === "asc" ? a.minPrice - b.minPrice : b.minPrice - a.minPrice;
  };
}
