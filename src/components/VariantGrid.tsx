import { useMemo, useState, type ReactNode } from "react";
import { FavoriteButton } from "@/components/FavoriteButton";
import { gamingLifestyleAxisLabel, gamingLifestyleCategoryForProduct } from "@/lib/catalogAxes";
import { colorLabel, colorToHex } from "@/lib/colorSwatch";
import { formatPrice, PRICE_ON_REQUEST } from "@/lib/format";
import { isHeadphoneProduct as isHeadphone } from "@/lib/headphonePhotos";
import { isSmartGlassesSlug } from "@/lib/smartGlasses";
import { memoryLabel, regionLabel, variantLabel } from "@/lib/variantLabels";
import styles from "./product.module.css";

export type ProductVariantForGrid = {
  id: string;
  memory: string | null;
  color: string | null;
  region: string | null;
  price: number | null;
  inStock: boolean;
};

type Variant = ProductVariantForGrid;
type Value = string | null;
type Choice = { label: string; value: Value };
type Axis = {
  name: string;
  values: Choice[];
  read: (variant: Variant) => Value;
  swatches?: boolean;
  sim?: boolean;
};
export type VariantFilter = { axis: string; choice: Choice };

function capacity(value: Value) {
  const match = value?.match(/^(\d+(?:[.,]\d+)?)\s*(GB|TB|ГБ|ТБ|MM|ММ)?/i);
  if (!match) return Infinity;
  return Number(match[1].replace(",", ".")) * (/TB|ТБ/i.test(match[2]) ? 1024 : 1);
}

function strap(region: Value) {
  const size = region?.match(/\s+(XS\/S|S\/M|M\/L|S|M|L)$/i);
  const band = size ? region!.slice(0, size.index).trim() : region;
  const color = band?.match(/\s*\(([^()]+)\)$/);
  return {
    style: color ? band!.slice(0, color.index) : band,
    color: color?.[1] ?? null,
    size: size?.[1] ?? null,
  };
}

function strapMaterial(region: Value, slug: string) {
  if (!region) return null;
  if (/trail loop/i.test(region)) return "Нейлон";
  if (/alpine loop|sport loop/i.test(region)) return "Текстиль";
  if (/ocean band|sport band/i.test(region)) return "Силикон";
  if (/milanese loop/i.test(region)) return slug.includes("ultra") ? "Титан" : "Нержавеющая сталь";
  return null;
}

