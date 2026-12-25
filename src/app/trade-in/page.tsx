import type { Metadata } from "next";
import { PageHero } from "@/components/PageHero";
import { InfoCards } from "@/components/InfoCards";
import { CallbackForm } from "@/components/CallbackForm";
import { FaqAccordion, type FaqItem } from "@/components/FaqAccordion";

export const metadata: Metadata = { title: "Trade-In" };

const STEPS = [
  {
    title: "Узнайте примерную стоимость",
    text: "Напишите в Telegram или позвоните. Назовите модель, объём памяти и состояние устройства. Расскажите о повреждениях и о том, что сохранилось из комплекта.",
  },
  {
    title: "Принесите устройство на проверку",
    text: "Согласуйте время визита с менеджером. После осмотра мы назовём итоговую сумму выкупа.",
  },
  {
    title: "Получите деньги за устройство",
    text: "Если сумма вас устроит, вы сможете использовать её для покупки новой техники в «Айджой».",
  },
];

const FAQ_ITEMS: FaqItem[] = [
  {
    question: "Какие устройства можно сдать?",
    answer:
      "Принимаем смартфоны, ноутбуки, планшеты, часы и наушники Apple, а также отдельные модели смартфонов и планшетов Samsung и Xiaomi. Перед поездкой уточните у менеджера, подходит ли ваша модель.",
  },
  {
    question: "В каком состоянии должна быть техника?",
    answer:
      "Устройство должно работать и не иметь серьёзных видимых повреждений. Хорошее внешнее состояние и полный комплект могут увеличить сумму выкупа.",
  },
  {
    question: "Где проходит обмен и сколько он занимает?",
    answer:
      "Обмен проходит в нашем сервисном центре. Сдать старое устройство и купить новое можно за один визит в течение часа.",
  },
  {
    question: "Можно сдать несколько устройств?",
    answer:
      "Да, количество устройств не ограничено. Каждое оценим отдельно.",
  },
];

export default function TradeInPage() {
  return (
    <>
      <PageHero title="Trade-In" />
      <div className="shop-wrap space-y-8 pb-12 sm:space-y-12 sm:pb-16">
        <div className="grid items-start gap-8 lg:grid-cols-2 lg:gap-14">
          <InfoCards title="Как обменять устройство" items={STEPS} ctaLabel="Обсудить оценку" ctaHref="#tradein-form" />
          <div className="lg:pt-7">
            <FaqAccordion items={FAQ_ITEMS} />
          </div>
        </div>
        <CallbackForm id="tradein-form" title="Оценка устройства" source="Trade-In"
          subtitle="Сообщите модель, объём памяти, состояние и комплектацию. Менеджер уточнит детали и согласует время визита." />
      </div>
    </>
  );
}
