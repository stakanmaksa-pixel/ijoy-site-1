"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { CompareButton } from "@/components/CompareButton";
import { FavoriteButton } from "@/components/FavoriteButton";
import { ProductOrder, ProductDialog } from "@/components/ProductOrder";
import { ProductPhoto } from "@/components/ProductPhoto";
import { ProductPlaceholder } from "@/components/ProductPlaceholder";
import { ColorHold, ProductStudio, supportsStudio, type StudioFinish } from "@/components/ProductStudio";
import { ProductSpecsAccordion } from "@/components/ProductSpecsAccordion";
import { compareOffers, VariantControls, VariantGrid, type ProductVariantForGrid as Variant, type VariantFilter } from "@/components/VariantGrid";
import { addToCart, replaceCartVariant, useCart } from "@/lib/cart";
import { catalogPhotoBounds, catalogPhotoStyle, resolveCatalogPhoto } from "@/lib/catalogPhotos";
import { colorLabel } from "@/lib/colorSwatch";
import { formatPrice } from "@/lib/format";
import { catalogInquiry, inquiryLabel } from "@/lib/catalogInquiry";
import { usesGeneralProductGallery } from "@/lib/generalProductGallery";
import { headphonePhotoPadding, isHeadphoneProduct } from "@/lib/headphonePhotos";
import { hasColorPhoto, pickVariantImages } from "@/lib/pickCoverImage";
import { groupProductSpecs } from "@/lib/productSpecs";
import { variantLabel } from "@/lib/variantLabels";
import styles from "./product.module.css";

type ProductProps = {
  productName: string;
  productSlug: string;
  description?: string | null;
  variants: Variant[];
  initialVariantId?: string;
  editId?: string;
  requestPrice?: boolean;
  specs?: Record<string, string> | null;
  highlights?: string[] | null;
  previousGenLabel?: string | null;
  previousGenHighlights?: string[] | null;
  images?: string[] | null;
  colorImages?: Record<string, string[]> | null;
};

function Gallery({ name, slug, selected, pictures, exact, preview }: {
  name: string;
  slug: string;
  selected?: Variant;
  pictures: string[];
  exact: boolean;
  preview?: StudioFinish;
}) {
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [failed, setFailed] = useState<string[]>([]);
  // The old third view of the yellow phone is a smaller copy of the new cover.
  const hasYellowCover = pictures.some(url => url.endsWith("/iphone-14-yellow-select-202303.png") && !failed.includes(url));
  const images = pictures.filter(url => !failed.includes(url) &&
    !(hasYellowCover && url === "/uploads/products/iphone-14/legacy-bd5938a3d3-03.webp"));
  const active = images[index] ?? images[0];
  const photo = preview?.photo ?? (active && resolveCatalogPhoto(active, slug, selected?.region));
  const alt = exact && selected?.color ? `${name}, ${colorLabel(preview?.color ?? selected.color)}` : name;
  const thumbnails = images.length > 1 && (
    <div className={styles.thumbs}>
      {images.map((url, i) => <button
        key={url} type="button" aria-label={`${name}, дополнительное фото ${i + 1}`}
        aria-pressed={url === active} onClick={() => setIndex(i)}
      >
        <ProductPhoto src={url} slug={slug} region={selected?.region} alt="" />
      </button>)}
    </div>
  );

  return (
    <>
      <div className={styles.stage}>
        {photo ? (
          <button type="button" className={styles.enlarge} disabled={!!preview} aria-label={`Увеличить фото ${alt}`}
            aria-haspopup="dialog" onClick={() => setZoom(true)}>
            <span className={styles.frame} onErrorCapture={() => { if (!preview) setFailed([...failed, active]); }}>
              {catalogPhotoBounds(photo) || slug.startsWith("apple-pencil-")
                ? <ProductPhoto src={photo} slug={slug} region={selected?.region} alt={alt} />
                : <Image
                    src={photo} alt={alt} fill unoptimized loading="eager" fetchPriority="high"
                    style={{ ...catalogPhotoStyle(photo), objectFit: "contain", padding: isHeadphoneProduct(slug) ? headphonePhotoPadding(photo) : undefined }}
                  />}
            </span>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
              strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="10.5" cy="10.5" r="7.5" /><path d="m16 16 5 5M7.5 10.5h6m-3-3v6" />
            </svg>
          </button>
          ) : <ProductPlaceholder slug={slug} />}
      </div>
      {!exact && selected?.color && photo &&
        <p className={styles.generalPhoto}>Общее фото модели. Цвет на фото может отличаться.</p>}
      {thumbnails}
      {zoom && photo && <ProductDialog title={alt} wide onClose={() => setZoom(false)}>
        <div className={styles.zoom}>
          <Image src={photo} alt={alt} fill unoptimized style={{ ...catalogPhotoStyle(photo), objectFit: "contain" }} />
        </div>
        {thumbnails}
      </ProductDialog>}
    </>
  );
}