// Эти признаки нужны и переключателям, и списку предложений. Для точного
// совпадения сравниваем исходные значения, в том числе null, а не подписи.
function buildAxes(slug: string, variants: Variant[], filters = false): Axis[] {
  const axes: Axis[] = [];
  const glasses = isSmartGlassesSlug(slug);
  const gaming = gamingLifestyleCategoryForProduct(slug);
  const regions = variants.flatMap(v => v.region ? [v.region] : []);
  const watch = /^apple-watch-/.test(slug) && regions.some(v => /loop|band|ремешок/i.test(v));
  const tablet = /^(ipad-|samsung-galaxy-tab-)/.test(slug) && regions.every(v => /Wi.?Fi|Cellular/i.test(v));
  const sim = regions.length > 0 && regions.every(region => /^(?:eSIM|SIM \+ eSIM|2 SIM|Dual SIM)$/i.test(regionLabel(region)));
  const sizes = variants.flatMap(v => v.memory ? [v.memory] : []);
  const isWatchSize = sizes.length && sizes.every(v => /(?:mm|мм)$/i.test(v));
  const connection = regions.every(v => /^(?:Bluetooth|LTE|Bluetooth \+ LTE|Wi.?Fi.*)$/i.test(v));
  const regional = regions.some(value => /\p{Regional_Indicator}/u.test(value));
  function add(
    name: string, read: Axis["read"], format = (value: string) => value,
    props: { swatches?: boolean; sim?: boolean; ordered?: boolean } = {},
  ) {
    const raw = [...new Set(variants.map(read))];
    if (!raw.some(Boolean)) return;
    if (props.ordered) raw.sort((a, b) => capacity(a) - capacity(b));
    const values = raw.map(value => ({ value, label: value ? format(value) : "Не указано" }));
    axes.push({ name, read, values, swatches: props.swatches, sim: props.sim });
  }

  add(glasses ? "Оправа" : watch ? "Цвет корпуса" : gaming ? gamingLifestyleAxisLabel("color", [], gaming) : "Цвет",
    v => v.color, glasses ? undefined : colorLabel, { swatches: !glasses && !gaming });
  add(glasses ? "Размер" : isWatchSize ? "Размер корпуса" : gaming ? gamingLifestyleAxisLabel("memory", sizes, gaming) :
    isHeadphone(slug) ? "Версия" : "Память", v => v.memory, memoryLabel, { ordered: true });
  if (watch) {
    add("Модель ремешка", v => strap(v.region).style);
    add("Цвет ремешка", v => strap(v.region).color, colorLabel);
    add("Размер ремешка", v => strap(v.region).size);
    if (filters) add("Материал ремешка", v => strapMaterial(v.region, slug));
  } else if (tablet) {
    add("Подключение", v => v.region?.split(" · ")[0] ?? null);
    add("Стекло дисплея", v => v.region?.split(" · ")[1] ?? null);
  } else {
    add(glasses ? "Линзы" : gaming ? gamingLifestyleAxisLabel("region", regions, gaming) :
      sim ? "Тип SIM" : connection ? "Подключение" : regional ? "Регион" : "Комплектация",
      v => v.region, regionLabel, { sim });
  }
  return axes;
}

function simHelp(value: Value) {
  switch (regionLabel(value)) {
    case "eSIM": return "Электронная SIM без пластиковой карты.";
    case "SIM + eSIM": return "Одна физическая SIM-карта и одна электронная eSIM.";
    case "2 SIM": return "Две физические SIM-карты.";
    default: return "Тип SIM уточнит менеджер.";
  }
}

