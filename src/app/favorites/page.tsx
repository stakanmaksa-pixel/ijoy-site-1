"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PageHero } from "@/components/PageHero";
import { ProductCard } from "@/components/ProductCard";
import { ShopIcon } from "@/components/ShopIcon";
import { toggleFavorite, useFavoriteVariantIds } from "@/lib/favorites";



type FavoriteItem = {
  variantId: string;
  memory: string | null;
  color: string | null;
  region: string | null;
  price: number | null;
  inStock: boolean;
  productSlug: string;
  productName: string;
  brand: string | null;
  imageUrl: string | null;
};

export default function FavoritesPage() {
  const ids = useFavoriteVariantIds();
  const idsKey = ids.join(",");
  const [snapshot, setSnapshot] = useState<{ key: string; items: FavoriteItem[]; error: boolean }>({ key: "", items: [], error: false });

  useEffect(() => {
    if (!idsKey) return;
    const controller = new AbortController();
    fetch("/api/favorites?ids=" + encodeURIComponent(idsKey), { signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error("favorites_unavailable");
        return response.json();
      })
      .then(data => setSnapshot({ key: idsKey, items: data.items ?? [], error: false }))
      .catch(() => {
        if (!controller.signal.aborted) setSnapshot({ key: idsKey, items: [], error: true });
      });
    return () => controller.abort();
  }, [idsKey]);

  const missing = ids.filter(id => !snapshot.items.some(item => item.variantId === id));
  return <>
    <PageHero title="Избранное" />
    <div className="shop-wrap pb-12">
      {!idsKey ? <section className="shop-panel px-5 py-12 text-center">
        <div className="mb-5 flex justify-center"><ShopIcon name="heart" size={40} /></div>
        <h2 className="font-display text-xl font-medium">Здесь пока пусто</h2>
        <p className="mt-2 text-(--muted)">Нажмите на сердечко, чтобы сохранить выбранную комплектацию.</p>
        <Link href="/catalog" className="shop-primary mt-6">В каталог</Link>
      </section> : snapshot.key !== idsKey ? <p role="status">Загружаем избранное…</p> :
        snapshot.error ? <p role="alert">Не удалось загрузить избранное. Обновите страницу, чтобы повторить попытку.</p> :
        <div className="grid gap-3 min-[360px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 lg:gap-4">
          {snapshot.items.map(item => (
            <ProductCard key={item.variantId} name={item.productName} slug={item.productSlug}
              coverImage={item.imageUrl} minPrice={item.price} hasStock={item.inStock}
              defaultVariantId={item.variantId} exactPrice configuration={{ ...item, id: item.variantId }} />
          ))}
          {missing.map(id => <div key={id} className="shop-panel p-4">
            <p>Этого варианта больше нет в каталоге.</p>
            <button type="button" className="min-h-11 font-semibold underline underline-offset-4" onClick={() => toggleFavorite(id)}>Убрать из избранного</button>
          </div>)}
        </div>}
    </div>
  </>;
}
