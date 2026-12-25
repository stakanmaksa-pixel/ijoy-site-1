"use client";

import { Fragment, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { formatPrice } from "@/lib/format";
import { catalogInquiry, inquiryLabel } from "@/lib/catalogInquiry";
import { pickVariantImages } from "@/lib/pickCoverImage";
import type { CompareModel } from "@/lib/catalog";
import { colorLabel, swatchStyle } from "@/lib/colorSwatch";
import { groupSpecKeys } from "@/lib/productSpecs";
import { comparisonSlugs, MAX_COMPARISON_ITEMS, type ComparisonChoice } from "@/lib/comparisonSelection";
import { ProductPhoto } from "./ProductPhoto";
import { ProductPlaceholder } from "./ProductPlaceholder";
import { ShopIcon } from "./ShopIcon";
import { CloseIcon, ComparisonDialog, ReplacementDialog } from "./ComparisonDialog";
import dialog from "./comparisonDialog.module.css";
import styles from "./comparisonTable.module.css";

const narrow = "(max-width: 767px)";
function listenForResize(notify: () => void) {
  const media = window.matchMedia(narrow);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}

function comparisonGroups(columns: CompareModel[], differencesOnly: boolean) {
  const keys = new Set(columns.flatMap((model) => Object.keys(model.specs ?? {})));
  return groupSpecKeys([...keys].filter((key) => {
    const values = columns.map((model) =>
      String(model.specs?.[key] ?? "").trim().replace(/\s+/g, " ").toLocaleLowerCase("ru"),
    );
    return values.some(Boolean) && (!differencesOnly || new Set(values).size > 1);
  }));
}

function Device({ model, disabled, onRemove, picked, onPick }: {
  model: CompareModel; disabled: boolean; onRemove: () => void;
  picked?: string; onPick: (color: string) => void;
}) {
  const color = picked && model.colors.includes(picked) ? picked : model.colors[0];
  const variants = model.offers?.filter((offer) => !color || offer.color === color);
  const offer = variants?.[0];
  const price = offer ? offer.price : model.minPrice;
  const stock = offer ? offer.inStock : model.hasStock;
  const image = pickVariantImages(model.images, model.colorImages, offer ?? { color })[0];
  const href = `/product/${model.slug}` + (offer ? `?variant=${encodeURIComponent(offer.id)}` : "");

  return (
    <td className={styles.device}>
      <div className={styles.image}>
        {image ? (
          <ProductPhoto src={image} alt={model.name} slug={model.slug} region={offer?.region} />
        ) : <ProductPlaceholder slug={model.slug} compact />}
      </div>
      <button
        type="button" className={styles.remove} onClick={onRemove} disabled={disabled}
        aria-label={`Убрать ${model.name} из сравнения`} title="Убрать из сравнения"
      ><CloseIcon /></button>
      <div className={styles.price}>
        {price && price > 0
          ? `${variants?.length === 1 ? "" : "от "}${formatPrice(price)}`
          : "По запросу"}
      </div>
      <div className={styles.availability} data-available={stock}>
        {catalogInquiry(model.slug, price) ? "Наличие уточняется" : stock ? "В наличии" : "Нет в наличии"}
      </div>
      <div className={styles.colorSlot}>
        {color && (
          <label className={styles.color} title={colorLabel(color)}>
            <span className={styles.dot} style={swatchStyle(color, model.slug)} />
            <span>{color}</span>
            {model.colors.length > 1 && <>
              <ShopIcon name="next" size={16} />
              <select
                aria-label={`Цвет ${model.name}`}
                value={color}
                onChange={(event) => onPick(event.currentTarget.value)}
              >
                {model.colors.map((item) => <option key={item} value={item}>{colorLabel(item)}</option>)}
              </select>
            </>}
          </label>
        )}
      </div>
      <Link href={href} className={styles.primary}>
        {price && price > 0 ? "Выбрать вариант" : catalogInquiry(model.slug, price) ? inquiryLabel : "Уточнить цену"}
      </Link>
    </td>
  );
}

function ModelSearch({ choices, onSelect, onClose }: {
  choices: ComparisonChoice[]; onSelect: (model: ComparisonChoice) => void; onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const words = query.trim().toLowerCase().split(/\s+/);
  const results = choices.filter((model) => {
    const label = `${model.brand ?? ""} ${model.name} ${model.slug}`.toLowerCase();
    return words.every((word) => label.includes(word));
  });

  return (
    <ComparisonDialog title="Добавить модель" onClose={onClose}>
      <input
        type="search" aria-label="Найти модель" placeholder="Название или бренд"
        value={query} onChange={(event) => setQuery(event.target.value)} className={styles.search}
      />
      <div key={query} className={dialog.list}>
        {results.map((model) => (
          <button type="button" key={model.slug} onClick={() => onSelect(model)}>
            {model.name}
            <Plus />
          </button>
        ))}
        {!results.length && <p role="status">Других моделей не найдено. Проверьте название или укажите только бренд.</p>}
      </div>
    </ComparisonDialog>
  );
}

function Plus() {
  return <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
    <path d="M5 12h14M12 5v14" />
  </svg>;
}

export function CompareTable({
  models: lineup, initialSlugs, choices = lineup, updating = false, unavailable = false, onSelectionChange,
}: {
  models: CompareModel[];
  initialSlugs?: string[];
  choices?: ComparisonChoice[];
  updating?: boolean;
  unavailable?: boolean;
  onSelectionChange?: (items: ComparisonChoice[]) => void;
}) {
  const [selection, setSelection] = useState(() => comparisonSlugs(initialSlugs?.length ? initialSlugs : lineup.map((model) => model.slug)));
  const models = onSelectionChange ? lineup : selection.flatMap((slug) => lineup.filter((model) => model.slug === slug));
  const update = onSelectionChange ?? ((items: ComparisonChoice[]) => setSelection(items.map((model) => model.slug)));
  const mobile = useSyncExternalStore(listenForResize, () => window.matchMedia(narrow).matches, () => false);
  const [differences, setDifferences] = useState(false);
  const [hidden, setHidden] = useState("");
  const [colors, setColors] = useState<Record<string, string>>({});
  const [picker, setPicker] = useState<"search" | "pair" | ComparisonChoice | null>(null);
  const pairMode = mobile && models.length === MAX_COMPARISON_ITEMS;
  const excluded = models.find((model) => model.slug === hidden) ?? models[2];
  const columns = pairMode ? models.filter((model) => model !== excluded) : models;
  const filtered = differences && columns.length > 1;
  const groups = comparisonGroups(columns, filtered);

  function clearAll() {
    setDifferences(false);
    setHidden("");
    setColors({});
    setPicker(null);
    update([]);
  }

  function choose(model: ComparisonChoice) {
    if (models.length >= MAX_COMPARISON_ITEMS) {
      setPicker(model);
      return;
    }
    // When adding a third device on a phone, include it in the visible pair.
    setHidden(mobile ? models[1]?.slug ?? "" : "");
    update([...models, model]);
    setPicker(null);
  }

  return (
    <div className={`shop-wrap ${styles.page}`} aria-busy={updating}>
      <div className={styles.toolbar}>
        <div className={styles.heading}>
          <h1>Сравнение</h1>
          {(models.length > 0 || unavailable) && (
            <button type="button" className={styles.clear} disabled={updating} onClick={clearAll}>
              <ShopIcon name="trash" size={18} />Очистить всё
            </button>
          )}
        </div>
        {models.length > 1 && (
          <label className={styles.differences}>
            <input type="checkbox" checked={differences} onChange={(event) => setDifferences(event.target.checked)} />
            Только различия
          </label>
        )}
        {pairMode && (
          <button type="button" className={styles.secondary} onClick={() => setPicker("pair")}>Выбрать пару</button>
        )}
        <button
          className={styles.add} type="button" title="Найти модель для сравнения"
          onClick={() => setPicker("search")} disabled={updating || !choices.length}
        ><Plus />Добавить модель</button>
      </div>
      {unavailable && !updating && (
        <p className={styles.notice}>Некоторые модели уже сняты с публикации. Вы можете добавить другие устройства.</p>
      )}
      {!columns.length && (
        <div className={styles.empty}>
          {updating ? <p role="status">Загружаем сравнение…</p> : <>
            <h2>{choices.length ? "Какие устройства сравнить?" : "Пока нет моделей для сравнения"}</h2>
            <p>Добавьте до трёх моделей из каталога, чтобы сравнить стоимость и характеристики.</p>
            <Link href="/catalog" className={styles.secondary}>Перейти в каталог</Link>
          </>}
        </div>
      )}
      {columns.length > 0 && (
        <table className={styles.table} aria-label="Сравнение характеристик">
          <thead>
            <tr>
              {columns.map((model) => <th key={model.slug} scope="col" id={`name-${model.slug}`}>{model.name}</th>)}
            </tr>
          </thead>
          <tbody>
            <tr>
              {columns.map((model) => (
                <Device
                  key={model.slug} model={model} disabled={updating}
                  picked={colors[model.slug]}
                  onPick={(color) => setColors((current) => ({ ...current, [model.slug]: color }))}
                  onRemove={() => models.length === 1 ? clearAll() : update(models.filter((item) => item.slug !== model.slug))}
                />
              ))}
            </tr>
          </tbody>
          {groups.map((group) => (
            <tbody key={group.title}>
              <tr><th colSpan={columns.length} scope="rowgroup" className={styles.group}>{group.title}</th></tr>
              {group.keys.map((key) => {
                const row = `spec-${encodeURIComponent(key)}`;
                return (
                  <Fragment key={key}>
                    <tr><th colSpan={columns.length} id={row} className={styles.field}>{key}</th></tr>
                    <tr>
                      {columns.map((model) => (
                        <td key={model.slug} headers={`name-${model.slug} ${row}`} className={styles.value}>
                          {model.specs?.[key] || <span aria-label="Нет данных">—</span>}
                        </td>
                      ))}
                    </tr>
                  </Fragment>
                );
              })}
            </tbody>
          ))}
        </table>
      )}
      {columns.length > 0 && !groups.length && (
        <p className={styles.notice} role="status">
          {filtered ? "Различий в опубликованных характеристиках нет." : "Подробные характеристики пока не опубликованы."}
        </p>
      )}
      {updating && !!columns.length && <p className="sr-only" role="status">Обновляем сравнение…</p>}

      {picker === "search" && (
        <ModelSearch
          choices={choices.filter((choice) => !models.some((model) => model.slug === choice.slug))}
          onSelect={choose} onClose={() => setPicker(null)}
        />
      )}
      {picker === "pair" && (
        <ComparisonDialog title="Выбрать пару" onClose={() => setPicker(null)}>
          <div className={dialog.list}>
            {models.map((other) => (
              <button
                type="button" key={other.slug} aria-pressed={excluded === other}
                onClick={() => { setHidden(other.slug); setPicker(null); }}
              >
                <span>{models.filter((model) => model !== other).map(({ name }) => name).join(" и ")}</span>
                {excluded === other && <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m4 12 5 5L20 6" /></svg>}
              </button>
            ))}
          </div>
        </ComparisonDialog>
      )}
      {picker && typeof picker !== "string" && (
        <ReplacementDialog
          next={picker} selected={models} onClose={() => setPicker(null)}
          onReplace={(slug) => {
            if (pairMode && excluded.slug === slug) setHidden(columns[1].slug);
            update(models.map((model) => model.slug === slug ? picker : model));
            setPicker(null);
          }}
        />
      )}
    </div>
  );
}
