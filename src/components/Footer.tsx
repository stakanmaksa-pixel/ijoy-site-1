import Link from "next/link";
import { NAV_LINKS } from "@/lib/nav";
import { CONTACTS, FOUNDED_YEAR } from "@/lib/contacts";
import { Logo } from "@/components/Logo";


export function Footer() {
  return (
    <footer className="bg-brand-dark text-white">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="space-y-3">
          <div>
            <a
              href={CONTACTS.phoneHref}
              className="mt-2 block font-display text-2xl font-semibold text-accent transition-colors hover:text-white sm:text-3xl"
            >
              {CONTACTS.phone}
            </a>

            <div className="mt-5 text-sm text-white/70">
              <p>г. Москва, Багратионовский проезд, 7к2</p>
              <p>Пн–Вс. с 10:00 до 21:00</p>
            </div>
          </div>

        </div>

        <div className="mt-10 border-t border-white/10 pt-8">
          <div className="flex flex-wrap items-center justify-between gap-6">
            <Logo variant="light" />
            <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/70">
              <Link href="/legal/privacy" className="hover:text-accent">Политика конфиденциальности</Link>
              {NAV_LINKS.map((link) => (
                <Link key={link.href} href={link.href} className="transition-colors hover:text-accent">
                  {link.label}
                </Link>
              ))}
              <a href={CONTACTS.telegramChatUrl} className="transition-colors hover:text-accent">
                Чат для заказов в Telegram
              </a>
              <a href={CONTACTS.telegramChannelUrl} className="transition-colors hover:text-accent">
                Канал Айджой в Telegram
              </a>
            </nav>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10 px-4 py-4 text-center text-xs text-white/50 sm:px-6">
        © {FOUNDED_YEAR}–{new Date().getFullYear()} «Айджой». Все права защищены.
      </div>
    </footer>
  );
}
