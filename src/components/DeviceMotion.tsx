"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { PhotoBounds } from "@/lib/catalogPhotos";
import s from "./DeviceMotion.module.css";

// Each cutout is aligned to its original category photo.
const artwork = {
  naushniki: { view: "buds5", width: 752, height: 636 },
  noutbuki: { view: "air", width: 980, height: 654 },
  chasy: { view: "watch12", width: 350, height: 350 },
} as const;

type Artwork = { view: string; width: number; height: number };
type CardProps = { slug: string; src: string; bounds: PhotoBounds | null };

// Other angles and editorial uploads must keep the original photograph.
function cardArtwork(slug: string, src: string): Artwork | undefined {
  const root = "/catalog/product-photos/";
  if (slug.startsWith("airpods-")) {
    if (src === root + "september-2026/airpods-5.jpg") return artwork.naushniki;
    if (src === root + "audio/airpods-4.jpg" || src === root + "audio/airpods-4-anc.jpg")
      return { view: "buds4", width: 1200, height: 1200 };
    if (src === root + "audio/airpods-pro-2.jpg") return { view: "budsPro2", width: 1200, height: 1200 };
    if (src === root + "audio/airpods-pro-3.jpg") return { view: "budsPro3", width: 1200, height: 1200 };
  }
  if (slug.startsWith("apple-watch-")) {
    if (/^\/catalog\/product-photos\/september-2026\/apple-watch-series-12-[a-z-]+\.jpg$/.test(src))
      return artwork.chasy;
    if (!src.startsWith(root + "apple-watches/apple-watch-")) return;
    const file = src.slice((root + "apple-watches/apple-watch-").length);
    if (/^series-11-[a-z-]+\.png$/.test(file))
      return { view: file === "series-11-silver.png" ? "watch11Silver" : "watch11", width: 1600, height: 1600 };
    if (/^se-3-(midnight|starlight)-(40|44)\.png$/.test(file))
      return { view: file.endsWith("-44.png") ? "watchSe44" : "watchSe", width: 1600, height: 1600 };
    if (/^ultra-3-[a-z-]+\.png$/.test(file)) return { view: "watchUltra3", width: 1600, height: 1600 };
    if (/^ultra-4-[a-z-]+\.jpg$/.test(file)) {
      const offset = file.includes("ocean-band") ? "" : file.includes("milanese") ? "Metal" : "Loop";
      return { view: "watchUltra4" + offset, width: 752, height: 720 };
    }
  }
  const photo = (model: string) => src === `/uploads/products/${slug}/${model}-hero.jpg`
    || src === `/uploads/products/lavender-preview/${model}-hero.jpg`;
  if (slug.startsWith("macbook-air-") && photo("air")) return artwork.noutbuki;
  if (slug.startsWith("macbook-pro-") && photo("pro")) return { view: "pro", width: 980, height: 654 };
}

function Clock({ time }: { time: string }) {
  return <time dateTime={time || undefined} className={s.clock}>
    {time && <svg viewBox="0 0 170 200" preserveAspectRatio="none" focusable="false">
      <text x="81" y="95" fill="#fbfaff">{time.slice(0, 2)}</text>
      <text x="81" y="176" fill="#b9a9ff">{time.slice(3)}</text>
      <circle cx="148" cy="93" r="5" fill="var(--lime)" />
      <circle cx="148" cy="109" r="5" fill="var(--lime)" />
    </svg>}
  </time>;
}

export function DeviceMotion({ slug, src }: { slug: keyof typeof artwork; src: string }) {
  return <Motion slug={slug} src={src} bounds={null} art={artwork[slug]} />;
}

export function CardMotion({ slug, src, bounds }: CardProps) {
  const art = cardArtwork(slug, src);
  if (!art || (bounds && (bounds.width !== art.width || bounds.height !== art.height))) return null;
  return <Motion slug={slug} src={src} bounds={bounds} art={art} card />;
}

