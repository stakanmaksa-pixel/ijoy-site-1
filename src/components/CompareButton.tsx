"use client";

import { useState } from "react";
import { comparisonName, MAX_COMPARISON_ITEMS, toggleComparison, useComparisonSlugs } from "@/lib/comparison";
import { ReplacementDialog } from "./ComparisonDialog";
import { ShopIcon } from "./ShopIcon";
import styles from "./comparisonControls.module.css";

export function CompareButton({ slug, name, className = "", subtle = false }: {
  slug: string; name?: string; className?: string; subtle?: boolean;
}) {
  const selected = useComparisonSlugs();
  const [replacing, setReplacing] = useState(false);
  const active = selected.includes(slug);
  const atLimit = !active && selected.length >= MAX_COMPARISON_ITEMS;
  const label = active ? "Убрать из сравнения" : "Добавить к сравнению";

  return (
    <>
      <button
        type="button"
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          if (atLimit) setReplacing(true);
          else toggleComparison(slug, name);
        }}
        aria-pressed={active}
        aria-haspopup={atLimit ? "dialog" : undefined}
        aria-label={label}
        title={label}
        className={`${styles.icon} ${subtle ? styles.subtle : ""} ${className}`}
      >
        <ShopIcon name="compare" size={22} />
      </button>
      {replacing && (
        <ReplacementDialog
          next={{ slug, name: name ?? comparisonName(slug) }}
          selected={selected.map((key) => ({ slug: key, name: comparisonName(key) }))}
          onReplace={(oldSlug) => {
            toggleComparison(slug, name, oldSlug);
            setReplacing(false);
          }}
          onClose={() => setReplacing(false)}
        />
      )}
    </>
  );
}
