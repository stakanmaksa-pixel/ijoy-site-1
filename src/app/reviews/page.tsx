import type { Metadata } from "next";
import { ExternalReviews } from "@/components/ExternalReviews";
import { PageHero } from "@/components/PageHero";

export const metadata: Metadata = { title: "Отзывы" };

// Официальный виджет отзывов Яндекс Карт для организации Айджой
// (https://yandex.ru/maps/org/ijoy/61082823448/reviews/) — подтягивает
// реальные отзывы напрямую с Яндекс Карт и обновляется сам по себе, когда
// появляются новые: ничего вручную переносить/публиковать не нужно.
const YANDEX_ORG_ID = "61082823448";
const YANDEX_REVIEWS_URL = `https://yandex.ru/maps/org/ijoy/${YANDEX_ORG_ID}/reviews/`;
const YANDEX_WIDGET_URL = `https://yandex.ru/maps-reviews-widget/${YANDEX_ORG_ID}?comments`;

export default function ReviewsPage() {
  return (
    <>
      <PageHero title="Отзывы" />
      <div className="shop-wrap mb-10 sm:mb-14">
        <div className="shop-panel flex flex-wrap items-center justify-between gap-5 p-5 sm:p-8">
          <p className="max-w-[62ch] leading-relaxed">
            Расскажите о покупке в «Айджой» на Яндекс Картах. Ваш отзыв поможет другим покупателям выбрать магазин.
          </p>
          <a href={YANDEX_REVIEWS_URL} target="_blank" rel="noopener noreferrer" className="shop-primary text-center">
            Оставить отзыв на Яндекс Картах
          </a>
        </div>
        <ExternalReviews url={YANDEX_WIDGET_URL} />
      </div>
    </>
  );
}