function SaveVariant({ previousId, nextId, onError }: {
  previousId: string;
  nextId: string;
  onError: () => void;
}) {
  const router = useRouter();
  function save() {
    if (replaceCartVariant(previousId, nextId)) router.replace("/cart");
    else onError();
  }
  return <button type="button" className={styles.primary} onClick={save}>Сохранить</button>;
}

function Actions({ selected, slug, editId, onRequest, alternative }: {
  selected: Variant;
  slug: string;
  editId?: string;
  onRequest: () => void;
  alternative?: () => void;
}) {
  const lines = useCart();
  const editing = editId && lines.find(line => line.variantId === editId);
  const added = lines.find(line => line.variantId === selected.id);
  const ask = !selected.price || selected.price <= 0;
  const canBuy = selected.inStock && !ask;
  const inquiry = catalogInquiry(slug, selected.price);
  const [failedReplacement, setFailedReplacement] = useState<string>();
  const [pinned, setPinned] = useState(false);
  const slot = useRef<HTMLDivElement>(null);

  // Измеряем свободное место строки, а не переехавшую кнопку. Даже при
  // прокрутке и смене ориентации в документе остаётся ровно одно действие.
  useEffect(() => {
    if (!slot.current) return;
    const observer = new IntersectionObserver(([entry]) => setPinned(entry.intersectionRatio < 0.99), {
      rootMargin: "-64px 0px -12px",
      threshold: 0.99,
    });
    observer.observe(slot.current);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      {editing && <p className={styles.hint}>Замена в корзине · {editing.quantity} шт. Количество сохранится.</p>}
      <div className={styles.actions}>
        <div ref={slot} className={styles.slot}>
          <div className={styles.buy} data-pinned={pinned} aria-live="polite" aria-atomic="true">
            <div className={styles.total}>
              <strong>{inquiry ? "По запросу" : !selected.inStock ? "Нет в наличии" : ask ? "Цена по запросу" : formatPrice(selected.price!)}</strong>
              <span>{slug.startsWith("iphone-")
                ? variantLabel(selected, slug).replace(/ \([^)]+\)/, "").replace("SIM + eSIM", "SIM+eSIM")
                : variantLabel(selected, slug)}</span>
            </div>
            {inquiry ? (
              <button type="button" className={styles.primary} onClick={onRequest} aria-haspopup="dialog">{inquiryLabel}</button>
            ) : !selected.inStock ? (
              <button type="button" className={styles.primary} onClick={alternative ?? onRequest} aria-haspopup="dialog">
                {alternative ? "Другие варианты" : "Уточнить поступление"}
              </button>
            ) : ask ? (
              <button type="button" className={styles.primary} onClick={onRequest} aria-haspopup="dialog">Уточнить цену</button>
            ) : editing ? (
              <SaveVariant previousId={editing.variantId} nextId={selected.id} onError={() => setFailedReplacement(selected.id)} />
            ) : added ? (
              <Link href="/cart" className={styles.primary}>В корзине · {added.quantity}</Link>
            ) : (
              <button type="button" className={styles.primary} onClick={() => addToCart(selected.id)}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
                  strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M4.5 7h15L21 21H3L4.5 7Z" /><path d="M8 9V6a4 4 0 1 1 8 0v3" />
                </svg>
                В корзину
              </button>
            )}
          </div>
        </div>
        {editing
          ? <Link className={styles.secondary} href="/cart">Отмена</Link>
          : (canBuy || (!selected.inStock && alternative)) && <button type="button" className={styles.secondary} onClick={onRequest} aria-haspopup="dialog">
              {canBuy ? "Связаться с менеджером" : "Уточнить поступление"}
            </button>}
      </div>
      {editing && failedReplacement === selected.id && <p role="alert" className={styles.error}>Не удалось сохранить замену. Проверьте корзину. Лимит одного варианта — 20 шт.</p>}
    </>
  );
}

