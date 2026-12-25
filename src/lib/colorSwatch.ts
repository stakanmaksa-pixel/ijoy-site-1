// Цвет модификации → его "физический" вид для кружка-свотча в выборе
// модификации (ProductOrder.tsx). Точное совпадение по названию (без учёта
// регистра) → эвристика по ключевым словам внутри названия → серая
// заглушка, если ничего не подошло.

import { PHONE_COLORS } from "./phoneColors";
import modelSwatches from "./modelSwatches.json";
import finishGradients from "./finishGradients.json";

// Brand finish selectors and sRGB samples of the exact product, see docs/finishes.md.
const samples: Record<string, Record<string, string>> = modelSwatches;
const gradients: Record<string, Record<string, string[]>> = finishGradients;

const EXACT: Record<string, string> = {
  "copper/nickel": "#ab7257", "pitch black": "#000000", "dark tortoise": "#583820",
  "shiny cosmic blue": "#203447", "shiny asteroid grey": "#757475", "shiny transparent grey": "#9b9b9d",
  "matte black": "#272727", "shiny black": "#171717", camo: "#737371", neon: "#00b8dc",
  "slate titanium": "#565456", "awesome lilac": "#dccce1", "blush": "#e8d0d0", "indigo": "#596680",
  citrus: "#dddc8c", turquoise: "#35b6b9", "chroma indigo": "#554aa0", brown: "#6b4332",
  sage: "#b4c294", "mist blue": "#a2b9dc", "cosmic orange": "#f77e2d", ultramarine: "#93a5eb",
  burgundy: "#6f3444", glacier: "#cadfe8", "night sky": "#222c3b", "star white": "#f0efed",
  blueberry: "#46558f", "french gray": "#928f86", "captain blue": "#182c4c", mauve: "#8b6670",
  "ceramic ultra blue": "#243ccb", "ceramic pink": "#e7c8c2", "dark bronze": "#59412f",
  "light gold": "#d9cdb4", "radiant gold": "#caa458", "pearl white": "#f4f0e9", "night blue": "#202b45",
  "modern black": "#242426", "feather sand white": "#eeeae2", "denim blue": "#8fc9df",
  "ice berry purple": "#9b7483",
  ...Object.fromEntries(Object.entries(PHONE_COLORS).map(([key,[,hex]])=>[key,hex])),
  // Approximate on-screen swatches; keep manufacturer colour names in the DB.
  obsidian: "#303030", "obsidian (matte)": "#303030", frost: "#dce6e7",
  pistachio: "#d3ddad", hibiscus: "#df889e", canyon: "#c77858",
  olive: "#788365", fog: "#d6dcd9", berry: "#ab3859", rye: "#877a66",
  "moonstone gray": "#7d7d80", "platinum silver": "#d8dadd", gray: "#85858a",
  "coral red": "#d78b88", "slate black": "#3a3b3a", "moss green": "#6d765d",
  "orchid purple": "#867195", "titanium gray": "#8d8c88", "titanium silver": "#c7c8c7",
  "titanium color": "#bdb5a6", "mint green": "#c0d1b7",
  "alpine pink": "#e2c9c7", "ice blue": "#c2d6e1", "venture green": "#849b78",
  "starlit green": "#a4bab0", "opal white": "#eeeee7", "deep violet": "#726589",
  "deep blue": "#50698b", "glacier blue": "#bad7e0", "mist purple": "#bab2d1",
  "forest green": "#497467", "mocha brown": "#937a67",
  black: "#1c1c1e",
  white: "#f5f5f7",
  silver: "#e3e4e6",
  gold: "#e8d5b0",
  graphite: "#4b4b4d",
  midnight: "#1b1b2b",
  starlight: "#f0e6d8",
  "space gray": "#535154",
  "space grey": "#535154",
  "space black": "#2d2d2f",
  titanium: "#8a8a8d",
  "natural titanium": "#8a8a8d",
  "blue titanium": "#4f5b66",
  "white titanium": "#e6e2da",
  "black titanium": "#3b3a38",
  "desert titanium": "#b5a186",
  blue: "#3f6fb5",
  navy: "#1c2b4a",
  "light blue": "#a9c4e0",
  "icy blue": "#bcd6e8",
  red: "#b5342f",
  "product red": "#b5342f",
  pink: "#e8c2c8",
  purple: "#7d6b9e",
  lavender: "#c9c1e0",
  violet: "#8a76b0",
  "deep purple": "#5b5877",
  green: "#5c7a5e",
  "alpine green": "#546a56",
  mint: "#a3c9b8",
  yellow: "#e8d16a",
  orange: "#d97a3f",
  coral: "#e0836a",
  cream: "#efe6d2",
  beige: "#dccbb0",
  "rose gold": "#e6c2bb",
  "sierra blue": "#a9c0d8",
  "phantom black": "#1c1c1e",
  "phantom silver": "#dcdde0",
  "phantom violet": "#7d6f9c",
  "awesome black": "#1c1c1e",
  "awesome white": "#f5f5f7",
  "awesome navy": "#1c2b4a",
  "awesome lavender": "#c9c1e0",
  "awesome lime": "#c7d94a",
  "awesome graphite": "#4b4b4d",
  "awesome iceblue": "#bcd6e8",
  "awesome mint": "#a3c9b8",
};

