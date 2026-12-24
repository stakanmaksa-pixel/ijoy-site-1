"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { comparisonHref, MAX_COMPARISON_ITEMS, useComparisonSlugs } from "@/lib/comparison";
import { CloseIcon } from "./ComparisonDialog";
import styles from "./comparisonControls.module.css";

export function CompareTray() {
  const path = usePathname();
  const slugs = useComparisonSlugs();
  const [dismissed, setDismissed] = useState("");
  const href = comparisonHref(slugs);
  if (!slugs.length || dismissed === href || !/^\/(catalog|favorites|product\/[^/]+)?\/?$/.test(path)) return null;

  return (
    <aside aria-label="Сравнение" className={styles.tray} data-product={path.startsWith("/product/")}>
      <span aria-live="polite">В сравнении {slugs.length} из {MAX_COMPARISON_ITEMS}</span>
      <Link href={href} prefetch={false}>{slugs.length < 2 ? "Добавить ещё" : "Сравнить"}</Link>
      <button type="button" onClick={() => setDismissed(href)} aria-label="Скрыть панель сравнения"><CloseIcon /></button>
    </aside>
  );
}
