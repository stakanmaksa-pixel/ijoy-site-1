import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getCategoriesWithCounts, getFeaturedOffers, getProductsBySlugs } from "@/lib/catalog";
import { FeaturedPhone } from "@/components/FeaturedPhone";
import { ShopIcon } from "@/components/ShopIcon";
import { ProductCard } from "@/components/ProductCard";
import { HomeSections } from "@/components/HomeSections";
import { DeviceMotion } from "@/components/DeviceMotion";
import s from "@/components/home.module.css";
import categoryStyles from "@/components/CategoryTiles.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: { absolute: "Айджой — магазин электроники" },
  description: "Смартфоны, ноутбуки, наушники и часы в магазине «Айджой». Выберите технику в каталоге или позвоните нам.",
};

const directions = [
  ["telefony", "Телефоны", "/catalog/product-photos/september-2026/iphone-18-pro-black.jpg"],
  ["noutbuki", "Ноутбуки", "/home/air-hero.jpg"],
  ["naushniki", "Наушники", "/catalog/product-photos/september-2026/airpods-5.jpg"],
  ["chasy", "Часы", "/catalog/product-photos/september-2026/apple-watch-series-12-night-blue.jpg"],
  ["planshety", "Планшеты", "/catalog/product-photos/ipad-air-11-m4/purple.jpg"],
  ["igrovye-pristavki", "Приставки", "/catalog/product-photos/gaming-lifestyle/ps5-slim-disc-v2.png"],
  ["daisony", "Dyson", "/catalog/product-photos/september-2026/dyson-camerajet-ceramic-pink.jpg"],
] as const;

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
  // The viewer is centred at 74% of the hero, whichever categories are in stock.
  const tiles = [...visible];
  if (featured && fallback?.[0] === "telefony") {
    tiles.shift();
    tiles.splice(Math.floor(visible.length * 0.74), 0, fallback);
  }

  return <div className={"shop-wrap " + s.home}>
    {featured ? <FeaturedPhone {...featured} /> :
      <section className={s.fallback}>
        <h1 className="shop-title">{fallback?.[1] ?? "Каталог техники"}</h1>
        <Link className="shop-primary" href={fallback ? "/catalog?category=" + fallback[0] : "/catalog"}>Перейти в каталог</Link>
        {fallback && <Image src={fallback[2]} alt="" width={300} height={300} />}
      </section>}

    <section aria-labelledby="categories" className={s.categories}>
      <div className={s.heading}>
        <h2 className="shop-title" id="categories">Категории</h2>
        <Link href="/catalog#categories">Все категории <ShopIcon name="next" size={17} /></Link>
      </div>
      <div className={s.tiles + " " + categoryStyles.grid} data-tiles="" data-count={tiles.length}>
        {tiles.map(([slug, title, image]) =>
          <Link key={slug} href={"/catalog?category=" + slug} className={s.tile} data-category={slug}>
            <span className={s.visual} data-phone-target={slug === "telefony" ? "" : undefined}>
              {slug === "noutbuki" || slug === "naushniki" || slug === "chasy"
                ? <DeviceMotion slug={slug} src={image} />
                : <Image alt="" src={image} width={280} height={280} sizes="(max-width:767px) 25vw, 150px" />}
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
