"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState, useTransition, type ReactNode } from "react";
import type { CatalogFilters } from "@/lib/catalog";
import { catalogHref, colorFamily, countMatches, productCount, type FacetProduct, type PriceSort } from "@/lib/catalogFiltering";
import { gamingLifestyleAxisLabel, isGamingLifestyleCategory } from "@/lib/catalogAxes";
import { isSamsungPhone } from "@/lib/catalogPresentation";
import { colorLabel, colorToHex } from "@/lib/colorSwatch";
import { memoryLabel, regionLabel } from "@/lib/variantLabels";
import { ShopIcon } from "./ShopIcon";
import styles from "@/app/catalog/catalog.module.css";

type GroupKey = "brand" | "productSlug" | "memory" | "color" | "shade" | "region";
type Choice = { value: string; label: string; match?: string; swatch?: string };
type Group = { key: GroupKey; title: string; choices: Choice[]; search?: string };
type Props = { index: FacetProduct[]; filters: CatalogFilters; sort: PriceSort };
const groupKeys = ["brand", "productSlug", "memory", "color", "shade", "region"] as const;

function filterLabel(key: GroupKey, value: string, index: FacetProduct[]) {
  if (key === "productSlug") return index.find(p => p.slug === value)?.name ?? value;
  if (key === "color") return colorLabel(value);
  if (key === "memory") return memoryLabel(value);
  if (key === "region") return regionLabel(value);
  return value;
}

function appliedFilters(filters: CatalogFilters, index: FacetProduct[]) {
  const chips: { key: string; label: string; remove: CatalogFilters }[] = [];
  for (const key of groupKeys) {
    const values = filters[key] ?? [];
    for (const value of values) {
      chips.push({
        key: key + ":" + value, label: filterLabel(key, value, index),
        remove: { [key]: values.filter(item => item !== value) },
      });
    }
  }
  const { minPrice, maxPrice } = filters;
  if (minPrice != null || maxPrice != null) {
    const min = minPrice?.toLocaleString("ru-RU");
    const max = maxPrice?.toLocaleString("ru-RU");
    const range = min == null ? "до " + max : max == null ? "от " + min : min === max ? min : min + "–" + max;
    chips.push({ key: "price", label: range + " ₽", remove: { minPrice: undefined, maxPrice: undefined } });
  }
  if (filters.onlyInStock) chips.push({ key: "stock", label: "В наличии", remove: { onlyInStock: false } });
  return chips;
}

const unique = (values: (string | null)[]) =>
  [...new Set(values.filter((v): v is string => Boolean(v)))].sort((a, b) => a.localeCompare(b, "ru", { numeric: true }));
const normalize = (value: string) => value.toLowerCase().replaceAll("ё", "е").replace(/\s+/g, " ").trim();

function groupsFor(index: FacetProduct[], filters: CatalogFilters): Group[] {
  const { categorySlug, brand, productSlug } = filters;
  const models = index.filter(p => !brand?.length || (p.brand && brand.includes(p.brand)));
  const selected = models.filter(p => !productSlug?.length || productSlug.includes(p.slug));
  const options = selected.flatMap(p => p.offers);
  const sizes = unique(options.map(v => v[0]));
  const finishes = unique(options.map(v => v[1]));
  const regions = unique(selected.flatMap(p => isSamsungPhone(p.slug) ? [] : p.offers.map(v => v[2])));
  const families = new Map<string, string[]>();
  for (const finish of finishes) {
    const label = colorFamily(finish);
    const group = families.get(label) ?? [];
    group.push(colorLabel(finish));
    families.set(label, group);
  }
  const watch = categorySlug === "chasy";
  const gaming = isGamingLifestyleCategory(categorySlug);
  const sizeOrder = (value: string) => {
    const match = /^(\d+)\s*(TB|ТБ|GB|ГБ)$/i.exec(value);
    return match ? Number(match[1]) * (/TB|ТБ/i.test(match[2]) ? 1024 : 1) : Infinity;
  };
  return [
    { key: "brand", title: "Бренд", choices: unique(index.map(p => p.brand)).map(value => ({ value, label: value })) },
    { key: "productSlug", title: "Модель", search: "Поиск модели",
      choices: models.map(p => ({ value: p.slug, label: p.name })) },
    { key: "memory", title: watch ? "Размер корпуса" : gaming ? gamingLifestyleAxisLabel("memory", sizes, categorySlug)
      : categorySlug === "telefony" ? "Память" : "Память и версия",
      choices: sizes.sort((a, b) => sizeOrder(a) - sizeOrder(b)).map(value => ({ value, label: memoryLabel(value) })) },
    { key: "shade", title: watch ? "Цвет корпуса" : gaming ? gamingLifestyleAxisLabel("color", finishes, categorySlug) : "Цвет",
      search: "Поиск цвета", choices: unique([...families.keys()]).map(value =>
        ({ value, label: value, match: families.get(value)?.join(" "), swatch: colorToHex(value) })) },
    { key: "region", title: watch ? "Ремешок" : gaming ? gamingLifestyleAxisLabel("region", regions, categorySlug)
      : categorySlug === "planshety" ? "Подключение и стекло" : "Регион и SIM",
      choices: regions.map(value => ({ value, label: regionLabel(value) })) },
  ];
}

