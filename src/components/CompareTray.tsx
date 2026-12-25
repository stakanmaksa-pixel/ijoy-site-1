"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { clearComparison, comparisonHref, dismissComparisonUndo, MAX_COMPARISON_ITEMS, saveComparison,
  useClearedComparison, useComparisonSlugs } from "@/lib/comparison";
import { CloseIcon } from "./ComparisonDialog";
import { ShopIcon } from "./ShopIcon";
import styles from "./comparisonControls.module.css";

export function CompareTray() {
  const path = usePathname();
  const slugs = useComparisonSlugs();
  const removed = useClearedComparison();
  const [dismissed, setDismissed] = useState("");
  const href = comparisonHref(slugs);
  useEffect(() => {
    if (!removed) return;
    const timer = window.setTimeout(dismissComparisonUndo, 10000);
    return () => window.clearTimeout(timer);
  }, [removed]);
  if (removed) return (
    <aside aria-label="Сравнение" className={styles.tray}>
      <span role="status">Сравнение очищено</span>
      <button type="button" className={styles.undo} onClick={() => {
        setDismissed("");
        saveComparison(removed);
      }}>Вернуть</button>
      <button type="button" onClick={dismissComparisonUndo} aria-label="Скрыть уведомление"><CloseIcon /></button>
    </aside>
  );
  if (!slugs.length || dismissed === href || !/^\/(catalog|favorites|product\/[^/]+)?\/?$/.test(path)) return null;

  return (
    <aside aria-label="Сравнение" className={styles.tray} data-product={path.startsWith("/product/")}>
      <span className={styles.count} aria-live="polite">В сравнении {slugs.length} из {MAX_COMPARISON_ITEMS}</span>
      <Link href={href} prefetch={false}>{slugs.length < 2 ? "Добавить ещё" : "Сравнить"}
        <span className={styles.shortCount}> ({slugs.length})</span>
      </Link>
      <button type="button" className={styles.clear} onClick={() => clearComparison()} title="Очистить сравнение">
        <ShopIcon name="trash" size={18} />Очистить всё
      </button>
      <button type="button" onClick={() => setDismissed(href)} aria-label="Скрыть панель сравнения"><CloseIcon /></button>
    </aside>
  );
}
