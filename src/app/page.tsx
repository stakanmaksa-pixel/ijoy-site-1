import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getCategoriesWithCounts, getFeaturedOffers, getProductsBySlugs } from "@/lib/catalog";
import { FeaturedPhone } from "@/components/FeaturedPhone";
import { ShopIcon } from "@/components/ShopIcon";
import { ProductCard } from "@/components/ProductCard";
import { HomeSections } from "@/components/HomeSections";
import s from "@/components/home.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: { absolute: "Айджой — магазин электроники" },
  description: "Смартфоны, ноутбуки, наушники и часы в магазине «Айджой». Выберите технику в каталоге или позвоните нам.",
};

const directions = [
  ["telefony", "Телефоны", "september-2026/iphone-18-pro-black.jpg"],
  ["planshety", "Планшеты", "ipad-air-11-m4/purple.jpg"],
  ["naushniki", "Наушники", "audio/airpods-pro-3.jpg"],
  ["chasy", "Часы", "apple-watches/apple-watch-series-11-jet-black.png"],
  ["igrovye-pristavki", "Приставки", "gaming-lifestyle/ps5-slim-disc-v2.png"],
  ["daisony", "Dyson", "september-2026/dyson-camerajet-ceramic-pink.jpg"],
];

export default async function HomePage() {
  const [featured, categories, selection] = await Promise.all([
    getFeaturedOffers("iphone-18-pro", "256GB", "eSIM", ["Glacier", "Black", "Burgundy", "Silver"]).catch(() => null),
    getCategoriesWithCounts().catch(() => []),
    getProductsBySlugs(["iphone-18-pro-max", "airpods-5-wireless", "samsung-galaxy-s26-ultra",
      "iphone-17-pro", "apple-watch-series-12", "iphone-air", "iphone-17", "iphone-16"]).catch(() => []),
  ]);
  const visible = directions.filter(([slug]) => categories.some(c => c.slug === slug && c.productCount));
  const picks = selection.filter(p => p.minPrice && p.hasStock && p.coverImage).slice(0, 4);
  const fallback = visible[0];
  // Keep the landing spot in the same column as the 3D viewer.
  const tiles = featured && fallback?.[0] === "telefony"
    ? [...visible.slice(1, 5), fallback, ...visible.slice(5)]
    : visible;

  return <div className={"shop-wrap " + s.home}>
    {featured ? <FeaturedPhone {...featured} /> :
      <section className={s.fallback}>
        <h1 className="shop-title">{fallback?.[1] ?? "Каталог техники"}</h1>
        <Link className="shop-primary" href={fallback ? "/catalog?category=" + fallback[0] : "/catalog"}>Перейти в каталог</Link>
        {fallback && <Image src={"/catalog/product-photos/" + fallback[2]} alt="" width={300} height={300} />}
      </section>}

    <section aria-labelledby="categories" className={s.categories}>
      <div className={s.heading}>
        <h2 className="shop-title" id="categories">Категории</h2>
        <Link href="/catalog#categories">Все категории <ShopIcon name="next" size={17} /></Link>
      </div>
      <div className={s.tiles} data-tiles="">
        {tiles.map(([slug, title, image]) =>
          <Link key={slug} href={"/catalog?category=" + slug} className={s.tile}>
            <span className={s.visual} data-phone-target={slug === "telefony" ? "" : undefined}>
              <Image alt="" src={"/catalog/product-photos/" + image} width={280} height={280} sizes="(max-width:767px) 25vw, 150px" />
            </span>
            <span>{title}</span>
          </Link>)}
      </div>
    </section>
    {!!picks.length && <section>
      <div className={s.heading}>
        <h2 className="shop-title">В наличии</h2>
        <Link href="/catalog?inStock=1">Все товары в наличии <ShopIcon name="next" size={17} /></Link>
      </div>
      <div className={s.grid}>{picks.map(product => <ProductCard key={product.id} {...product} />)}</div>
    </section>}
    <HomeSections />
  </div>;
}
