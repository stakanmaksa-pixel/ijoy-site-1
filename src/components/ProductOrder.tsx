"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { ProductVariantForGrid } from "@/components/VariantGrid";
import { ManagerContacts } from "@/components/CallbackForm";
import { formatPrice } from "@/lib/format";
import { catalogInquiry, inquiryLabel } from "@/lib/catalogInquiry";
import { variantLabel } from "@/lib/variantLabels";
import styles from "./product.module.css";

export function ProductDialog({ title, children, onClose, wide }: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      className={styles.dialog}
      data-wide={wide}
      ref={ref}
      aria-label={title}
      onCancel={event => { event.preventDefault(); onClose(); }}
    >
      <div className={styles.dialogHeading}>
        <h2>{title}</h2>
        <button type="button" aria-label="Закрыть" onClick={onClose}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M5 5l14 14m0-14L5 19" /></svg>
        </button>
      </div>
      {children}
    </dialog>
  );
}

// Copy only a visible product selection, never a customer identifier or a URL query.
// Telegram opens an empty chat. The shopper chooses whether to paste and send.
export function OrderContacts({ message, label, selection }: { message?: string; label: string; selection: "variant" | "cart" }) {
  const [result, setResult] = useState<"copied" | "manual">();

  async function copySelection() {
    if (!message) return;
    try {
      await navigator.clipboard.writeText(message);
      setResult("copied");
    } catch {
      setResult("manual");
      return;
    }
    document.dispatchEvent(new CustomEvent("ijoy:selection-copied", { detail: selection }));
  }

  return (
    <div className="grid min-w-0 gap-4">
      {message && (
        <div className="grid min-w-0 gap-2">
          <button type="button" className="min-h-11 rounded-xl border border-(--control) px-3 py-2 text-sm font-semibold text-foreground hover:border-accent hover:text-accent" onClick={copySelection}>
            {label}
          </button>
          {result === "copied" && (
            <p role="status" data-feedback="success" className="text-sm">Скопировано. Вставьте текст в чат и отправьте менеджеру.</p>
          )}
          {result === "manual" && (
            <>
              <p role="alert" className="text-sm">Не удалось скопировать. Выделите текст ниже и скопируйте вручную.</p>
              <textarea aria-label="Текст для менеджера" readOnly rows={4} value={message}
                onFocus={event => event.currentTarget.select()} className="shop-input resize-y" />
            </>
          )}
        </div>
      )}
      <ManagerContacts />
    </div>
  );
}

export function ProductOrder({ productSlug, productName, selected, onClose, showProductLink }: {
  productSlug: string;
  productName: string;
  selected: ProductVariantForGrid;
  onClose: () => void;
  showProductLink?: boolean;
}) {
  const ask = selected.price == null || selected.price <= 0;
  const details = variantLabel(selected, productSlug);
  const inquiry = catalogInquiry(productSlug, selected.price);
  const title = inquiry ? inquiryLabel : !selected.inStock ? "Уточнить поступление" : ask ? "Уточнить цену" : "Связаться с менеджером";
  const question = !selected.inStock && !inquiry
    ? "Подскажите, пожалуйста, ожидается ли поступление этой комплектации?"
    : ask
      ? "Подскажите, пожалуйста, цену и наличие."
      : "Подскажите, пожалуйста, как оформить заказ.";
  const message = ["Здравствуйте!", productName, details, question].join("\n");

  return (
    <ProductDialog title={title} onClose={onClose}>
      <div className={styles.summary}>
        <strong>{productName}</strong>
        <p>{details}</p>
        {!ask && <strong>{formatPrice(selected.price!)}</strong>}
        {!selected.inStock && !inquiry && <p>Нет в наличии</p>}
        {showProductLink && <Link href={`/product/${productSlug}?variant=${encodeURIComponent(selected.id)}`}>Выбрать другой вариант</Link>}
      </div>
      <p className="mb-4 text-sm leading-relaxed">
        {!selected.inStock && !inquiry
          ? "Спросите в Telegram или по телефону, когда эта комплектация может появиться в продаже."
          : ask
            ? "Уточните цену и наличие в Telegram или по телефону. Назовите менеджеру выбранную комплектацию."
            : "Напишите в Telegram или позвоните. Менеджер подтвердит наличие, цену и способ получения."}
      </p>
      <OrderContacts selection="variant" key={selected.id} message={message} label="Скопировать комплектацию" />
    </ProductDialog>
  );
}
