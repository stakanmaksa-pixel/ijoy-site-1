import type { Metadata } from "next";
import { PageHero } from "@/components/PageHero";
import { CONTACTS } from "@/lib/contacts";

export const metadata: Metadata = { title: "Контакты" };


export default function ContactsPage() {
  return (
    <div>
      <PageHero title="Контакты Магазина Айджой" highlight="Магазина" />

      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <a
          href={CONTACTS.phoneHref}
          className="mt-2 block font-display text-2xl font-semibold text-accent transition-colors hover:text-brand sm:text-3xl"
        >
          {CONTACTS.phone}
        </a>

        <div className="mt-5 text-sm text-zinc-500">
          <p>г. Москва, Багратионовский проезд, 7к2</p>
          <p>Работаем каждый день с 10:00 до 21:00</p>
        </div>

        <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium">
          <a href={CONTACTS.telegramChatUrl} className="underline underline-offset-4 hover:text-brand">
            Чат для заказов в Telegram
          </a>
          <a href={CONTACTS.telegramChannelUrl} className="underline underline-offset-4 hover:text-brand">
            Канал Айджой в Telegram
          </a>
        </div>
      </div>
    </div>
  );
}