const KEYWORDS: [RegExp, string][] = [
  [/black|черн|чёрн|graphite/i, "#1c1c1e"],
  [/white|бел|starlight|cream/i, "#f2f0ea"],
  [/silver|серебр/i, "#dcdde0"],
  [/gold|золот/i, "#e8d5b0"],
  [/rose/i, "#e6c2bb"],
  [/navy|тёмно.?син|темно.?син/i, "#1c2b4a"],
  [/blue|голуб|син/i, "#4f7cb5"],
  [/green|зелен|зелён|mint|мят/i, "#5c8a68"],
  [/purple|violet|фиолет|лавандов|lavender/i, "#8a76b0"],
  [/red|красн/i, "#b5342f"],
  [/pink|розов/i, "#e0aab5"],
  [/orange|coral|оранж|персик/i, "#d9824f"],
  [/yellow|желт|жёлт/i, "#e0c355"],
  [/gray|grey|сер(?!ебр)/i, "#8e8e93"],
  [/beige|беж/i, "#dccbb0"],
];

// В прайсах производителей названия часто приходят по-английски. В базе
// сохраняем оригинал (он нужен менеджеру и для точной модификации), а
// покупателю показываем понятный русский вариант с оригиналом в скобках.
const RUSSIAN_NAMES: Record<string, string> = {
  "cosmic orange": "Космический оранжевый", "mist blue": "Туманный голубой",
  sage: "Шалфей", ultramarine: "Ультрамарин",
  burgundy: "Бордовый", glacier: "Ледниковый", "night sky": "Ночное небо", "star white": "Звёздный белый",
  blueberry: "Черничный", "french gray": "Французский серый", "captain blue": "Капитанский синий", mauve: "Розовато-лиловый",
  "ceramic ultra blue": "Керамический ультрасиний", "ceramic pink": "Керамический розовый",
  "dark bronze": "Тёмная бронза", "light gold": "Светлое золото", "radiant gold": "Сияющее золото",
  "pearl white": "Жемчужно-белый", "night blue": "Ночной синий", "modern black": "Современный чёрный",
  "feather sand white": "Песочно-белый", "denim blue": "Джинсовый синий", "ice berry purple": "Ледяной ягодно-фиолетовый",
  ...Object.fromEntries(Object.entries(PHONE_COLORS).map(([key,[label]])=>[key,label])),
  obsidian: "Обсидиан", "obsidian (matte)": "Матовый обсидиан", frost: "Иней",
  pistachio: "Фисташковый", hibiscus: "Гибискус", canyon: "Каньон",
  olive: "Оливковый", fog: "Туман", berry: "Ягодный", gray: "Серый", rye: "Ржаной",
  "moonstone gray": "Лунный серый", "platinum silver": "Платиновый серебристый",
  "coral red": "Коралловый красный", "slate black": "Сланцевый чёрный",
  "moss green": "Зелёный мох", "orchid purple": "Фиолетовая орхидея",
  "titanium gray": "Серый титан", "titanium silver": "Серебристый титан",
  "titanium color": "Титановый", "mint green": "Мятный зелёный",
  "alpine pink": "Альпийский розовый", "ice blue": "Ледяной голубой", "venture green": "Зелёный",
  "starlit green": "Звёздный зелёный", "opal white": "Опаловый белый", "deep violet": "Тёмно-фиолетовый",
  "deep blue": "Тёмно-синий", "glacier blue": "Ледниковый голубой", "mist purple": "Туманный фиолетовый",
  "forest green": "Лесной зелёный", "mocha brown": "Коричневый мокко",
  black: "Чёрный", white: "Белый", silver: "Серебристый", gold: "Золотой",
  graphite: "Графитовый", midnight: "Тёмная ночь", starlight: "Сияющая звезда",
  "space gray": "Серый космос", "space grey": "Серый космос", titanium: "Титан",
  "space black": "Чёрный космос",
  "natural titanium": "Натуральный титан", "blue titanium": "Синий титан",
  "white titanium": "Белый титан", "black titanium": "Чёрный титан",
  "desert titanium": "Пустынный титан", blue: "Синий", navy: "Тёмно-синий",
  "light blue": "Голубой", "icy blue": "Ледяной голубой", red: "Красный",
  "product red": "Красный (PRODUCT)RED", pink: "Розовый", purple: "Фиолетовый",
  lavender: "Лавандовый", violet: "Фиолетовый", "deep purple": "Тёмно-фиолетовый",
  green: "Зелёный", "alpine green": "Альпийский зелёный", mint: "Мятный",
  yellow: "Жёлтый", orange: "Оранжевый", coral: "Коралловый", cream: "Кремовый",
  beige: "Бежевый", "rose gold": "Розовое золото", "sierra blue": "Сьерра-синий",
  "phantom black": "Фантомный чёрный", "phantom silver": "Фантомный серебристый",
  "phantom violet": "Фантомный фиолетовый", "awesome black": "Классный чёрный",
  "awesome white": "Классный белый", "awesome navy": "Классный тёмно-синий",
  "awesome lavender": "Классный лавандовый", "awesome lime": "Классный лаймовый",
  "awesome graphite": "Классный графитовый", "awesome iceblue": "Классный ледяной голубой",
  "awesome mint": "Классный мятный", teal: "Бирюзовый", desert: "Пустынный",
};

