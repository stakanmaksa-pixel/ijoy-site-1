import { ProductCard } from "@/components/ProductCard";
import type { CardConfiguration } from "@/components/CatalogCardFooter";
import { memoryLabel, variantLabel } from "@/lib/variantLabels";
import { colorLabel } from "@/lib/colorSwatch";

export function VariantCard({ slug, variant, imageUrl, modelName }: {
  slug: string;
  modelName?: string;
  variant: CardConfiguration;
  imageUrl?: string | null;
}) {
  const finish = colorLabel(variant.color).replace(/ \([^)]+\)$/, "");
  const watchTitle = modelName && <>
    <span className="block">{[memoryLabel(variant.memory), finish].filter(Boolean).join(" · ") || modelName}</span>
    {variant.region && <span className="mt-1 mb-2 block text-sm font-medium">{variant.region}</span>}
  </>;
  return <ProductCard name={variantLabel(variant, slug)} slug={slug} minPrice={variant.price}
    hasStock={variant.inStock} defaultVariantId={variant.id} exactPrice coverImage={imageUrl}
    configuration={variant} modelName={modelName} title={watchTitle} />;
}
