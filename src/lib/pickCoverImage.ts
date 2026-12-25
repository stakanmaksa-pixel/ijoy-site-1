// Вынесено из catalog.ts в отдельный модуль без серверных зависимостей
// (никакого prisma/pg) — эта функция чисто вычислительная, поэтому её можно
// безопасно импортировать и в клиентские компоненты (например CompareTable),
// не затягивая за собой драйвер БД в бандл для браузера.

// Старый импорт Air использовал широкие баннеры с маленьким планшетом.
// Предметные фото поставляются вместе с сайтом, поэтому исправление не
// требует повторной синхронизации БД. Пользовательские фото не заменяем.
import { resolveCatalogPhoto } from "./catalogPhotos";

function resolveProductImage(url: string): string {
  const legacyAir = url.match(/^\/uploads\/products\/(ipad-air-(?:11|13)-m4)\/official-v1-(blue|purple|space-gray|starlight)\.jpg$/);
  return legacyAir
    ? `/catalog/product-photos/${legacyAir[1]}/${legacyAir[2]}.jpg`
    : resolveCatalogPhoto(url);
}

// Только у модели без выбранного цвета обложкой может стать первый вариант.
export function pickCoverImage(
  images: string[],
  colorImages: Record<string, string[]> | null,
  preferredColor?: string | null,
): string | null {
  return pickVariantImages(images, colorImages, { color: preferredColor })[0] ?? null;
}

export type VariantImageSelector = {
  memory?: string | null;
  color?: string | null;
  region?: string | null;
};

// colorImages исторически хранит изображения по цвету. Для часов одного
// цвета этого недостаточно: в рамках одного корпуса есть разные ремешки и
// размеры. Точный составной ключ позволяет привязать фото к модификации,
// не меняя схему БД и сохраняя совместимость со старыми товарами.
export function variantImageKey(variant: VariantImageSelector): string {
  return `variant:${variant.memory ?? ""}::${variant.color ?? ""}::${variant.region ?? ""}`;
}

const normalize = (color?: string | null) => color?.trim().toLowerCase();

function colorKey(key: string) {
  return normalize(key.startsWith("variant:") ? key.slice("variant:".length).split("::")[1] : key);
}

function variantPhotos(gallery: Record<string, string[]>, variant: VariantImageSelector) {
  const exact = gallery[variantImageKey(variant)];
  if (exact?.length) return exact;
  const color = normalize(variant.color);
  if (!color) return [];
  return Object.entries(gallery).find(([key, list]) => normalize(key) === color && list?.length)?.[1] ?? [];
}

// Several legacy imports assigned a single model photo to every colour.
// Such a photo may illustrate the model, but cannot confirm the finish.
export function hasColorPhoto(gallery: Record<string, string[]> | null | undefined, variant: VariantImageSelector) {
  if (!gallery || !variant.color) return false;
  const photo = variantPhotos(gallery, variant)[0];
  if (!photo) return false;
  return !Object.entries(gallery).some(([key, list]) =>
    colorKey(key) && colorKey(key) !== normalize(variant.color) && list?.[0] === photo);
}

export function pickVariantImages(
  images: string[],
  colorImages: Record<string, string[]> | null,
  variant?: VariantImageSelector | null,
): string[] {
  const resolveVariantImage = (url: string) => resolveCatalogPhoto(resolveProductImage(url), undefined, variant?.region);
  if (variant && colorImages) {
    const matches = variantPhotos(colorImages, variant);
    if (matches.length) return matches.map(resolveVariantImage);
    if (variant.color) {
      // Some old "general" covers are copied from a specific colour.
      const other = new Set(Object.entries(colorImages)
        .filter(([key]) => colorKey(key) && colorKey(key) !== normalize(variant.color))
        .flatMap(([, urls]) => urls ?? []).map(resolveVariantImage));
      return images.map(resolveVariantImage).filter(url => !other.has(url));
    }
  }
  if (images.length) return images.map(resolveVariantImage);
  if (colorImages) {
    for (const list of Object.values(colorImages)) {
      if (list?.length) return list.map(resolveVariantImage);
    }
  }
  return [];
}
