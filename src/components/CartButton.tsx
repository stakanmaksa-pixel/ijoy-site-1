"use client";

import Link from "next/link";
import { addToCart, useCart } from "@/lib/cart";

export function CartButton({ variantId, className = "", compact = false }: { variantId: string; className?: string; compact?: boolean }) {
  const line = useCart().find(item => item.variantId === variantId);
  const classes = className || (compact ? "shop-primary w-full text-sm" : "shop-primary");
  if (line) return <Link href="/cart" className={classes}>В корзине · {line.quantity}</Link>;
  return <button type="button" className={classes} onClick={(event) => {
    event.preventDefault();
    event.stopPropagation();
    addToCart(variantId);
  }}>В корзину</button>;
}
