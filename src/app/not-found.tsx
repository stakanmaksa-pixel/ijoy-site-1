import Link from "next/link";

export default function NotFound() {
  return (
    <div className="shop-wrap py-8 sm:py-12">
      <section className="shop-panel px-5 py-12 text-center sm:py-16">
        <p className="mb-3 text-sm font-semibold text-(--card-muted)">Ошибка 404</p>
        <h1 className="shop-title">Страница не найдена</h1>
        <p className="mx-auto mt-3 max-w-[46ch] text-balance leading-relaxed">
          Проверьте адрес или найдите нужную модель в каталоге.
        </p>
        <Link href="/catalog" className="shop-primary mt-6">Перейти в каталог</Link>
      </section>
    </div>
  );
}
