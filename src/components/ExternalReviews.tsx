import { ReviewWidget } from "@/components/ReviewWidget";

export function ExternalReviews({ url }: { url: string }) {
  // Keep the existing per-view opt-in, independent of analytics preferences.
  return (
    <section className="shop-panel p-5 sm:p-8">
      <h2 className="font-display text-xl font-medium tracking-tight sm:text-2xl">Что говорят покупатели</h2>
      <p className="mt-3 max-w-[62ch] leading-relaxed text-(--muted)">
        Отзывы откроются на этой странице. Виджет Яндекс Карт загрузится только после нажатия кнопки.
      </p>
      <ReviewWidget src={url} />
    </section>
  );
}