export function colorLabel(name: string | null | undefined): string {
  if (!name) return "";
  const russian = RUSSIAN_NAMES[name.trim().toLowerCase()];
  return russian ? `${russian} (${name})` : name;
}

// Median sRGB of the housing on the matching catalogue photos, excluding the
// camera, display, logo and edges. A photo reference, not a physical colour standard.
const proPhoto = {"glacier":"#a3acbb","burgundy":"#47282e","black":"#1c1c1e","silver":"#d1d1d1"};
const iphone16Photo = { pink: "#eca2d3", teal: "#a2c8c9", black: "#414141", white: "#f6f6f4", ultramarine: "#879be4" };
const iphone17ProPhoto = { silver: "#ebece9", "deep blue": "#3c3f4e", "cosmic orange": "#f58240" };
const BY_MODEL: Record<string, Record<string, string>> = {
  "iphone-13": { midnight: "#161d26" },
  "iphone-14": { yellow: "#fbe267", midnight: "#1a2128", starlight: "#f8f3ef", red: "#ec0625", blue: "#9eb2c4", purple: "#e5dceb" },
  "iphone-15": { blue: "#f4f8f9", black: "#4c4e50" },
  "iphone-15-plus": { blue: "#f4f8f9", pink: "#ffe8e7", green: "#f4f9ea" },
  "iphone-15-pro": { "blue titanium": "#494f54", "natural titanium": "#a09d97" },
  "iphone-16": iphone16Photo,
  "iphone-16-plus": iphone16Photo,
  "iphone-16e": { black: "#3c3f3e", white: "#f6f6f4" },
  "iphone-16-pro": { "white titanium": "#eaeaea", "desert titanium": "#dec5b6", "natural titanium": "#c3bdb6" },
  "iphone-16-pro-max": { "black titanium": "#474747", "white titanium": "#eaeaea", "desert titanium": "#e2c7b8", "natural titanium": "#c4beb8" },
  "iphone-17": { sage: "#b6c197", black: "#5b5c5c", white: "#f6f6f4", lavender: "#ebdfee", "mist blue": "#aab9ce" },
  "iphone-17e": { pink: "#ffebeb", black: "#3f3f3f", white: "#f6f6f4" },
  "iphone-17-pro": iphone17ProPhoto,
  "iphone-17-pro-max": iphone17ProPhoto,
  "iphone-air": { blue: "#e2ebf1", gold: "#f4f1eb", black: "#383838", white: "#f2f2f2" },
  "iphone-duo": { "night sky": "#252e38", "star white": "#cbcac6" },
  "iphone-18-pro": proPhoto,
  "iphone-18-pro-max": proPhoto,
  "ipad-air-11-m4": {"purple":"#d3cbd6","blue":"#bfd1d3","space gray":"#787679","starlight":"#d7d0c8"},
  "ipad-air-13-m4": {"purple":"#d7cfda","blue":"#c4d6d8","space gray":"#79777a","starlight":"#dcd5cd"},
};

export function colorToHex(name: string | null | undefined, slug?: string): string {
  if (!name) return "#c7c7cc";
  const key = name.trim().toLowerCase();
  const sample = slug && (samples[slug]?.[key] ?? BY_MODEL[slug]?.[key]);
  if (typeof sample === "string" && sample) return sample;
  if (EXACT[key]) return EXACT[key];
  for (const [re, hex] of KEYWORDS) {
    if (re.test(key)) return hex;
  }
  return "#c7c7cc"; // не удалось распознать цвет — серая заглушка
}

export function swatchStyle(name: string | null | undefined, slug?: string) {
  const stops = slug && name && gradients[slug]?.[name.trim().toLowerCase()];
  return {
    backgroundColor: colorToHex(name, slug),
    backgroundImage: stops ? `linear-gradient(165deg, ${stops.join(", ")})` : undefined,
  };
}
