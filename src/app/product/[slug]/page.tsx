import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProductBySlug, getProductsBySlugs } from "@/lib/catalog";
import { getCompatibleAccessoryBundle } from "@/lib/compatibleAccessories";
import { ProductDetail } from "@/components/ProductDetail";
import { ProductCard } from "@/components/ProductCard";
import { WatchShelf } from "@/components/WatchShelf";
import { pickVariantImages } from "@/lib/pickCoverImage";
import styles from "@/components/product.module.css";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return {};
  return { title: product.name };
}

function toSingle(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function ProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const compatibleBundle = getCompatibleAccessoryBundle(slug);
  const [product, compatibleAccessories] = await Promise.all([
    getProductBySlug(slug),
    compatibleBundle ? getProductsBySlugs(compatibleBundle.slugs) : Promise.resolve([]),
  ]);
  if (!product) notFound();

  const variantId = toSingle(sp.variant);
  const editId = toSingle(sp.edit);
  const resolveId = (id: string) => product.variantAliases[id] ?? id;
  // Старый региональный ID Samsung может быть алиасом. В корзине остаётся
  // исходный ID строки до явного подтверждения замены покупателем.
  const editableId = editId && product.variants.some(v => v.id === resolveId(editId)) ? editId : undefined;
  const request = toSingle(sp.request) === "price";
  const hasShelf = product.watchOptionCount > 1;
  const showShelf = hasShelf && !variantId && !editableId && !request;

  return (
    <div className={`shop-wrap ${styles.page}`}>
      <nav className={styles.crumbs} aria-label="Хлебные крошки">
        <Link href="/catalog">Каталог</Link>
        <span aria-hidden="true">/</span>
        <Link href={`/catalog?category=${encodeURIComponent(product.categorySlug)}`}>{product.categoryName}</Link>
        {hasShelf && !showShelf && <>
          <span aria-hidden="true">/</span>
          <Link href={`/product/${slug}`}>Все варианты {product.name}</Link>
        </>}
      </nav>
      {showShelf ? <WatchShelf key={slug} name={product.name} slug={slug}
        variants={product.variants.map(v => ({
          ...v, imageUrl: pickVariantImages(product.images, product.colorImages, v)[0] ?? null,
        }))} /> : <ProductDetail
        key={JSON.stringify([slug, variantId, editableId, request])}
        productName={product.name}
        productSlug={product.slug}
        description={product.description}
        variants={product.variants}
        initialVariantId={variantId ? resolveId(variantId) : undefined}
        editId={editableId}
        requestPrice={request}
        specs={product.specs}
        highlights={product.highlights}
        previousGenLabel={product.previousGenLabel}
        previousGenHighlights={product.previousGenHighlights}
        images={product.images}
        colorImages={product.colorImages}
      />}
      {!showShelf && compatibleBundle && compatibleAccessories.length > 0 && (
        <section className={styles.accessories}>
          <h2>{compatibleBundle.title}</h2>
          <p>{compatibleBundle.description}</p>
          <div className="catalog-product-grid">
            {compatibleAccessories.map(accessory => <ProductCard key={accessory.slug} {...accessory} />)}
          </div>
        </section>
      )}
    </div>
  );
}
