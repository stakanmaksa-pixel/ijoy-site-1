// A schematic icon keeps an unphotographed model distinct from a real product shot.
const paths = {
  laptop: "M10 42V16a3 3 0 0 1 3-3h38a3 3 0 0 1 3 3v26M4 43h56l-4 6a5 5 0 0 1-4 2H12a5 5 0 0 1-4-2ZM27 43v2h10v-2M27 29l6-6m-2 12 9-9",
  tablet: "M18 5h28a4 4 0 0 1 4 4v46a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4V9a4 4 0 0 1 4-4ZM27 54h10M27 30l6-6m-3 13 9-9",
  watch: "M21 15l2-11h18l2 11M21 49l2 11h18l2-11M24 15h16q9 0 9 9v16q0 9-9 9H24q-9 0-9-9V24q0-9 9-9ZM53 26v6M32 22v11l7 4",
  vacuum: "M16 53 33 23l4 2-17 30M10 51l17 6-1 4-20-6ZM30 19l7-13 13 7-7 13ZM46 11l9 5-6 10-4-2M49 26l-3 9-5-3 3-9M34 12l12 7",
  image: "M12 11h40a5 5 0 0 1 5 5v32a5 5 0 0 1-5 5H12a5 5 0 0 1-5-5V16a5 5 0 0 1 5-5ZM7 43l13-13 11 11 13-16 13 16M32 22a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
};

export function ProductPlaceholder({ slug, compact }: { slug: string; compact?: boolean }) {
  const icon = /macbook|laptop/.test(slug) ? "laptop" : /ipad|tablet/.test(slug) ? "tablet"
    : /watch/.test(slug) ? "watch" : /dyson-v\d/.test(slug) ? "vacuum" : "image";
  return <span className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-sm text-(--muted)">
    <svg aria-hidden="true" className="h-[42%] max-h-32 w-[50%] text-accent" viewBox="0 0 64 64" fill="none">
      <circle cx="32" cy="32" r="31" fill="var(--selected)" />
      <path d={paths[icon]} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
    {!compact && "Фото пока нет"}
  </span>;
}
