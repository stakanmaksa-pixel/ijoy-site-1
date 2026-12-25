import Link from "next/link";
import { CartButton } from "@/components/CartButton";
import { CatalogInquiry } from "@/components/CatalogInquiry";
import { dysonInquiry } from "@/lib/dysonInquiry";
import { formatPrice } from "@/lib/format";
import { memoryLabel, variantLabel } from "@/lib/variantLabels";

export type CardConfiguration = {
  id: string;
  price: number | null;
  inStock: boolean;
  memory: string | null;
  color: string | null;
  region: string | null;
};

const action = "flex min-h-11 w-full max-w-[320px] items-center justify-center rounded-xl px-1.5 py-2 text-center text-sm leading-tight font-semibold transition-colors @[212px]:text-[15px]";
const primary = action + " bg-accent text-(--on-accent) hover:bg-(--accent-hover)";
const secondary = action + " bg-(--selected) text-accent hover:bg-accent hover:text-(--on-accent) hover:shadow-(--lime-edge)";

export function CatalogCardFooter({ href, name, slug, price, hasStock, exactPrice, configuration }: {
  href: string; name: string; slug: string; price: number | null;
  hasStock: boolean; exactPrice: boolean; configuration?: CardConfiguration | null;
}) {
  const priced = price != null && price > 0;
  const inquiry = dysonInquiry(slug, price);
  const details = exactPrice && configuration && (configuration.memory || configuration.color || configuration.region)
    ? variantLabel(configuration, slug)
    : memoryLabel(configuration?.memory);
  return (
    <div className="flex flex-col items-center px-2.5 pb-3 @[212px]:px-4 @[212px]:pb-4">
      {details && !name.includes(details) && <p className="mb-1.5 text-center text-sm leading-snug wrap-anywhere text-(--card-muted)">{details}</p>}
      {(priced || hasStock) && <div className="flex min-h-7 items-center">
        {priced
          ? <p className="text-[17px] font-bold tabular-nums @[212px]:text-[21px]">
              {!exactPrice && <span className="text-sm font-medium">от </span>}{formatPrice(price)}
            </p>
          : <p className="text-sm font-medium text-(--card-muted) @[212px]:text-base">Цена по запросу</p>}
      </div>}
      <p className={`mb-3 min-h-5 text-sm ${hasStock ? "font-medium text-(--page)" : "text-(--card-muted)"}`}>
        {inquiry ? "По запросу" : hasStock ? "В наличии" : "Нет в наличии"}
      </p>
      {!priced && (hasStock || inquiry) && configuration ? (
        <CatalogInquiry className={secondary} name={name} slug={slug} configuration={configuration} showProductLink={!exactPrice} />
      ) : priced && exactPrice && hasStock && configuration?.inStock && configuration.price === price ? (
        <CartButton variantId={configuration.id} compact className={primary} />
      ) : (
        <Link prefetch={false} href={!priced && hasStock ? href + (href.includes("?") ? "&" : "?") + "request=price" : href}
          className={priced && hasStock ? primary : secondary}>
          {!hasStock ? "Подробнее" : !priced ? "Уточнить цену" : exactPrice ? "Подробнее" : "Выбрать вариант"}
        </Link>
      )}
    </div>
  );
}
