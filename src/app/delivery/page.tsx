import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/PageHero";
import { InfoCards } from "@/components/InfoCards";
import { CallbackForm } from "@/components/CallbackForm";
import { FaqAccordion, type FaqItem } from "@/components/FaqAccordion";
import { MOSCOW_DELIVERY } from "@/lib/contacts";

export const metadata: Metadata = { title: "Доставка и оплата" };

const TERMS = [
  {
    title: "В пределах МКАД — 800 ₽",
    text: MOSCOW_DELIVERY,
  },
  {
    title: "От МКАД до ЦКАД",
    text: "1 000 ₽ и ещё 50 ₽ за каждый километр от МКАД.",
  },
  {
    title: "Срочная доставка — от 1 часа",
    text: "Менеджер рассчитает стоимость и уточнит время для вашего адреса.",
  },
];

const FAQ_ITEMS: FaqItem[] = [
  {
    question: "Когда привезут заказ?",
    answer: `${MOSCOW_DELIVERY} Более поздние заказы передаём в доставку на следующий день. Точное время согласует менеджер.`,
  },
  {
    question: "Можно забрать заказ самостоятельно?",
    answer: "Да, со склада. Перед поездкой напишите в Telegram или позвоните менеджеру, чтобы согласовать место и время выдачи заказа.",
  },
  {
    question: "Как получить заказ в другом регионе?",
    answer: "Доставку за пределы Москвы и Московской области оформляет менеджер. Способ и сроки согласуем при оформлении заказа.",
  },
  {
    question: "Как оплатить заказ?",
    answer: "Позвоните в магазин, чтобы подтвердить наличие, цену и время доставки. При получении можно расплатиться картой любого банка или наличными.",
  },
  {
    question: "Что проверить при получении?",
    answer: "Сверьте модель, цвет и комплектацию с заказом. Проверьте, что получили документы на покупку. Если дата начала гарантии не указана, уточните её у менеджера.",
  },
];

export default function DeliveryPage() {
  return (
    <>
      <PageHero title="Доставка и оплата" />
      <div className="shop-wrap space-y-8 pb-12 sm:space-y-12 sm:pb-16">
        <div className="grid items-start gap-8 lg:grid-cols-2 lg:gap-14">
          <InfoCards title="Москва и область" items={TERMS} ctaLabel="Уточнить доставку" ctaHref="#delivery-form" />
          <div className="lg:pt-7">
            <FaqAccordion items={FAQ_ITEMS} />
            <Link href="/warranty" className="mt-2 inline-flex min-h-11 items-center text-sm font-medium text-accent hover:underline">
              Возврат и гарантия
            </Link>
          </div>
        </div>
        <CallbackForm id="delivery-form" title="Вопрос о доставке" source="Доставка заказов"
          subtitle="Уточните сроки и стоимость доставки или согласуйте с менеджером место и время самовывоза." />
      </div>
    </>
  );
}
