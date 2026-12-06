"use client";

import { useState } from "react";

export function ReviewWidget({ src }: { src: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-10 rounded-2xl border border-zinc-200 p-4">
      <button type="button" aria-expanded={open} className="font-medium text-brand underline" onClick={() => setOpen(!open)}>
        {open ? "Скрыть отзывы" : "Загрузить отзывы с Яндекс Карт"}
      </button>
      {open && <iframe title="Отзывы об Айджой на Яндекс Картах" src={src} referrerPolicy="no-referrer" className="mt-4 block h-[700px] w-full border-0" />}
    </div>
  );
}
