"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PageHero } from "@/components/PageHero";
import { StorePhone } from "@/components/StorePhone";
import { removeFromCart, setCartQuantity, useCart } from "@/lib/cart";
import { formatPrice } from "@/lib/format";

type CartItem = {
  variantId: string; memory: string | null; color: string | null; region: string | null;
  price: number | null; inStock: boolean; productSlug: string; productName: string; brand: string | null; imageUrl: string | null;
};

const label = (item: CartItem) => [item.memory, item.color, item.region].filter(Boolean).join(" · ") || "Стандарт";

export default function CartPage() {
  const lines = useCart();
  const idsKey = lines.map((line) => line.variantId).join(",");
  const [items, setItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let cancelled = false;
    if (!idsKey) { setItems([]); setLoading(false); return; }
    setLoading(true);
    fetch(`/api/cart?ids=${encodeURIComponent(idsKey)}`).then((res) => res.json()).then((data) => {
      if (!cancelled) setItems(data.items ?? []);
    }).catch(() => { if (!cancelled) setItems([]); }).finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [idsKey]);

  const lineById = new Map(lines.map((line) => [line.variantId, line]));
  const total = items.reduce((sum, item) => sum + (item.price ?? 0) * (lineById.get(item.variantId)?.quantity ?? 0), 0);
  const itemCount = lines.reduce((sum, line) => sum + line.quantity, 0);
  const itemWord = itemCount % 10 === 1 && itemCount % 100 !== 11
    ? "товар"
    : itemCount % 10 >= 2 && itemCount % 10 <= 4 && (itemCount % 100 < 12 || itemCount % 100 > 14)
      ? "товара"
      : "товаров";

  return <div>
    <PageHero title="Корзина Айджой" highlight="Корзина" />
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      {loading ? <p className="text-sm text-zinc-500">Загружаем корзину…</p> : items.length === 0 ? <section className="rounded-3xl border border-zinc-200 bg-zinc-50 px-6 py-12 text-center sm:px-10"><div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-2xl shadow-sm">🛍️</div><h2 className="mt-5 font-display text-2xl font-semibold text-foreground">Корзина пока пуста</h2><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-zinc-600">Добавьте понравившийся гаджет — здесь можно будет выбрать количество и уточнить заказ по телефону.</p><Link href="/catalog" className="mt-6 inline-flex rounded-full bg-brand px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-dark">Вернуться в каталог</Link></section> : <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <section className="space-y-3">
          {items.map((item) => {
            const quantity = lineById.get(item.variantId)?.quantity ?? 1;
            return <article key={item.variantId} className="flex gap-4 rounded-2xl border border-zinc-200 p-3 sm:p-4">
              <Link href={`/product/${item.productSlug}?variant=${item.variantId}`} className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-zinc-50">{item.imageUrl ? <img src={item.imageUrl} alt="" loading="lazy" decoding="async" className="h-full w-full object-contain" /> : <span className="text-xs text-zinc-400">Фото</span>}</Link>
              <div className="min-w-0 flex-1"><div className="text-xs uppercase tracking-wide text-zinc-400">{item.brand}</div><Link href={`/product/${item.productSlug}?variant=${item.variantId}`} className="font-medium text-foreground hover:text-accent">{item.productName}</Link><div className="mt-1 text-sm text-zinc-500">{label(item)}</div>{(!item.inStock || item.price == null) && <div className="mt-1 text-xs text-[#d86451]">Эту позицию сейчас можно уточнить по телефону.</div>}<div className="mt-3 flex flex-wrap items-center justify-between gap-3"><div className="flex items-center rounded-full border border-zinc-200"><button type="button" onClick={() => setCartQuantity(item.variantId, quantity - 1)} className="px-3 py-1.5 text-lg text-zinc-600">−</button><span className="min-w-8 text-center text-sm">{quantity}</span><button type="button" onClick={() => setCartQuantity(item.variantId, quantity + 1)} className="px-3 py-1.5 text-lg text-zinc-600">+</button></div><div className="flex items-center gap-4"><span className="font-semibold">{item.price != null ? formatPrice(item.price * quantity) : "Уточняйте у менеджера"}</span><button type="button" onClick={() => removeFromCart(item.variantId)} className="text-sm text-zinc-500 hover:text-[#f95d51]">Удалить</button></div></div></div>
            </article>;
          })}
        </section>
        <aside className="h-fit rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm lg:sticky lg:top-28 sm:p-7">
          <div className="flex items-end justify-between gap-4 border-b border-zinc-100 pb-5"><div><span className="font-display text-xl font-semibold">Итого</span><p className="mt-1 text-sm text-zinc-500">{itemCount} {itemWord} в корзине</p></div><span className="font-display text-2xl font-semibold text-brand">{formatPrice(total)}</span></div>
          <div className="mt-4 grid gap-2 rounded-2xl bg-zinc-50 p-3 text-xs leading-5 text-zinc-600"><p><span className="font-semibold text-foreground">Самовывоз:</span> подтвердим наличие и время с менеджером.</p><p><span className="font-semibold text-foreground">Доставка:</span> адрес и точную стоимость согласуем по телефону.</p></div>
          <div className="mt-5"><StorePhone label="Заказать по телефону" /></div>
        </aside>
      </div>}
    </div>
  </div>;
}