function ChoiceGroup({ group, values, toggle, initiallyOpen }: {
  group: Group; values: string[]; toggle: (value: string) => void; initiallyOpen: boolean;
}) {
  const [expanded, setExpanded] = useState(initiallyOpen || values.length > 0);
  const [search, setSearch] = useState("");
  const q = normalize(search);
  const choices = !expanded ? [] : group.choices.filter(item =>
    normalize([item.label, item.match, item.value].join(" ")).includes(q));
  return (
    <div className={styles.group}>
      <button type="button" className={styles.disclosure} aria-expanded={expanded}
        onClick={() => setExpanded(!expanded)}>
        {group.title}
        {values.length > 0 && <span>{values.length}</span>}
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          aria-hidden="true" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      {expanded && (
        <fieldset className={styles.options}>
          <legend className="sr-only">{group.title}</legend>
          {group.search && <input type="search" aria-label={group.search} placeholder={group.search}
            value={search} onKeyDown={e => { if (e.key === "Enter") e.preventDefault(); }}
            onChange={e => setSearch(e.target.value)} />}
          <div className={styles.choices}>
            {choices.map(({ value, label, swatch }) => (
              <label className={styles.check} key={value}>
                <input type="checkbox" checked={values.includes(value)} onChange={() => toggle(value)} />
                {swatch && <span className={styles.swatch} style={{ backgroundColor: swatch }} aria-hidden="true" />}
                {label}
              </label>
            ))}
            {!choices.length && <p>Совпадений нет</p>}
          </div>
        </fieldset>
      )}
    </div>
  );
}

function Panel({ filters, index, submit, close, pending }: Omit<Props, "sort"> & {
  submit: (draft: CatalogFilters) => void; close?: () => void; pending: boolean;
}) {
  const [draft, setDraft] = useState(filters);
  const base = { categorySlug: filters.categorySlug, search: filters.search };
  const groups = useMemo(() => groupsFor(index, draft), [index, draft]);
  const count = countMatches(index, draft);
  const rangeErrorId = useId();
  const invalid = draft.minPrice != null && draft.maxPrice != null && draft.minPrice > draft.maxPrice;

  function toggle(key: GroupKey, value: string) {
    const values = draft[key] ?? [];
    setDraft({ ...draft, [key]: values.includes(value) ? values.filter(v => v !== value) : [...values, value] });
  }
  // Existing deep links can specify an exact finish or a value outside the current selection.
  const missing = groupKeys
    .flatMap(key => (draft[key] ?? []).filter(v => !groups.find(g => g.key === key)?.choices.some(item => item.value === v))
      .map(value => ({ key, value })));

  return (
    <form className={styles.panel} onSubmit={e => {
      e.preventDefault();
      if (!invalid && !pending) submit(draft);
    }}>
      <div className={styles.panelHeader}>
        <h2>Фильтры</h2>
        {close ? (
          <button type="button" onClick={close} aria-label="Закрыть фильтры">
            <ShopIcon name="close" />
          </button>
        ) : <button type="button" onClick={() => { setDraft(base); submit(base); }}>Сбросить</button>}
      </div>
      <div className={styles.fields}>
        <fieldset className={styles.range}>
          <legend>Цена, ₽</legend>
          <div>
            {(["minPrice", "maxPrice"] as const).map(key => (
              <label key={key}>{key === "minPrice" ? "От" : "До"}
                <input type="number" inputMode="numeric" min={0} step="any"
                  aria-invalid={invalid} aria-describedby={invalid ? rangeErrorId : undefined} value={draft[key] ?? ""}
                  onChange={e => setDraft({ ...draft, [key]: e.target.value ? Number(e.target.value) : undefined })} />
              </label>
            ))}
          </div>
          {invalid && <p id={rangeErrorId} role="alert">Минимальная цена выше максимальной</p>}
        </fieldset>
        <label className={styles.check}>
          <input type="checkbox" checked={Boolean(draft.onlyInStock)}
            onChange={e => setDraft({ ...draft, onlyInStock: e.target.checked })} />
          Только в наличии
        </label>
        {missing.map(({ key, value }) => (
          <label key={key + value} className={styles.check}>
            <input type="checkbox" checked onChange={() => toggle(key, value)} />
            {filterLabel(key, value, index)}
          </label>
        ))}
        {groups.filter(group => group.choices.length > 0).map(group => (
          <ChoiceGroup key={group.key} group={group} values={draft[group.key] ?? []} toggle={val => toggle(group.key, val)}
            initiallyOpen={Boolean(close) && group.key === "brand"} />
        ))}
      </div>
      <div className={styles.submit}>
        {close && <button type="button" onClick={() => setDraft(base)}>Сбросить</button>}
        <button type="submit" disabled={invalid || pending} aria-live="polite">
          {pending ? "Подбираем…" : "Показать " + productCount(count)}
        </button>
      </div>
    </form>
  );
}

