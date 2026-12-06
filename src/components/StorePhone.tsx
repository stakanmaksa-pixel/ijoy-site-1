import { CONTACTS } from "@/lib/contacts";

export function StorePhone({ label = "Позвонить" }: { label?: string }) {
  return (
    <a href={CONTACTS.phoneHref} className="inline-flex w-fit flex-wrap items-center gap-x-2 rounded-full bg-brand px-5 py-3 text-sm font-semibold text-white hover:bg-brand-dark">
      <span>{label}</span>
      <span className="whitespace-nowrap">{CONTACTS.phone}</span>
    </a>
  );
}
