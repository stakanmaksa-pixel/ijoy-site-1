import { colorFamily } from "./catalogFiltering";
import { colorLabel } from "./colorSwatch";
import dysonGroups from "./dysonGroups.json";

type Model = { name: string; slug: string; brand: string | null; category: { name: string } };
type Variant = { memory: string | null; color: string | null; region: string | null };

// Keep official product names and URLs intact. Aliases only affect the comparison.
const aliases = new Map(Object.entries({
  айфон: "iphone", айфоны: "iphone", айфона: "iphone", aifon: "iphone", ayfon: "iphone", iphon: "iphone",
  эпл: "apple", эппл: "apple", апл: "apple", тв: "tv", "4к": "4k",
  айпад: "ipad", айпэд: "ipad", макбук: "macbook", макбуки: "macbook", makbuk: "macbook", macbuk: "macbook",
  мак: "mac", эйр: "air", аир: "air", эир: "air",
  вотч: "watch", воч: "watch", дуо: "duo", нео: "neo", мини: "mini", про: "pro", макс: "max",
  ультра: "ultra", плюс: "plus", лайт: "lite", серия: "series",
  самсунг: "samsung", галакси: "galaxy", гэлэкси: "galaxy",
  гэлакси: "galaxy", фолд: "fold", флип: "flip", таб: "tab", пиксель: "pixel", гугл: "google",
  сяоми: "xiaomi", ксиаоми: "xiaomi", сиаоми: "xiaomi", реалми: "realme", поко: "poco", редми: "redmi",
  хуавей: "huawei", хуавэй: "huawei", хонор: "honor", ванплас: "oneplus", сони: "sony",
  дайсон: "dyson", гармин: "garmin", маршалл: "marshall", мета: "meta", самсунги: "samsung",
  стайлеры: "стайлер", фены: "фен", пылесосы: "пылесос", роботы: "робот",
  выпрямители: "выпрямитель", очистители: "очиститель", щетки: "щетка", зубные: "зубная",
  эйрврап: "airwrap", эйррэп: "airwrap", суперсоник: "supersonic", коанда: "coanda",
  плейстейшн: "playstation", пс: "ps", иксбокс: "xbox", нинтендо: "nintendo", свитч: "switch",
  смартфон: "телефоны", смартфоны: "телефоны", ноут: "ноутбуки",
  телефон: "телефоны", phone: "телефоны", phones: "телефоны", smartphone: "телефоны", smartphones: "телефоны",
  ноутбук: "ноутбуки", laptop: "ноутбуки", laptops: "ноутбуки", headphones: "наушники", earbuds: "наушники",
  планшет: "планшеты", tablet: "планшеты", tablets: "планшеты", watches: "часы",
  airpods: "airpods", студио: "studio", студия: "studio", аймак: "imac", макмини: "macmini",
  серебро: "серебристый", графит: "графитовый", бордо: "бордовый", бургунди: "burgundy",
  блек: "black", блэк: "black", сильвер: "silver", оранж: "orange", grey: "gray",
}));

// Only correct a mistyped keyboard layout for a known term. Leave unknown
// model numbers, ordinary words and product data untouched.
const keyboardTerms = new Map<string, string>();
const keysEN = "qwertyuiop[]asdfghjkl;'zxcvbnm,.";
const keysRU = "йцукенгшщзхъфывапролджэячсмитьбю";
for (const word of new Set([...aliases.keys(), ...aliases.values(), "esim", "sim", "airpods", "watch"])) {
  if (word.length < 3) continue;
  const [from, to] = /^[a-z]+$/.test(word) ? [keysEN, keysRU] : [keysRU, keysEN];
  if ([...word].every(char => from.includes(char))) {
    const mistyped = [...word].map(char => to[from.indexOf(char)]).join("");
    if (!aliases.has(mistyped)) keyboardTerms.set(mistyped, word);
  }
}

function fixLayout(input: string) {
  return input.toLowerCase().replace(/[а-яёa-z]+/gu, word => keyboardTerms.get(word) ?? word);
}

function words(value: string) {
  const normal = value.normalize("NFKC").toLowerCase().replaceAll("ё", "е")
    .replace(/(?:ай|i)[\s-]*(?:ф[оo]н|ph[oо]ne)/gu, "iphone")
    .replace(/(?:мак|mac)[\s-]*(?:бук|book)/gu, "macbook")
    .replace(/(?:эйр|аир|air)[\s-]*(?:подсы?|pods)/gu, "airpods")
    .replace(/(iphone|айфон|ipad|айпад|macbook|макбук|airpods|эйрподс|pixel|пиксель|fold|фолд|flip|флип)(?=\d)/gu, "$1 ")
    .replace(/(\d)(?=pro|про|plus|плюс|ultra|ультра|max|макс|mini|мини)/gu, "$1 ")
    .replace(/(?:про|pro)\s*(?:макс|max)/gu, "pro max")
    .replace(/(?:^|\s)[аa]\s*(?=\d{2})/gu, " a")
    .replace(/(?:^|\s)(?:эс|с|s)\s*(?=\d{2})/gu, " s")
    .replace(/(?:^|\s)[мm]\s*(?=\d)/gu, " m")
    .replace(/(\d)е(?=\s|$)/gu, "$1e")
    .replace(/(?:^|\s)(?:пс|ps|playstation)\s*(?=\d)/gu, " playstation ")
    .replace(/(\d)\+/gu, "$1 plus");
  return (normal.match(/[\p{L}\d]+/gu) ?? []).map(word => aliases.get(word) ?? word);
}

