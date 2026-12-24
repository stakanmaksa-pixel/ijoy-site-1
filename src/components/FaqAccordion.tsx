export type FaqItem = { question: string; answer: string };

export function FaqAccordion({ items }: { items: FaqItem[] }) {
  return (
    <section>
      <h2 className="mb-4 font-display text-xl font-medium tracking-tight sm:text-2xl">Частые вопросы</h2>
      <div className="divide-y divide-(--line)">
        {items.map(item => (
          <details name="faq" key={item.question} className="group">
            <summary className="flex min-h-14 list-none items-center justify-between gap-4 py-4 font-semibold hover:text-accent [&::-webkit-details-marker]:hidden">
              {item.question}
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
                className="shrink-0 text-accent transition-transform group-open:rotate-180">
                <path d="m6 9 6 6 6-6" />
              </svg>
            </summary>
            <p className="max-w-[65ch] pb-5 leading-relaxed text-(--muted)">{item.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
