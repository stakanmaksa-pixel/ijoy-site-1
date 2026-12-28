import Link from "next/link";
import { NAV_LINKS } from "@/lib/nav";
import { CONTACTS, FOUNDED_YEAR, MESSENGERS, STORE_ADDRESS, STORE_HOURS } from "@/lib/contacts";
import { Logo } from "@/components/Logo";

export function Footer() {
  return (
    <footer className="bg-brand-dark pt-9 pb-24 text-sm text-(--muted) wrap-anywhere sm:pt-12 md:pb-10 [&_a:hover]:text-accent [&_a:hover]:underline [&_a]:underline-offset-4 [&_nav_a]:inline-flex [&_nav_a]:min-h-11 [&_nav_a]:items-center">
      <div className="shop-wrap">
        <div className="grid gap-8 md:grid-cols-[1.4fr_1fr_1fr] lg:gap-14">
          <div>
            <Logo className="mb-4 min-h-11 w-fit" />
            <a className="inline-flex min-h-11 items-center text-xl font-semibold text-foreground sm:text-2xl"
              href={CONTACTS.phoneHref}>{CONTACTS.phone}</a>
            <p className="mt-3 leading-relaxed">{STORE_ADDRESS}</p>
            <p className="mt-1">Ежедневно {STORE_HOURS}</p>
          </div>
          <nav aria-label="Магазин">
            <h2 className="mb-2 text-base font-semibold text-foreground">Магазин</h2>
            <div className="grid grid-cols-2 gap-x-4 md:grid-cols-1 lg:grid-cols-2">
              <Link href="/catalog">Каталог</Link>
              {NAV_LINKS.map(link => <Link key={link.href} href={link.href}>{link.label}</Link>)}
            </div>
          </nav>
          <nav aria-label="Telegram и ВКонтакте">
            <h2 className="mb-2 text-base font-semibold text-foreground">На связи</h2>
            <div className="grid">
              {MESSENGERS.map(m => (
                <a key={m.href} href={m.href} target="_blank" rel="noopener noreferrer">{m.label}</a>
              ))}
            </div>
          </nav>
        </div>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-(--line) pt-4 sm:mt-8">
          <Link className="inline-flex min-h-11 items-center" href="/legal/privacy">Политика конфиденциальности</Link>
          <Link className="inline-flex min-h-11 items-center" href="/legal/privacy#metrika">Cookies и Яндекс Метрика</Link>
          <p>© {FOUNDED_YEAR}–{new Date().getFullYear()} «Айджой». Все права защищены.</p>
        </div>
      </div>
    </footer>
  );
}
