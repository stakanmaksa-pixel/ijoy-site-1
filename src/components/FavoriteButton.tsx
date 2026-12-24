"use client";

import { toggleFavorite, useIsFavorite } from "@/lib/favorites";

// Сердечко "добавить в избранное" — используется поверх карточек товара
// (ProductCard, VariantCard) и на странице товара. Привязано к id конкретной
// модификации (память+цвет+регион), а не к товару целиком — у одного айфона
// может быть избрана только чёрная 512ГБ версия, а не все подряд. Живёт
// внутри <Link>, поэтому обязательно останавливает всплытие клика, иначе
// вместо переключения избранного сработает переход по ссылке.
export function FavoriteButton({
  variantId,
  className = "",
  compact = false,
  overlay = false,
}: {
  variantId: string;
  className?: string;
  compact?: boolean;
  // Для фотографии товара: кнопка остаётся достаточно крупной для касания,
  // но выглядит легче, чем обычное сердечко в блоке с ценой.
  overlay?: boolean;
}) {
  const active = useIsFavorite(variantId);

  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleFavorite(variantId);
      }}
      aria-pressed={active}
      aria-label={active ? "Убрать из избранного" : "Добавить в избранное"}
      title={active ? "Убрать из избранного" : "Добавить в избранное"}
      className={`inline-flex size-11 shrink-0 items-center justify-center rounded-full transition-colors hover:text-accent ${overlay || compact ? "bg-(--surface)/95" : "bg-(--surface)"} ${active ? "text-accent" : "text-(--muted)"} ${className}`}
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill={active ? "currentColor" : "none"} stroke="currentColor"
        strokeWidth="1.8" aria-hidden="true" strokeLinejoin="round">
        <path d="M12 21C9 19 2 14 2 8.5A5.5 5.5 0 0 1 12 5.4 5.5 5.5 0 0 1 22 8.5C22 14 15 19 12 21Z" />
      </svg>
    </button>
  );
}
