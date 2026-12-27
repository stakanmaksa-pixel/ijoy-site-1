"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PageHero } from "@/components/PageHero";
import { removeFromCart, setCartQuantity, useCart } from "@/lib/cart";
import { formatPrice } from "@/lib/format";
import { variantLabel } from "@/lib/variantLabels";
import { OrderContacts } from "@/components/ProductOrder";
import { ShopIcon } from "@/components/ShopIcon";
import { ProductPhoto } from "@/components/ProductPhoto";
import { ProductPlaceholder } from "@/components/ProductPlaceholder";

type CartItem = {
  variantId: string; memory: string | null; color: string | null; region: string | null;
  price: number | null; inStock: boolean; productSlug: string; productName: string; brand: string | null; imageUrl: string | null;
};

export default function CartPage() {
  const lines = useCart();
  const idsKey = lines.map((line) => line.variantId).join(",");
  const [snapshot, setSnapshot] = useState<{ key: string; items: CartItem[]; error: boolean }>({ key: "", items: [], error: false });
  const items = snapshot.key === idsKey ? snapshot.items : [];
  const loading = Boolean(idsKey && snapshot.key !== idsKey);

  useEffect(() => {
    let cancelled = false;
    if (!idsKey) return;
    fetch(`/api/cart?ids=${encodeURIComponent(idsKey)}`).then((res) => {
      if (!res.ok) throw new Error("cart_unavailable");
      return res.json();
    }).then((data) => {
      if (!cancelled) setSnapshot({ key: idsKey, items: data.items ?? [], error: false });
    }).catch(() => { if (!cancelled) setSnapshot({ key: idsKey, items: [], error: true }); });
    return () => { cancelled = true; };
  }, [idsKey]);

  const lineById = new Map(lines.map((line) => [line.variantId, line]));
  const unavailable = items.filter((item) => !item.inStock || !item.price || item.price <= 0);
  const total = items.reduce((sum, item) => sum + (item.price ?? 0) * (lineById.get(item.variantId)?.quantity ?? 0), 0);
  const itemCount = lines.reduce((sum, line) => sum + line.quantity, 0);
  const itemWord = itemCount % 10 === 1 && itemCount % 100 !== 11
    ? "товар"
    : itemCount % 10 >= 2 && itemCount % 10 <= 4 && (itemCount % 100 < 12 || itemCount % 100 > 14)
      ? "товара"
      : "товаров";

  const missing = lines.filter(line => !items.some(item => item.variantId === line.variantId));
  const needsCheck = Boolean(unavailable.length || missing.length);
  const message = missing.length ? undefined : [
    "Здравствуйте!",
    needsCheck ? "Подскажите, пожалуйста, цены и наличие." : "Хочу оформить заказ.",
    ...items.map(item => {
      const quantity = lineById.get(item.variantId)?.quantity ?? 1;
      return `${item.productName} · ${variantLabel(item)} — ${quantity} шт.`;
    }),
  ].join("\n");

  return <>
    <PageHero title="Корзина" />
    <div className="shop-wrap pb-12">
      {snapshot.key === idsKey && snapshot.error ? (
        <p role="alert" className="rounded-2xl bg-(--surface) p-5 text-(--error)">Не удалось загрузить товары. Корзина сохранена в браузере. Обновите страницу, чтобы попробовать ещё раз.</p>
      ) : loading ? <p role="status">Загружаем корзину…</p> : !lines.length ? (
        <section className="shop-panel px-5 py-12 text-center">
          <div className="mb-5 flex justify-center"><ShopIcon name="cart" size={40} /></div>
          <h2 className="font-display text-xl font-medium">Корзина пока пуста</h2>
          <p className="mt-2 text-(--muted)">Выберите устройство и добавьте нужную комплектацию.</p>
          <Link href="/catalog" className="shop-primary mt-6">В каталог</Link>
        </section>
      ) : <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(365px,1fr)] lg:grid-rows-[auto_1fr] lg:gap-x-7">
        <section className="min-w-0 space-y-4" aria-label="Выбранные товары">
          {items.map(item => {
            const quantity = lineById.get(item.variantId)?.quantity ?? 1;
            const href = "/product/" + item.productSlug + "?variant=" + encodeURIComponent(item.variantId);
            return <article key={item.variantId} className="grid grid-cols-[25%_minmax(0,1fr)] items-center gap-x-3 gap-y-2 rounded-[20px] shop-card p-4 sm:grid-cols-[160px_minmax(0,1fr)] sm:gap-x-6 sm:p-6">
              <Link href={href} aria-label={item.productName} className="shop-photo relative aspect-square sm:row-span-2">
                {item.imageUrl ? <ProductPhoto src={item.imageUrl} alt="" slug={item.productSlug} region={item.region} /> : <ProductPlaceholder slug={item.productSlug} compact />}
              </Link>
              <div className="min-w-0 wrap-anywhere">
                <h2 className="-mt-2 text-[17px] leading-tight font-bold sm:text-xl"><Link href={href} className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">{item.productName}</Link></h2>
                <p className="text-sm text-(--card-muted)">{variantLabel(item)}</p>
                {!item.inStock && <p className="mt-1 text-sm font-semibold text-(--page)">Нет в наличии</p>}
                <Link href={href + "&edit=" + encodeURIComponent(item.variantId)} className="inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4 hover:decoration-2">
                  Изменить вариант
                </Link>
              </div>
              <div className="col-span-2 flex flex-wrap items-center justify-between gap-1 border-t border-(--page)/20 pt-3 sm:col-span-1">
                <div data-quantity className="inline-flex items-center rounded-xl bg-(--page) text-foreground">
                  <button type="button" className="size-11 text-xl hover:text-accent disabled:opacity-40" aria-label="Уменьшить количество"
                    disabled={quantity <= 1} onClick={() => setCartQuantity(item.variantId, quantity - 1)}>−</button>
                  <span className="min-w-5 text-center font-semibold tabular-nums" aria-live="polite">{quantity}</span>
                  <button type="button" className="size-11 text-xl hover:text-accent disabled:opacity-40" aria-label="Увеличить количество"
                    disabled={quantity >= 20} onClick={() => setCartQuantity(item.variantId, quantity + 1)}>+</button>
                </div>
                <strong className="ml-auto text-base tabular-nums sm:text-xl">{item.price && item.price > 0 ? formatPrice(item.price * quantity) : "Цена по запросу"}</strong>
                <button type="button" aria-label={"Удалить " + item.productName}
                  className="flex size-11 items-center justify-center text-(--card-muted) hover:text-(--page) sm:ml-3" onClick={() => removeFromCart(item.variantId)}>
                  <ShopIcon name="trash" size={20} />
                </button>
              </div>
            </article>;
          })}
          {missing.map(line => <div key={line.variantId} className="shop-panel p-4">
            <p data-feedback="error">Позиция недоступна или в корзине больше 50 разных товаров.</p>
            <button type="button" className="min-h-11 font-semibold underline underline-offset-4" onClick={() => removeFromCart(line.variantId)}>Удалить из корзины</button>
          </div>)}
        </section>
        <aside aria-labelledby="cart-total" className="min-w-0 rounded-[20px] bg-(--surface) p-4 sm:p-7 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <h2 id="cart-total" className="flex flex-wrap items-baseline gap-x-2">
              <span className="font-display text-xl font-medium">Итого</span>
              <span className="text-sm">{itemCount} {itemWord}</span>
            </h2>
            <strong aria-live="polite" className="text-2xl tabular-nums">{needsCheck ? "Нужно уточнить" : formatPrice(total)}</strong>
          </div>
          <Link href="/delivery" className="inline-flex min-h-11 items-center text-sm font-medium text-accent underline underline-offset-4">
            Доставка рассчитывается отдельно
          </Link>
          {needsCheck && <p role="alert" className="my-2 text-sm">
            {missing.length
              ? "Проверьте недоступные позиции. Чтобы скопировать весь список, удалите их из корзины."
              : "Уточните цену и наличие у менеджера."}
          </p>}
          <p className="mt-1 mb-3 text-sm leading-relaxed">
            {missing.length
              ? "Обсудите заказ с менеджером в Telegram или по телефону."
              : "Скопируйте список и отправьте его в Telegram или позвоните нам."}
          </p>
          <OrderContacts selection="cart" key={message} message={message} label="Скопировать список товаров" />
        </aside>
        <Link href="/catalog" className="inline-flex min-h-11 items-center justify-self-start gap-1 text-sm font-semibold text-accent hover:underline lg:col-start-1 lg:row-start-2">
          <ShopIcon name="back" size={18} />Продолжить покупки
        </Link>
      </div>}
    </div>
  </>;
}