function Motion({ slug, src, bounds, art, card }: CardProps & { art: Artwork; card?: boolean }) {
  const { view, width, height } = art;
  const watch = view.startsWith("watch");
  const tile = useRef<HTMLSpanElement>(null);
  const [active, setActive] = useState(false);
  const [preview, setPreview] = useState(false);
  const [time, setTime] = useState("");

  useEffect(() => {
    const node = tile.current;
    const link = node?.closest("a");
    if (!node || !link) return;
    const photo = card ? node.parentElement?.querySelector<HTMLImageElement>("[data-product-photo]") : null;
    const motion = matchMedia("(prefers-reduced-motion: no-preference)");
    const coarse = matchMedia("(pointer: coarse)");
    const events = new AbortController();
    const { signal } = events;
    let minute: number;
    let demo: number;
    let observer: IntersectionObserver | undefined;
    let hovered = false;
    let focused = false;
    let pressed = false;
    let showing = false;

    function tick() {
      const now = new Date();
      const two = (n: number) => String(n).padStart(2, "0");
      setTime(two(now.getHours()) + ":" + two(now.getMinutes()));
      minute = window.setTimeout(tick, 60000 - now.getSeconds() * 1000 - now.getMilliseconds());
    }

    function refresh() {
      const matches = !card || (photo?.dataset.productPhoto === src
        && photo.naturalWidth === width && photo.naturalHeight === height);
      const open = matches && motion.matches && (hovered || focused || pressed || showing);
      setActive(open);
      setPreview(motion.matches && showing);
      window.clearTimeout(minute);
      if (open && watch) tick();
    }

    // Listen on the whole link. The first tap always navigates normally.
    link.addEventListener("pointerenter", e => { hovered = e.pointerType !== "touch"; refresh(); }, { signal });
    link.addEventListener("pointerleave", () => { hovered = pressed = false; refresh(); }, { signal });
    link.addEventListener("pointerdown", () => { pressed = true; refresh(); }, { signal });
    link.addEventListener("pointerup", () => { pressed = false; refresh(); }, { signal });
    link.addEventListener("pointercancel", () => { hovered = pressed = false; refresh(); }, { signal });
    link.addEventListener("focus", () => { focused = link.matches(":focus-visible"); refresh(); }, { signal });
    link.addEventListener("blur", () => { focused = false; refresh(); }, { signal });
    motion.addEventListener("change", refresh, { signal });
    photo?.addEventListener("load", refresh, { signal });

    if (!card && coarse.matches && motion.matches && window.IntersectionObserver) {
      observer = new IntersectionObserver(([entry]) => {
        if (entry.intersectionRatio < 0.6 || !motion.matches) return;
        observer?.disconnect();
        showing = true;
        refresh();
        demo = window.setTimeout(() => { showing = false; refresh(); }, 1800);
      }, { threshold: 0.6 });
      observer.observe(node);
    }
    return () => {
      events.abort();
      observer?.disconnect();
      window.clearTimeout(demo);
      window.clearTimeout(minute);
    };
  }, [card, src, watch, width, height]);

  const placement = {
    "--ratio": bounds ? bounds.w / bounds.h : width / height,
    "--asset": watch || (card && !active) ? undefined : `url("${src}")`,
  } as CSSProperties;
  const crop = bounds ? {
    width: (100 * width / bounds.w) + "%",
    height: (100 * height / bounds.h) + "%",
    left: (-100 * bounds.x / bounds.w) + "%",
    top: (-100 * bounds.y / bounds.h) + "%",
  } : undefined;
  return <span ref={tile} className={s.device} data-motion={slug} data-view={view}
    data-card={card || undefined} data-cropped={!!bounds || undefined}
    data-preview={preview || undefined} data-active={active || undefined} aria-hidden="true">
    {!card && <Image alt="" src={src} width={width} height={height} unoptimized />}
    <span className={s.frame} style={placement}>
      <span className={s.art} style={crop}>
        {watch ? <Clock time={time} /> : view.startsWith("buds") ? (
          <span className={s.case}>
            {!card && <span className={s.caseBase} />}
            <span className={s.top}>
              <span className={s.buds} />
              <span className={s.lid} data-lid="" />
            </span>
          </span>
        ) : (
          <>
            {!card && <span className={s.base} />}
            <span className={s.screen} data-screen="" />
          </>
        )}
      </span>
    </span>
  </span>;
}
