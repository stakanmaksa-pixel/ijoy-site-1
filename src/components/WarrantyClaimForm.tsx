import { ManagerContacts } from "./CallbackForm";

export function WarrantyClaimForm() {
  return (
    <section id="warranty-form" className="grid items-center gap-6 rounded-[20px] bg-(--surface) p-5 sm:p-8 lg:grid-cols-[1.3fr_1fr] lg:gap-14">
      <div>
        <h2 className="font-display text-xl font-medium tracking-tight sm:text-2xl">Устройство работает неправильно?</h2>
        <p className="mt-3 leading-relaxed text-(--muted)">
          Напишите в Telegram или позвоните. Назовите модель и опишите неисправность.
          Менеджер подскажет, как передать устройство на проверку.
        </p>
        <p className="mt-2 text-sm leading-relaxed text-(--muted)">
          Для первого обращения паспорт, IMEI и фотографии документов не нужны.
        </p>
      </div>
      <ManagerContacts />
    </section>
  );
}
