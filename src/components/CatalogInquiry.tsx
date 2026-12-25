"use client";

import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import type { CardConfiguration } from "./CatalogCardFooter";
import { catalogInquiry, inquiryLabel } from "@/lib/catalogInquiry";

const ProductOrder = dynamic(() => import("./ProductOrder").then(mod => mod.ProductOrder), {
  loading: () => <span className="text-sm text-(--card-muted)" role="status">Открываем контакты…</span>,
});

export function CatalogInquiry({ className, name, slug, configuration, showProductLink }: {
  className: string; name: string; slug: string; configuration: CardConfiguration; showProductLink: boolean;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button ref={trigger} type="button" className={className} aria-haspopup="dialog"
        onClick={() => setOpen(true)}>
        {catalogInquiry(slug, configuration.price) ? inquiryLabel : "Уточнить цену"}
      </button>
      {open && <ProductOrder productName={name} productSlug={slug} selected={configuration}
        showProductLink={showProductLink}
        onClose={() => {
          setOpen(false);
          requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }));
        }} />}
    </>
  );
}