function units(text: string) {
  return text.toLowerCase()
    .replace(/[,;·()]/gu, " ")
    .replace(/(\d+)\s*\/\s*(?=\d)/gu, "$1gb ")
    .replace(/(\d+)\s*(гб|gb|гигабайт(?:а|ов)?|тб|tb|терабайт(?:а|ов)?)(?!\p{L})/gu,
      (_, number, unit) => ` ${Number(number) * (/^[тt]/u.test(unit) ? 1024 : 1)}gb `)
    .replace(/(?:^|\s)(64|128|256|512|1024|2048|4096|8192)(?=\s|$)/gu, " $1gb ");
}

// A query for an eSIM-only device must never select the hybrid SIM+eSIM.
function simTokens(text: string) {
  return text.toLowerCase()
    .replace(/(^|[^\p{L}])(?:е|э|e)[\s-]*(?:сим|sim)(?!\p{L})/gu, "$1 esim ")
    .replace(/сим(?:ка|ки)?(?!\p{L})/gu, "sim")
    .replace(/(?:\b1\s*)?(?:nano[\s-]*)?sim\s*(?:\+|плюс|plus|и|\/)?\s*esim\b|\besim\s*\+\s*sim\b/gu, " hybridcard ")
    .replace(/(?:^|\s)(?:2|dual|две)\s*(?:nano[\s-]*)?sim\b/gu, " dualcard ")
    .replace(/\besim\b/gu, " embeddedcard ")
    .replace(/\b(?:nano[\s-]*)?sim\b/gu, " physicalcard ");
}

function matchesToken(value: string, token: string) {
  if (value === token) return true;
  if (/^\d+$/.test(token)) return value === token + "e" || value === token + "a";
  return token.length >= 2 && !/\d/.test(token) && token !== "air" && value.startsWith(token);
}

const isOption = (token: string) => /^(?:\d+gb|(?:embedded|hybrid|dual|physical)card)$/.test(token);
function canRelax(token: string) {
  return isOption(token) || colorFamily(token) !== token || colorLabel(token) !== token ||
    /^(?:deep|cosmic|темно|space|светло|light|natural|m\d+)$/.test(token);
}

/** Search is applied before building the public facet index. Query attributes,
 * checkboxes and price limits must all be satisfied by the very same variant. */
export function catalogSearch(query?: string) {
  const input = query?.trim();
  if (!input) return null;
  // Avoid running the product-by-product matcher on arbitrarily long URL input.
  const tokens = input.length > 256 ? [] : [...new Set(words(units(simTokens(fixLayout(input)))).filter(token => token !== "купить"))];
  const optional = new Set(tokens.filter(canRelax));
  const colors = new Map<string, string[]>();
  const attributes = new Map<string, string[]>();
  function offerWords({ memory, color, region }: Variant) {
    const key = `${memory ?? ""}\n${region ?? ""}`;
    if (!attributes.has(key)) {
      const options = words(units(simTokens(key)));
      if (options.includes("hybridcard") || options.includes("dualcard")) options.push("physicalcard");
      attributes.set(key, options);
    }
    if (color && !colors.has(color)) colors.set(color, words(`${colorLabel(color)} ${colorFamily(color)}`));
    return [...attributes.get(key)!, ...(color ? colors.get(color)! : [])];
  }
  return (product: Model) => {
    const name = words(product.name);
    const labels = [...name, ...words(`${product.brand ?? ""} ${product.slug} ${product.category.name}`)];
    if (product.slug === "apple-tv-4k-2026") labels.push("a3593", "a19", "4th", "generation");
    const dyson = (dysonGroups as Record<string, string>)[product.slug];
    if (dyson) {
      labels.push(...words(dyson));
      if (dyson === "Роботы") labels.push("пылесос");
      if (product.slug.includes("co-anda")) labels.push("coanda", "coanda2x");
      if (product.slug.includes("airsmooth")) labels.push("фен", "щетка");
      if (product.slug === "dyson-camerajet") labels.push("ирригатор");
    }
    const model = tokens.filter(token => !isOption(token) && labels.some(label => matchesToken(label, token)));
    const rest = tokens.filter(token => !model.includes(token));
    const exactName = name.every(word => model.includes(word) || word === "galaxy" || word === product.brand?.toLowerCase());
    return {
      // Exact model first, then its siblings, preserving catalog order on ties.
      rank: !model.length ? 2 : exactName ? 0 : 1,
      constrained: !tokens.length || rest.length > 0,
      suggest: model.length > 0 && rest.length > 0 && rest.every(token => optional.has(token)),
      accepts(variant: Variant) {
        if (!tokens.length) return false;
        if (!rest.length) return true;
        const options = offerWords(variant);
        return rest.every(token => options.some(option => matchesToken(option, token)));
      },
    };
  };
}

export function phonesFirst(a: { slug: string }, b: { slug: string }) {
  return Number(b.slug === "telefony") - Number(a.slug === "telefony");
}
