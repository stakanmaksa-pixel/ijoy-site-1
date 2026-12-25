import { colorLabel } from "./colorSwatch";
import { isSmartGlassesSlug, smartGlassesVariantLabel, type SmartGlassesVariant } from "./smartGlasses";

export function variantCountLabel(count: number) {
  const form = new Intl.PluralRules("ru").select(count);
  return count + (form === "one" ? " вариант" : form === "few" ? " варианта" : " вариантов");
}

export function memoryLabel(value: string | null | undefined) {
  return (value ?? "").trim()
    .replace(/(\d)\s*(GB|ГБ|TB|ТБ|mm|мм)(?!\p{L})/giu, (_, digit, unit) =>
      `${digit} ${/^(GB|ГБ)$/i.test(unit) ? "ГБ" : /^(TB|ТБ)$/i.test(unit) ? "ТБ" : "мм"}`)
    .replace(/\s*\+\s*/g, " + ");
}

export function regionLabel(value: string | null | undefined) {
  return (value ?? "").trim()
    .replace(/sim\s*\+\s*esim/gi, "SIM + eSIM")
    .replace(/esim/gi, "eSIM")
    .replace(/^2\s*sim$/i, "2 SIM");
}

export function variantLabel(variant: SmartGlassesVariant & { productSlug?: string }, slug = variant.productSlug) {
  if (slug && isSmartGlassesSlug(slug)) return smartGlassesVariantLabel(variant);
  return [memoryLabel(variant.memory), colorLabel(variant.color), regionLabel(variant.region)]
    .filter(Boolean).join(" · ") || "Стандарт";
}
