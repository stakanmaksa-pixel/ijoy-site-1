"use client";

import { useState } from "react";
import { VariantCard } from "./VariantCard";
import { compareOffers, type ProductVariantForGrid } from "./VariantGrid";
import { colorLabel } from "@/lib/colorSwatch";
import { memoryLabel, variantCountLabel } from "@/lib/variantLabels";

type Option = ProductVariantForGrid & { imageUrl: string | null };
const select = "min-h-11 min-w-0 max-w-full truncate rounded-xl border border-(--line) bg-(--surface) px-2 text-sm sm:max-w-64 sm:px-3 sm:text-base";

export function WatchShelf({ name, slug, variants }: { name: string; slug: string; variants: Option[] }) {
  const [size, setSize] = useState("");
  const [color, setColor] = useState("");
  const [band, setBand] = useState("");
  const [stock, setStock] = useState(false);
  const sizes = [...new Set(variants.map(v => memoryLabel(v.memory)).filter(Boolean))].sort();
  const colors = [...new Set(variants.flatMap(v => v.color ? [v.color] : []))];
  const bands = [...new Set(variants.flatMap(v => v.region ? [v.region] : []))].sort();
  const connectivity = bands.every(text => /^(Bluetooth|LTE|GPS|Cellular)/i.test(text));
  const mixedStock = variants.some(v => v.inStock) && variants.some(v => !v.inStock);
  const filtered = variants.filter(v => (!size || memoryLabel(v.memory) === size) &&
    (!color || v.color === color) && (!band || v.region === band) && (!stock || v.inStock)).sort(compareOffers);

  return (
    <section aria-labelledby="watch-title">
      <div className="mb-4 flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <h1 className="shop-title" id="watch-title">{name}</h1>
        <span role="status">{variantCountLabel(filtered.length)}</span>
      </div>
      <div className="mb-5 grid grid-cols-2 items-center gap-2 sm:flex sm:flex-wrap sm:gap-3" role="group" aria-label="Фильтры вариантов">
        {sizes.length > 1 && <div role="group" aria-label="Размер корпуса" className="col-span-2 flex w-full flex-wrap gap-1 sm:w-auto">
          {["", ...sizes].map(value => (
            <button type="button" className="min-h-11 flex-auto rounded-xl px-3 text-sm font-semibold aria-pressed:bg-accent aria-pressed:text-(--on-accent) hover:underline"
              key={value} aria-pressed={size === value} onClick={() => setSize(value)}>{value || "Все размеры"}</button>
          ))}
        </div>}
        {colors.length > 1 && <select aria-label="Цвет корпуса" className={select} value={color}
          onChange={event => setColor(event.target.value)}>
          <option value="">Все цвета</option>
          {colors.map(c => <option key={c} value={c}>{colorLabel(c)}</option>)}
        </select>}
        {bands.length > 1 && <select aria-label={connectivity ? "Подключение" : "Ремешок"} className={select} value={band}
          onChange={event => setBand(event.target.value)}>
          <option value="">{connectivity ? "Любая связь" : "Все ремешки"}</option>
          {bands.map(b => <option key={b} value={b}>{b}</option>)}
        </select>}
        {mixedStock && <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
          <input type="checkbox" className="size-4 accent-(--accent)" checked={stock}
            onChange={event => setStock(event.target.checked)} />Только в наличии
        </label>}
        {(size || color || band || stock) && <button type="button" className="min-h-11 px-2 text-sm font-semibold text-accent hover:underline"
          onClick={() => { setSize(""); setColor(""); setBand(""); setStock(false); }}>Сбросить</button>}
      </div>
      {!filtered.length && <p>Такого сочетания нет. Снимите часть фильтров.</p>}
      <div className="catalog-product-grid">
        {filtered.map(v => <VariantCard key={v.id} slug={slug} modelName={name} variant={v} imageUrl={v.imageUrl} />)}
      </div>
    </section>
  );
}
