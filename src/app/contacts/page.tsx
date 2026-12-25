import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/PageHero";
import { ShopIcon } from "@/components/ShopIcon";
import { CONTACTS, MESSENGERS, STORE_ADDRESS, STORE_HOURS } from "@/lib/contacts";

export const metadata: Metadata = { title: "Контакты" };

const mapUrl = `https://yandex.ru/maps/?text=${encodeURIComponent(STORE_ADDRESS)}`;

export default function ContactsPage() {
  return (
    <>
      <PageHero title="Контакты" />
      <div className="shop-wrap mb-10 grid items-start gap-7 wrap-anywhere sm:mb-14 lg:grid-cols-[1.15fr_1fr] lg:gap-14">
        <section className="shop-panel p-5 sm:p-8">
          <h2 className="font-display text-xl font-medium sm:text-2xl">Связаться с магазином</h2>
          <a className="mt-3 inline-flex min-h-11 items-center gap-2 text-xl font-bold tracking-tight hover:underline sm:text-2xl"
            href={CONTACTS.phoneHref}><ShopIcon name="phone" size={20} />{CONTACTS.phone}</a>
          <p className="text-(--muted)">Ежедневно {STORE_HOURS}</p>
          <nav className="mt-3 divide-y divide-(--line)" aria-label="Telegram">
            {MESSENGERS.map(m => (
              <a key={m.href} href={m.href} target="_blank" rel="noopener noreferrer"
                className="flex min-h-14 flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3">
                <span className="font-semibold">{m.label}</span>
                <span className="text-sm text-(--card-muted)">{m.value}</span>
              </a>
            ))}
          </nav>
        </section>
        <section className="lg:pt-7">
          <h2 className="font-display text-xl font-medium sm:text-2xl">Адрес магазина</h2>
          <address className="mt-3 leading-relaxed not-italic">{STORE_ADDRESS}</address>
          <a className="inline-flex min-h-11 items-center gap-2 font-semibold text-accent hover:underline"
            href={mapUrl} target="_blank" rel="noopener noreferrer">
            Открыть в Яндекс Картах <ShopIcon name="arrow" size={18} />
          </a>
          <h3 className="mt-4 font-bold">Самовывоз со склада</h3>
          <p className="mt-2 max-w-[50ch] leading-relaxed">
            До поездки напишите в Telegram или позвоните менеджеру. Согласуйте место и время выдачи заказа и уточните, где вход.
          </p>
          <Link href="/delivery" className="mt-1 inline-flex min-h-11 items-center text-sm font-semibold text-accent hover:underline">
            Доставка и оплата
          </Link>
        </section>
      </div>
    </>
  );
}
