const outlines = {
  menu: "M3 5h18M3 12h18M3 19h18",
  close: "m5 5 14 14M19 5 5 19",
  search: "M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Zm-2 5.5 5 5",
  heart: "M12 21C9 19 2 14 2 8.5A5.5 5.5 0 0 1 12 5.4 5.5 5.5 0 0 1 22 8.5C22 14 15 19 12 21Z",
  compare: "M5 20V10m7 10V4m7 16v-7",
  cart: "M2 3h2l3 12h12l2.5-9H5M10 19.5a1 1 0 1 1-2 0 1 1 0 1 1 2 0Zm9 0a1 1 0 1 1-2 0 1 1 0 1 1 2 0Z",
  phone: "M7.2 3H4.4A1.5 1.5 0 0 0 3 4.7C3.9 13.2 10.8 20.1 19.3 21a1.5 1.5 0 0 0 1.7-1.4v-3a1.6 1.6 0 0 0-1.2-1.5l-3.1-.9a1.5 1.5 0 0 0-1.6.4l-1.4 1.5a15 15 0 0 1-5.8-5.8l1.5-1.4a1.5 1.5 0 0 0 .4-1.6l-1-3.1A1.6 1.6 0 0 0 7.2 3Z",
  next: "m9 5 7 7-7 7", back: "m15 5-7 7 7 7", arrow: "M3 12h18m-7-7 7 7-7 7",
  shield: "m12 2 8 3v6q0 7-8 11-8-4-8-11V5Zm-4 9 3 3 5-5",
  delivery: "M4 17H2V5h12v12H9m5-9h4l4 5v4h-2m-11 0a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Zm11 0a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z",
  reviews: "M5 3h14q2 0 2 2v10q0 2-2 2H9l-6 4V5q0-2 2-2Zm2 5h10M7 12h6",
  exchange: "M3 7h17l-4-4m5 14H4l4 4",
  trash: "M3 6h18M9 6V3h6v3m-10 0 1 15h12l1-15m-9 4v7m4-7v7",
};

export function ShopIcon({ name, size = 22 }: { name: keyof typeof outlines; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth={name === "compare" ? 2.4 : 1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={outlines[name]} />
  </svg>;
}
