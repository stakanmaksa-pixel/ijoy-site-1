import type { Metadata } from "next";
import { PageHero } from "@/components/PageHero";
import { CONTACTS, MESSENGERS, STORE_ADDRESS, STORE_HOURS } from "@/lib/contacts";

export const metadata: Metadata = { title: "Контакты" };

export default function ContactsPage() {
  return (
    <>
      <PageHero title="Контакты" />
      <div className="shop-wrap shop-panel mb-10 grid items-start gap-8 p-5 wrap-anywhere sm:mb-14 sm:p-8 lg:grid-cols-2 lg:gap-14">
        <address className="not-italic">
          <a className="inline-flex min-h-11 items-center text-xl font-bold tracking-tight hover:underline sm:text-3xl"
            href={CONTACTS.phoneHref}>{CONTACTS.phone}</a>
          <p className="mt-4 text-balance leading-relaxed">{STORE_ADDRESS}</p>
          <p className="mt-1 text-(--muted)">Ежедневно {STORE_HOURS}</p>
        </address>
        <nav className="divide-y divide-(--line)" aria-label="Telegram">
          {MESSENGERS.map(m => (
            <a key={m.href} href={m.href} target="_blank" rel="noopener noreferrer"
              className="flex min-h-14 flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3">
              <span className="font-semibold">{m.label}</span>
              <span className="text-sm text-(--card-muted)">{m.value}</span>
            </a>
          ))}
        </nav>
      </div>
    </>
  );
}
