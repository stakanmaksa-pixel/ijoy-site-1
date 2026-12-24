export function InfoCards({
  title, items, ctaLabel, ctaHref,
}: {
  title: string;
  items: { title: string; text: string }[];
  ctaLabel: string;
  ctaHref: string;
}) {
  return (
    <section className="shop-panel p-5 sm:p-8">
      <h2 className="font-display text-xl font-medium text-balance tracking-tight sm:text-2xl">{title}</h2>
      <dl className="mt-1 mb-2 divide-y divide-(--line)">
        {items.map(item => (
          <div key={item.title} className="py-4">
            <dt className="font-semibold">{item.title}</dt>
            <dd className="mt-1 max-w-[64ch] leading-relaxed text-(--muted)">{item.text}</dd>
          </div>
        ))}
      </dl>
      <a className="shop-primary w-full sm:w-auto" href={ctaHref}>{ctaLabel}</a>
    </section>
  );
}
