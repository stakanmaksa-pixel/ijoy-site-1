import Image from "next/image";
import Link from "next/link";
import { CallbackForm } from "@/components/CallbackForm";
import { ShopIcon } from "@/components/ShopIcon";
import { CONTACTS, MESSENGERS, MOSCOW_DELIVERY } from "@/lib/contacts";
import s from "./HomeSections.module.css";

const services = [
  ["delivery", "Доставка", MOSCOW_DELIVERY, "delivery"],
  ["warranty", "Гарантия", "Как вернуть товар или сдать его в ремонт.", "shield"],
  ["reviews", "Отзывы", "Что пишут покупатели на Яндекс Картах.", "reviews"],
] as const;

const manager = MESSENGERS.find(messenger => messenger.value === CONTACTS.telegramChat);

export function HomeSections() {
  return <>
    <section className={s.trade} aria-labelledby="trade-in">
      <div className={s.copy}>
        <h2 id="trade-in">Сдайте старое устройство <span>в Trade-In</span></h2>
        <p>Стоимость вашего устройства можно зачесть при покупке нового. Точную сумму назовём после проверки.</p>
        <Link href="/trade-in" className={s.exchange}>
          Как проходит обмен <ShopIcon name="arrow" size={21} />
        </Link>
      </div>
      <div className={s.devices} aria-hidden="true">
        <div className={s.previous}>
          <Image src="/home/iphone-15-pro.webp"
            alt="" width={741} height={893} sizes="(max-width: 700px) 50vw, 340px" />
        </div>
        <div className={s.next}>
          <Image src="/catalog/product-photos/september-2026/iphone-18-pro-glacier.jpg"
            alt="" width={557} height={666} sizes="(max-width: 700px) 50vw, 320px" />
        </div>
      </div>
    </section>

    <section className={s.services} aria-labelledby="purchase">
      <h2 className="shop-title" id="purchase">О покупке</h2>
      {services.map(([path, title, text, icon]) => (
        <Link key={path} href={"/" + path} className={s.row}
          aria-labelledby={path + "-label"} aria-describedby={path + "-summary"}>
          <ShopIcon name={icon} size={27} />
          <span id={path + "-label"}>{title}</span>
          <p id={path + "-summary"}>{text}</p>
          <ShopIcon name="arrow" size={23} />
        </Link>
      ))}
    </section>

    <CallbackForm id="help" className={s.help} title="Помочь с выбором?" source="Главная" lightText
      subtitle="Позвоните нам или напишите в Telegram. Поможем выбрать модель, память и цвет.">
      {manager && <a className={s.telegram} href={manager.href} target="_blank" rel="noopener noreferrer"
        aria-label="Написать в Telegram менеджеру магазина">
        <svg aria-hidden="true" width="21" height="21" fill="currentColor" viewBox="0 0 24 24">
          <path d="M21.5 3.4 2.7 10.7c-1.3.5-1.3 1.2-.1 1.6l4.8 1.5 10.7-6.7c.5-.3.9-.1.5.3L10 15.1l-.3 4.5c.5 0 .7-.2 1-.5l2.4-2.3 5 3.7c.9.5 1.5.2 1.7-.9l3.1-14.8c.3-1.4-.5-1.8-1.4-1.4Z" />
        </svg>
        Написать в Telegram
      </a>}
    </CallbackForm>
  </>;
}