export function VariantControls({ slug, variants, selected, onSelect, onResolve, afterColor }: {
  slug: string;
  variants: Variant[];
  selected: Variant;
  onSelect: (variant: Variant) => void;
  onResolve: (filter: VariantFilter) => void;
  afterColor?: ReactNode;
}) {
  const axes = useMemo(() => buildAxes(slug, variants), [slug, variants]);
  return axes.map(axis => {
    const current = axis.read(selected);
    // Предложения без типа SIM доступны в общем списке для уточнения
    // цены, но неизвестный тип не является отдельным видом SIM.
    const options = axis.values.filter(item => !axis.sim || current === null || item.value !== null);
    const fixed = options.length === 1;
    return (
      <fieldset key={axis.name} className={styles.group}>
        <legend>
          {axis.name}{" "}
          {(axis.swatches || fixed) && (
            <span>{axis.values.find(option => option.value === current)?.label}</span>
          )}
        </legend>
        {!fixed && <div className={styles.choices}
          data-storage={axis.name === "Память" && options.every(item => /^[\d.,]+ [ГТ]Б$/.test(item.label)) || undefined}
        >
          {options.map(choice => {
            const active = current === choice.value;
            const candidate = active ? selected : variants.find(v =>
              axes.every(a => a.read(v) === (a === axis ? choice.value : a.read(selected))),
            );
            const title = candidate
              ? `${choice.label} · ${candidate.price == null ? "Цена по запросу" : formatPrice(candidate.price)}${candidate.inStock ? "" : " · Нет в наличии"}`
              : `${choice.label} · Выбрать совместимый вариант`;
            const swatch = axis.swatches && Boolean(choice.value);
            return (
              <button
                key={choice.value ?? ""}
                type="button"
                title={title}
                aria-label={choice.label}
                aria-pressed={active}
                aria-haspopup={candidate ? undefined : "dialog"}
                className={swatch ? styles.swatch : styles.choice}
                data-other={candidate ? undefined : true}
                onClick={() => candidate ? onSelect(candidate) : onResolve({ axis: axis.name, choice })}
              >
                {swatch ? <span style={{ backgroundColor: colorToHex(choice.value) }} /> : choice.label}
                {active && <svg aria-hidden="true" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor"
                  strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m3 8 3.2 3.2L13 4.5" /></svg>}
              </button>
            );
          })}
        </div>}
        {axis.swatches && !fixed && afterColor}
        {axis.sim && <p className={styles.hint}>{simHelp(current)}</p>}
      </fieldset>
    );
  });
}

export function VariantGrid({ slug, variants, selectedId, initialFilter, editId, onSelect }: {
  slug: string;
  variants: Variant[];
  selectedId?: string;
  initialFilter?: VariantFilter;
  editId?: string;
  onSelect?: (variant: Variant) => void;
  imageByVariant?: Record<string, string | null>;
}) {
  const axes = useMemo(() => buildAxes(slug, variants, true).filter(axis => axis.values.length > 1), [slug, variants]);
  const [filters, setFilters] = useState<Record<string, Value[]>>(
    initialFilter ? { [initialFilter.axis]: [initialFilter.choice.value] } : {},
  );
  const [inStock, setInStock] = useState(false);
  const choices = variants.filter(v => (!inStock || v.inStock) && axes.every(axis => {
    const values = filters[axis.name];
    return !values?.length || values.includes(axis.read(v));
  })).sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
  const canFilter = axes.length > 0 || variants.some(v => !v.inStock);
  const count = Object.values(filters).flat().length + Number(inStock);
  function toggle(axis: string, value: Value) {
    const previous = filters[axis] ?? [];
    const next = previous.includes(value) ? previous.filter(v => v !== value) : [...previous, value];
    setFilters({ ...filters, [axis]: next });
  }

  return (
    <div>
      {initialFilter && filters[initialFilter.axis]?.includes(initialFilter.choice.value) && <p className={styles.hint} role="status">
        «{initialFilter.choice.label}» не сочетается с остальными выбранными параметрами. Выберите другую комплектацию или закройте список, чтобы оставить прежнюю.
      </p>}
      {canFilter && <details className={styles.filters}>
        <summary>Фильтры{count > 0 ? ` (${count})` : ""}</summary>
        {axes.map(axis => (
          <fieldset className={styles.group} key={axis.name}>
            <legend>{axis.name}</legend>
            <div className={styles.choices}>
              {axis.values.map(option => <button
                key={option.value ?? ""}
                type="button"
                className={styles.choice}
                aria-pressed={filters[axis.name]?.includes(option.value) ?? false}
                onClick={() => toggle(axis.name, option.value)}
              >{option.label}</button>)}
            </div>
          </fieldset>
        ))}
        <label><input type="checkbox" checked={inStock} onChange={event => setInStock(event.target.checked)} />Только в наличии</label>
      </details>}
      <div className={styles.results}>
        <span role="status">Показано вариантов: {choices.length}</span>
        {count > 0 && <button type="button" onClick={() => { setFilters({}); setInStock(false); }}>Сбросить</button>}
      </div>
      {choices.length === 0 && <p>Нет вариантов с такими параметрами. Попробуйте снять часть фильтров.</p>}
      {choices.map(v => (
        <div key={v.id} className={styles.offer}>
          <a
            href={`/product/${slug}?variant=${encodeURIComponent(v.id)}${editId ? "&edit=" + encodeURIComponent(editId) : ""}`}
            aria-current={v.id === selectedId ? "true" : undefined}
            onClick={event => {
              if (!onSelect || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
              event.preventDefault();
              onSelect(v);
            }}
          >
            <span>{variantLabel(v, slug)}</span>
            <span>
              <strong>{v.price == null ? PRICE_ON_REQUEST : formatPrice(v.price)}</strong>
              {!v.inStock && <small>Нет в наличии</small>}
            </span>
          </a>
          <FavoriteButton variantId={v.id} />
        </div>
      ))}
    </div>
  );
}
