import { ManagerContacts } from "./CallbackForm";

export function WarrantyClaimForm() {
  return (
    <section id="warranty-form" className="grid items-center gap-6 rounded-[20px] bg-(--surface) p-5 sm:p-8 lg:grid-cols-[1.3fr_1fr] lg:gap-14">
      <div>
        <h2 className="font-display text-xl font-medium tracking-tight sm:text-2xl">Гарантийное обращение</h2>
        <p className="mt-3 leading-relaxed text-(--muted)">
          Назовите модель и опишите, что произошло с устройством. Менеджер подскажет, как передать его на проверку.
          Для первого обращения паспорт, IMEI и фотографии документов не нужны.
        </p>
      </div>
      <ManagerContacts />
    </section>
  );
}
