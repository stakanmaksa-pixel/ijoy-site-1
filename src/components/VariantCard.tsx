import { ProductCard } from "@/components/ProductCard";
import type { CardConfiguration } from "@/components/CatalogCardFooter";
import { variantLabel } from "@/lib/variantLabels";

export function VariantCard({ slug, variant, imageUrl }: {
  slug: string;
  variant: CardConfiguration;
  imageUrl?: string | null;
}) {
  return <ProductCard name={variantLabel(variant, slug)} slug={slug} minPrice={variant.price}
    hasStock={variant.inStock} defaultVariantId={variant.id} exactPrice coverImage={imageUrl}
    configuration={variant} />;
}
