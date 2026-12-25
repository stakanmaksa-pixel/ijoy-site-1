import Link from "next/link";
import { FavoriteButton } from "@/components/FavoriteButton";
import { CompareButton } from "@/components/CompareButton";
import { CatalogCardFooter, type CardConfiguration } from "@/components/CatalogCardFooter";
import { ProductPhoto } from "@/components/ProductPhoto";
import { CardMotion } from "@/components/DeviceMotion";
import { ProductPlaceholder } from "@/components/ProductPlaceholder";
import { catalogPhotoBounds, resolveCatalogPhoto } from "@/lib/catalogPhotos";
import { catalogTitle } from "@/lib/catalogLabels";
import { swatchStyle } from "@/lib/colorSwatch";
import type { ReactNode } from "react";

type Props = {
  name: string;
  slug: string;
  brand?: string | null;
  minPrice: number | null;
  hasStock: boolean;
  defaultVariantId: string | null;
  coverImage?: string | null;
  cardVariantId?: string | null;
  exactPrice?: boolean;
  configuration?: CardConfiguration | null;
  colors?: string[];
  singleResult?: boolean;
  watchOptionCount?: number;
  modelName?: string;
  title?: ReactNode;
};

export function ProductCard({
  name, slug, minPrice, hasStock, defaultVariantId, coverImage, cardVariantId,
  exactPrice = false, configuration, colors = [], singleResult = false, watchOptionCount = 0, modelName, title,
}: Props) {
  const id = cardVariantId ?? configuration?.id ?? defaultVariantId;
  const href = `/product/${slug}${id && !watchOptionCount ? `?variant=${encodeURIComponent(id)}` : ""}`;
  const device = coverImage && /^(macbook-(air|pro)-|airpods-(?!max)|apple-watch-)/.test(slug)
    ? resolveCatalogPhoto(coverImage, slug, configuration?.region) : null;
  const footer = <CatalogCardFooter href={href} name={name} slug={slug} price={minPrice} hasStock={hasStock}
    exactPrice={exactPrice} watchOptionCount={watchOptionCount} configuration={configuration?.id === id ? configuration : null} />;
  return (
    <article aria-label={name} data-single={singleResult || undefined}
      className={`@container relative flex h-full min-w-0 flex-col rounded-[20px] shop-card ${singleResult ? "sm:flex-row sm:items-center sm:px-8 sm:pb-6" : ""}`}>
      <Link href={href} prefetch={false}
        className="flex flex-1 flex-col rounded-[20px] pt-9 underline-offset-4 hover:underline">
        <div className="relative mx-auto aspect-square w-full max-w-[282px] overflow-hidden" data-card-photo>
          {coverImage
            ? <ProductPhoto src={coverImage} alt={name} slug={slug} region={configuration?.region} />
            : <ProductPlaceholder slug={slug} />}
          {device && <CardMotion key={device} slug={slug} src={device} bounds={catalogPhotoBounds(device)} />}
        </div>
        <span className="mx-auto -mt-2 mb-2 flex min-h-4 items-center gap-1" aria-hidden="true">
          {colors.length > 1 && colors.map(color => <span key={color} className="size-3 rounded-full border border-(--page)/30"
            title={color} style={swatchStyle(color, slug)} />)}
        </span>
        {!singleResult && <h3 className="my-1 min-h-[2.6em] px-3 text-center text-[15px] leading-[1.3] font-semibold text-balance wrap-anywhere transition-colors @[212px]:px-4 @[212px]:text-lg">
          {title ?? catalogTitle(name)}
        </h3>}
      </Link>
      <div data-card-tools className="pointer-events-none absolute inset-x-1 top-1 flex justify-between [&>button]:pointer-events-auto [&>button]:size-11">
        <CompareButton name={modelName ?? name} slug={slug} subtle />
        {id && <FavoriteButton variantId={id} overlay />}
      </div>
      {singleResult ? (
        <div className="flex flex-col sm:max-w-[50%] sm:flex-1 sm:pt-12">
          <h2 className="px-4 text-center text-lg leading-tight font-semibold text-balance wrap-anywhere sm:mb-2 sm:text-2xl">
            <Link href={href} prefetch={false} className="flex min-h-11 items-center justify-center underline-offset-4 hover:underline">{catalogTitle(name)}</Link>
          </h2>
          {footer}
        </div>
      ) : footer}
    </article>
  );
}