// У некоторых импортированных описаний есть служебная фраза о цене до
// начала продаж. Цена и доступность берутся только из текущего предложения.
function productDescription(description?: string | null) {
  return description
    ?.replace(/Объявленный Apple старт продаж[^.]*\./gi, "")
    .replace(/(?:[;,.]\s*|^)цен[уа][^.!?]{0,80}уточн[^.!?]{0,50}менеджер[а-я]*[.!]?/gi, match => match.startsWith(".") ? "." : "")
    .replace(/Выберите память и цвет\./gi, "")
    .trim();
}

function replaceQuery(variantId?: string) {
  const url = new URL(window.location.href);
  if (variantId) url.searchParams.set("variant", variantId);
  url.searchParams.delete("request");
  window.history.replaceState(null, "", url);
}

export function ProductDetail({
  productName, productSlug, variants, initialVariantId, editId, requestPrice,
  specs, description, highlights, previousGenLabel, previousGenHighlights, images, colorImages,
}: ProductProps) {
  // Keep the requested SKU even when it just sold out. Only the fallback
  // and equivalent choices should prefer available offers.
  const ranked = useMemo(() => [...variants].sort(compareOffers), [variants]);
  const initial = variants.find(v => v.id === initialVariantId);
  const [chosenId, setChosenId] = useState(initial?.id);
  const [previous, setPrevious] = useState<StudioFinish>();
  const [holding, setHolding] = useState(false);
  const selected = variants.find(v => v.id === chosenId) ?? ranked[0];
  const [orderOpen, setOrderOpen] = useState(Boolean(requestPrice && selected && (selected.price == null || selected.price <= 0) && (!initialVariantId || initial)));
  const [offers, setOffers] = useState<{ filter?: VariantFilter } | null>(null);
  const groups = groupProductSpecs(specs);
  const text = productDescription(description);
  const photos = images ?? [];
  const common = !chosenId && !selected?.inStock && photos.length > 0 && usesGeneralProductGallery(productSlug);
  const exact = Boolean(!common && selected && hasColorPhoto(colorImages, selected));
  const catalogPictures = common ? photos : pickVariantImages(photos, colorImages ?? null, selected);
  // The storefront ships a matching photo for all four finishes, even when a
  // particular SKU lacks its own gallery. Prefer the seller's exact images.
  const studio = supportsStudio(productSlug, selected?.color)
    ? { color: selected.color, photo: exact && catalogPictures[0] || `/catalog/product-photos/september-2026/iphone-18-pro-${selected.color.toLowerCase()}.jpg` }
    : undefined;
  const pictures = studio && !exact ? [studio.photo, ...catalogPictures] : catalogPictures;
  // Holding a colour changes only the view. SKU, price, URL and cart remain selected.
  const preview = studio && holding ? previous : undefined;
  const gallery = <Gallery key={pictures.join("|")} name={productName} slug={productSlug} selected={selected}
    pictures={[...new Set(pictures)]} exact={exact || !!studio} preview={preview} />;
  function choose(variant: Variant) {
    setHolding(false);
    if (variant.color !== selected?.color) setPrevious(studio);
    setChosenId(variant.id);
    replaceQuery(variant.id);
    setOffers(null);
  }

  return (
    <>
      <section className={styles.product} aria-labelledby="product-name" data-studio={studio ? "" : undefined}>
        <div className={styles.gallery}>
          {studio ? (
            <ProductStudio name={productName} color={studio.color} preview={preview?.color} onEndPreview={() => setHolding(false)}>
              {gallery}
            </ProductStudio>
          ) : gallery}
          <div className={styles.tools}>
            {selected && <FavoriteButton variantId={selected.id} />}
            <CompareButton name={productName} slug={productSlug} />
          </div>
        </div>
        <div className={styles.configuration}>
          <h1 id="product-name">{productName}</h1>
          {initialVariantId && !initial && !chosenId && (
            <p role="alert" className={styles.error}>Варианта по этой ссылке больше нет. Проверьте выбранную комплектацию.</p>
          )}
          {selected ? (
            <>
              <div className={styles.priceRow} aria-live="polite" aria-atomic="true">
                <span className="sr-only">{variantLabel(selected, productSlug)}</span>
                {selected.price != null && selected.price > 0
                  ? <strong>{formatPrice(selected.price)}</strong>
                  : selected.inStock && <span className={styles.ask}>Цена по запросу</span>}
                {!catalogInquiry(productSlug, selected.price) && <span className={selected.inStock ? styles.available : styles.hint}>
                  {selected.inStock && <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor"
                    strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="9" cy="9" r="7.3" /><path d="m5.5 9 2.4 2.4 4.6-5" />
                  </svg>}
                  {selected.inStock ? "В наличии" : "Нет в наличии"}
                </span>}
              </div>
              <div className={styles.options}>
                <VariantControls slug={productSlug} selected={selected} variants={ranked} onSelect={choose}
                  afterColor={studio && <ColorHold previous={previous?.color} held={!!preview} onHold={setHolding} />}
                  onResolve={filter => { setHolding(false); setOffers({ filter }); }} />
              </div>
              {variants.length > 1 && (
                <button className={styles.all} type="button" aria-haspopup="dialog" onClick={() => setOffers({})}>
                  Все варианты ({variants.length})
                  <svg width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" strokeWidth="1.7"
                    strokeLinecap="round" strokeLinejoin="round" fill="none" aria-hidden="true"><path d="m6 3 5 5-5 5" /></svg>
                </button>
              )}
              <Actions key={selected.id} selected={selected} editId={editId} slug={productSlug}
                onRequest={() => setOrderOpen(true)} alternative={ranked[0]?.inStock ? () => setOffers({}) : undefined} />
              {offers && <ProductDialog title="Все варианты" onClose={() => setOffers(null)} wide>
                <VariantGrid slug={productSlug} variants={variants} initialFilter={offers.filter}
                  selectedId={selected.id} editId={editId} onSelect={choose} />
              </ProductDialog>}
              {orderOpen && <ProductOrder productName={productName} productSlug={productSlug} selected={selected}
                onClose={() => { setOrderOpen(false); if (requestPrice) replaceQuery(); }} />}
            </>
          ) : <p className={styles.hint}>Эта модель сейчас не в продаже. <Link href="/catalog">Вернуться в каталог</Link></p>}
        </div>
      </section>
      {(text || Boolean(highlights?.length)) && (
        <section className={styles.about}>
          <div>
            <h2>О модели</h2>
            {text && <p>{text}</p>}
          </div>
          {Boolean(highlights?.length) && <ul>{highlights?.map(item => <li key={item}>{item}</li>)}</ul>}
        </section>
      )}
      {previousGenLabel && Boolean(previousGenHighlights?.length) && (
        <section className={styles.about}>
          <h2>Отличия от {previousGenLabel}</h2>
          <ul>{previousGenHighlights?.map(item => <li key={item}>{item}</li>)}</ul>
        </section>
      )}
      {groups.length > 0 && (
        <section className={styles.specs}>
          <h2>Характеристики</h2>
          {["iphone-17-pro-max", "iphone-18-pro-max", "iphone-18-pro", "iphone-duo"].includes(productSlug) ? (
            <ProductSpecsAccordion groups={groups} />
          ) : groups.map(group => (
            <section key={group.title}>
              <h3>{group.title}</h3>
              <dl className="grid md:grid-cols-2">
                {group.entries.map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </section>
      )}
    </>
  );
}