function MobileFilters(props: Parameters<typeof Panel>[0]) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog ref={ref} aria-label="Фильтры" className={styles.dialog}
      onCancel={e => { e.preventDefault(); props.close?.(); }}
      onClick={e => { if (e.target === e.currentTarget) props.close?.(); }}>
      <Panel {...props} />
    </dialog>
  );
}

export function CatalogAutoForm({ filters, sort, index, heading, count, children }: Props & {
  heading: string; count: number; children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();
  const trigger = useRef<HTMLButtonElement>(null);
  const chips = appliedFilters(filters, index);
  const active = chips.length;

  function close() {
    setOpen(false);
    requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }));
  }
  function apply(next: CatalogFilters, order: PriceSort = sort) {
    if (open) close();
    start(() => router.push(catalogHref(next, order)));
  }

  return (
    <section id="products" className={styles.results} aria-busy={pending}>
      <div className={styles.heading}>
        <h1>{heading}</h1>
        <span aria-live="polite">{productCount(count)}</span>
        {!filters.categorySlug && !filters.search && <Link href="/catalog#categories">Все категории</Link>}
      </div>
      {(active > 0 || index.length > 1 || index[0]?.offers.length > 1) && (
        <>
          <div className={styles.tools}>
            <button type="button" ref={trigger} aria-haspopup="dialog"
              className={styles.toggle} onClick={() => setOpen(true)}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true" strokeWidth="1.8" strokeLinecap="round">
                <path d="M3 7h3m5 0h10M3 17h10m5 0h3" /><circle cx="8.5" cy="7" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/>
              </svg>
              Фильтры{active > 0 && <span>{active}</span>}
            </button>
            <label className={styles.sort}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                aria-hidden="true" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M7 20V4m-4 4 4-4 4 4m6-4v16m-4-4 4 4 4-4"/>
              </svg>
              <select aria-label="Сортировка" value={sort} disabled={pending}
                onChange={event => apply(filters, event.target.value as PriceSort)}>
                <option value="">Сортировка</option>
                <option value="asc">Сначала дешевле</option>
                <option value="desc">Сначала дороже</option>
              </select>
            </label>
          </div>
          <aside className={styles.sidebar}>
            <Panel filters={filters} index={index} submit={apply} pending={pending} />
          </aside>
          {open && <MobileFilters filters={filters} index={index} pending={pending} close={close} submit={apply} />}
        </>
      )}
      <div className={styles.cards}>
        {(active > 0 || filters.search) && (
          <div className={styles.applied} role="group" aria-label="Применённые фильтры">
            {filters.search && (
              <button type="button" disabled={pending} onClick={() => apply({ ...filters, search: undefined })}
                aria-label={"Убрать запрос «" + filters.search + "»"}>
                <span>«{filters.search}»</span><ShopIcon name="close" size={16} />
              </button>
            )}
            {chips.map(({ key, label, remove }) => (
              <button type="button" key={key} disabled={pending} aria-label={"Снять фильтр «" + label + "»"}
                onClick={() => apply({ ...filters, ...remove })}>
                <span>{label}</span><ShopIcon name="close" size={16} />
              </button>
            ))}
            {active > 1 && <button type="button" className={styles.clear} disabled={pending}
              onClick={() => apply({ categorySlug: filters.categorySlug, search: filters.search })}>
              Сбросить фильтры
            </button>}
          </div>
        )}
        {children}
      </div>
    </section>
  );
}
