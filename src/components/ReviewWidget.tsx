"use client";

import { useState } from "react";

export function ReviewWidget({ src }: { src: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-5">
      <button type="button" aria-expanded={open} aria-controls="shop-reviews" className="shop-primary w-full sm:w-auto"
        onClick={() => setOpen(value => !value)}>
        {open ? "Скрыть отзывы" : "Загрузить отзывы с Яндекс Карт"}
      </button>
      <div id="shop-reviews" hidden={!open}>
        {open && <iframe title="Отзывы об Айджой на Яндекс Картах" src={src} referrerPolicy="no-referrer"
          className="mt-5 block h-[min(700px,75svh)] w-full rounded-xl border-0" />}
      </div>
    </div>
  );
}
