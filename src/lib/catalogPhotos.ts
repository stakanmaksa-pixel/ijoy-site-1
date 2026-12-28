import { resolveHeadphonePhoto } from "./headphonePhotos";
import bounds from "./catalogPhotoBounds.json";
import appleWatchPhotos from "./appleWatchPhotoReplacements.json";
import accessoryBounds from "./accessoryPhotoBounds.json";
import finishBounds from "./finishPhotoBounds.json";
import { iphone2026RuntimePhoto } from "./iphone2026Photos";
import outlines from "./catalogOutlines.json";
import type { CSSProperties } from "react";

export type PhotoBounds = { width: number; height: number; x: number; y: number; w: number; h: number };

const ROOT = "/catalog/product-photos/gaming-lifestyle/";
const APPLE = "/catalog/product-photos/apple-original/";
// Use the original matching front/back view without the old rectangular canvas.
// Only known seed filenames are mapped. A new editor upload always wins.
const iphone14Covers: Record<string, string> = {
  "legacy-bd5938a3d3-01.webp": "yellow-select-202303",
  "restore-3703c7a5f0-01.webp": "red-select-202209",
  "restore-b55847ebc2-01.webp": "blue-select-202209",
  "restore-17aedabcda-01.webp": "purple-select-202209",
  "restore-7ea9531cc6-01.webp": "midnight-select-202209",
  "restore-b32d2802b5-01.webp": "starlight-select-202209",
};

export function withCatalogFallback(slug: string, images: string[]): string[] {
  if (slug === "dyson-v15-detect" && !images.length) return ["/catalog/product-photos/dyson/legacy-v15.png"];
  return slug === "mac-studio-m4-max" && !images.length
    ? [APPLE + "mac-studio-hero-202503.png"] : images;
}

const REPLACEMENTS: Record<string, string> = {
  "steam-deck-oled.jpg": "steam-deck-oled-v2.png",
  "steam-deck-dock.jpg": "steam-deck-dock-v2.png",
  "dualsense-edge.jpg": "dualsense-edge-v2.png",
  "ps-portal.png": "ps-portal-v2.png",
  "nintendo-switch-2.webp": "nintendo-switch-2-v2.png",
  "logitech-g923.jpg": "logitech-g923-v2.png",
  "logitech-g29.jpg": "logitech-g29-v2.png",
  "meta-quest-3.webp": "meta-quest-3-v3.jpg",
  "meta-quest-3s.webp": "meta-quest-3s-v2.jpg",
  "nintendo-switch-oled.png": "nintendo-switch-oled-v3.jpg",
  "valve-steam-machine.jpg": "valve-steam-machine-cover.jpg",
};

// Only known catalogue assets are normalized. Editor uploads keep their framing.
export function resolveCatalogPhoto(url: string, slug?: string, region?: string | null): string {
  if (url === "/catalog/product-photos/september-2026/airpods-5.jpg") {
    if (slug === "airpods-5") return "/catalog/product-photos/audio/airpods-5-usbc.jpg";
    if (slug === "airpods-5-wireless") return "/catalog/product-photos/audio/airpods-5-wireless.jpg";
  }
  const prefix = "/uploads/products/iphone-14/";
  if (url.startsWith(prefix)) {
    const cover = iphone14Covers[url.slice(prefix.length)];
    if (typeof cover === "string") return APPLE + "iphone-14-" + cover + ".png";
  }
  const iphonePhoto = iphone2026RuntimePhoto(url);
  if (iphonePhoto !== url) return iphonePhoto;
  // Replace only exact legacy imports; arbitrary editor uploads retain their image and framing.
  const watchPhoto = (appleWatchPhotos as Record<string, string>)[url];
  if (watchPhoto) return watchPhoto;
  if (region === "С Steam Controller" &&
    ["valve-steam-machine.jpg", "valve-steam-machine-cover.jpg"].some(file => url === ROOT + file)) {
    return ROOT + "valve-steam-machine-v2.jpg";
  }
  if (url === `${ROOT}ps5-slim.png`) {
    if (slug === "playstation-5-slim-disc-rev2") return `${ROOT}ps5-slim-disc-v2.png`;
    if (slug === "playstation-5-slim-digital-rev2") return `${ROOT}ps5-slim-digital-v2.png`;
  }
  if (url.startsWith(ROOT) && REPLACEMENTS[url.slice(ROOT.length)]) {
    return ROOT + REPLACEMENTS[url.slice(ROOT.length)];
  }
  return resolveHeadphonePhoto(url);
}

export function catalogPhotoBounds(url: string): PhotoBounds | null {
  if (url === APPLE + "mac-studio-hero-202503.png") {
    return { width: 1440, height: 1440, x: 301, y: 513, w: 838, h: 414 };
  }
  return (finishBounds as Record<string, PhotoBounds>)[url] ??
    (accessoryBounds as Record<string, PhotoBounds>)[url] ?? (bounds as Record<string, PhotoBounds>)[url] ?? null;
}

// Keep colour, light and surface finish entirely in the source photograph.
// The mask follows only the connected outer edge and scales with object-fit.
export function catalogPhotoStyle(src: string): CSSProperties {
  const id = (outlines as Record<string, string>)[src];
  if (!id) return {};
  const mask = `url("/catalog/outlines/${id}.svg") center / contain no-repeat content-box`;
  return { mask, WebkitMask: mask };
}
