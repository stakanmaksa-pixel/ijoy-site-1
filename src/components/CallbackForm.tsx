import { CONTACTS } from "@/lib/contacts";
import { ShopIcon } from "./ShopIcon";

export function ManagerContacts({ children }: { children?: React.ReactNode }) {
  return (
    <div className="grid min-w-0 content-center gap-2 text-center">
      {children || (
        <a className="shop-primary w-full" target="_blank" rel="noopener noreferrer" href={CONTACTS.telegramChatUrl}>
          Написать в Telegram
        </a>
      )}
      <a className="inline-flex min-h-12 flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded-xl bg-(--selected) px-3 py-2 text-base font-semibold text-foreground hover:text-accent"
        href={CONTACTS.phoneHref} aria-label={"Позвонить " + CONTACTS.phone}>
        <ShopIcon name="phone" size={18} />
        <span className="whitespace-nowrap">{CONTACTS.phone}</span>
      </a>
    </div>
  );
}

export function CallbackForm({
  title, subtitle = "Расскажите, какую технику ищете. Поможем сравнить модели и уточним наличие.", id, className, children,
}: {
  title: string; source: string; subtitle?: string; id?: string;
  className?: string; children?: React.ReactNode; lightText?: boolean;
}) {
  return (
    <section id={id} className={className ?? "grid items-center gap-5 rounded-[22px] bg-(--surface) p-5 sm:p-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-10 lg:p-10"}>
      <div>
        <h2 className="shop-title">{title}</h2>
        <p className="mt-3 max-w-md text-base leading-6 text-(--muted)">{subtitle}</p>
      </div>
      <ManagerContacts>{children}</ManagerContacts>
    </section>
  );
}
