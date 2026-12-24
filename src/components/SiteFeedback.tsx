"use client";

import { usePathname } from "next/navigation";
import { CallbackForm } from "./CallbackForm";

// Показываем блок связи только там, где он ещё не встроен в страницу.
export function SiteFeedback() {
  const path = usePathname();
  if (!["/reviews", "/contacts", "/blog", "/favorites", "/compare"].includes(path) && !path.startsWith("/blog/")) return null;
  return <div className="shop-wrap pb-12">
    <CallbackForm title="Помочь с выбором?" source="Обратная связь" />
  </div>;
}
