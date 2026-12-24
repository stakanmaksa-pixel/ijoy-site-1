"use client";

import { useLayoutEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { ComparisonChoice } from "@/lib/comparison";
import { ShopIcon } from "./ShopIcon";
import styles from "./comparisonDialog.module.css";

export function CloseIcon() {
  return <ShopIcon name="close" size={20} />;
}

export function ComparisonDialog({ title, onClose, children }: {
  title: string; onClose: () => void; children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    dialog.querySelector<HTMLInputElement>("input")?.focus({ preventScroll: true });
    return () => dialog.close();
  }, []);

  // The dialog may originate inside a linked product card. Keep its controls
  // outside the link and stop React's synthetic clicks from reaching it.
  return createPortal(
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className={styles.dialog}
      onCancel={onClose}
      onClick={(event) => {
        event.stopPropagation();
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className={styles.panel}>
        <div className={styles.heading}>
          <h2 id={titleId}>{title}</h2>
          <button type="button" onClick={onClose} aria-label="Закрыть"><CloseIcon /></button>
        </div>
        {children}
      </div>
    </dialog>,
    document.body,
  );
}

export function ReplacementDialog({ selected, next, onReplace, onClose }: {
  selected: ComparisonChoice[];
  next: ComparisonChoice;
  onReplace: (slug: string) => void;
  onClose: () => void;
}) {
  return (
    <ComparisonDialog title="Какую модель заменить?" onClose={onClose}>
      <p>В сравнении уже три устройства. Выберите, вместо какого добавить <strong>{next.name}</strong>.</p>
      <div className={styles.list}>
        {selected.map(({ slug, name }) => (
          <button type="button" key={slug} onClick={() => onReplace(slug)}>
            {name}
            <ShopIcon name="exchange" size={20} />
          </button>
        ))}
      </div>
      <button type="button" className={styles.cancel} onClick={onClose}>Отмена</button>
    </ComparisonDialog>
  );
}
