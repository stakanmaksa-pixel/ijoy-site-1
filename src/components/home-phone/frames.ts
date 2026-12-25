import type { PhoneRenderer } from "./scene";

// The small upright turntable has 120 views. The larger one is the 48-view
// fallback for the interactive banner and the product viewer.
export async function frameRenderer(color: string, size: "large" | "tile" = "large"): Promise<PhoneRenderer> {
  const canvas = document.createElement("canvas");
  canvas.dataset.renderer = "frames";
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Cannot display turntable");
  const [columns, rows] = size === "tile" ? [15, 8] : [8, 6];
  const count = columns * rows;
  const cache = new Map<string, HTMLImageElement>();
  let version = 0;
  let sheet: HTMLImageElement;
  let lastFrame = -1;

  async function setColor(name: string) {
    const key = name.toLowerCase();
    if (!/^(glacier|silver|black|burgundy)$/.test(key)) throw new Error("Unknown finish");
    const id = ++version;
    const image = cache.get(key) ?? new Image();
    if (!image.src) image.src = "/home/turn/" + (size === "tile" ? "tile-" : "") + key + ".webp";
    await image.decode();
    if (id !== version) return;
    cache.delete(key);
    // Keep the previous finish ready for hold-to-compare.
    if (cache.size >= 2) cache.delete(cache.keys().next().value!);
    cache.set(key, image);
    sheet = image;
    lastFrame = -1;
  }
  await setColor(color);
  return {
    canvas, setColor,
    draw(_time, progress, angle) {
      const step = Math.round((angle - 1.2 * progress) * count / (2 * Math.PI));
      const index = ((step % count) + count) % count;
      if (lastFrame === index) return false;
      lastFrame = index;
      const w = sheet.naturalWidth / columns, h = sheet.naturalHeight / rows;
      const dw = canvas.height * w / h;
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.drawImage(sheet, index % columns * w, Math.floor(index / columns) * h, w, h,
        (canvas.width - dw) / 2, 0, dw, canvas.height);
      return false;
    },
    resize(width, height) {
      canvas.height = sheet.naturalHeight / rows;
      canvas.width = Math.round(width / height * canvas.height);
      lastFrame = -1;
    },
    dispose() {
      ++version;
      cache.clear();
    },
  };
}
