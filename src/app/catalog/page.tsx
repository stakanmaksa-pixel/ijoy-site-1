import type { Metadata } from "next";
import Link from "next/link";
import { ProductCard } from "@/components/ProductCard";
import { CallbackForm } from "@/components/CallbackForm";
import { CatalogAutoForm } from "@/components/CatalogAutoForm";
import { getCategoriesWithCounts, getCatalogResults } from "@/lib/catalog";
import { byPrice, catalogHref, readCatalogQuery } from "@/lib/catalogFiltering";
import styles from "./catalog.module.css";
import collection from "./collections.module.css";
import { dysonSections, dysonTypes } from "@/lib/dysonSections";

export const metadata: Metadata = { title: "Каталог" };

// Keep long categories navigable without hydrating hundreds of card actions.
const pageSize = 36;

export default async function CatalogPage({ searchParams }: PageProps<"/catalog">) {
  const { filters, sort, page } = readCatalogQuery(await searchParams);
  const [categories, { products, index, suggestedSearch }] = await Promise.all([
    getCategoriesWithCounts(), getCatalogResults(filters),
  ]);
  if (sort) products.sort(byPrice(sort));
  else products.sort((a, b) => Number(a.minPrice == null) - Number(b.minPrice == null)
    || Number(b.hasStock) - Number(a.hasStock));
  const category = categories.find(c => c.slug === filters.categorySlug);
  const { search } = filters;
  const pageCount = Math.ceil(products.length / pageSize);
  const currentPage = Math.min(page, pageCount || 1);
  const isDyson = category?.slug === "daisony";
  const selectedType = isDyson && search && dysonTypes.includes(search) ? search : undefined;
  const heading = selectedType ? selectedType + " Dyson" : search ? "Результаты поиска" : isDyson ? "Dyson" : category?.name ?? "Каталог";
  // Keep the user's explicit price order global. Otherwise group before pagination.
  const dysonOnly = isDyson || (products.length > 0 && products.every(p => p.brand === "Dyson"));
  const grouped = dysonOnly && !sort && !selectedType;
  const ordered = grouped ? dysonSections(products).flatMap(section => section.models) : products;
  const visible = ordered.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const sections = grouped ? dysonSections(visible) : [];
  function renderCards(items: typeof products) {
    return <div className={styles.grid}>
      {items.map(product => <ProductCard key={product.id} {...product} singleResult={products.length === 1} />)}
    </div>;
  }
  const request = catalogHref(filters, sort, currentPage);
  const reset = catalogHref({ categorySlug: category?.slug });
  const showCategories = request === "/catalog";
  const special = /cpo|repack|as[ -]?is|обменн|восстановл/i.test(search ?? "");
  const phone = category?.slug === "telefony" || /iphone|айфон/i.test(search ?? "");
  const tv = /(?:apple|эпп?л|апл)\s*(?:tv|тв)|a3593/i.test(search ?? "");
  const apple = tv || /mac|макбук|imac|аймак|airpod|ipad|айпад|watch|apple|homepod|homeview|airtag|magic mouse|magic keyboard|pencil/i.test(search ?? "");
  const topic = [search, category?.name, ...(filters.brand ?? [])].join(" ");
  const otherGroup = /pixel|пиксель/i.test(topic) ? "Pixel"
    : /(samsung|huawei).*watch/i.test(topic) ? "Часы"
    : /huawei|хуавей/i.test(topic) ? "Huawei"
    : /honor|хонор/i.test(topic) ? "HONOR"
    : /oneplus/i.test(topic) ? "OnePlus"
    : /xperia/i.test(topic) ? "Sony"
    : /marshall|маршал/i.test(topic) ? "Аудио"
    : /gopro|insta360|dji|canon/i.test(topic) ? "Камеры"
    : /dualsense|геймпад/i.test(topic) ? "Геймпады"
    : /playstation|nintendo|xbox|steam deck|игровые приставки/i.test(topic) ? "Консоли"
    : /ray.ban|quest|очки/i.test(topic) ? "VR и очки"
    : /xiaomi|сяоми|poco|redmi/i.test(topic) ? "Xiaomi и POCO"
    : /instax|fujifilm|инстакс/i.test(topic) ? "Instax"
    : /yandex|яндекс|станци|колонк/i.test(topic) ? "Яндекс"
    : /dyson|дайсон/i.test(topic) ? "Dyson"
    : /msi|geforce/i.test(topic) ? "MSI"
    : /samsung|самсунг|galaxy|s26|fold8/i.test(topic) ? "Samsung" : "";
  const appleGroup = /mac|макбук|аймак/i.test(search ?? "") || category?.slug === "noutbuki" ? "Mac"
    : /ipad|айпад/i.test(search ?? "") || category?.slug === "planshety" ? "iPad"
    : /watch/i.test(search ?? "") || category?.slug === "chasy" ? "Watch"
    : /airpod/i.test(search ?? "") || category?.slug === "naushniki" ? "AirPods"
    : tv || /homepod|homeview/i.test(search ?? "") ? "Дом"
    : /airtag|magic mouse|magic keyboard|pencil/i.test(search ?? "") || category?.slug === "aksessuary" ? "Аксессуары" : "iPhone";

  return (
    <div className={`shop-wrap ${styles.page}`}>
      {showCategories ? (
        <nav id="categories" aria-label="Все категории" className={styles.categories}>
          <div className={styles.categoriesHeading}>
            <h2>Все категории</h2>
            <Link href="/catalog#products">К товарам</Link>
          </div>
          <div className={styles.categoryGrid}>
            {categories.filter(c => c.productCount > 0).map(c => (
              <Link key={c.id} href={catalogHref({ categorySlug: c.slug })} prefetch={false}>
                <span>{c.name}</span><span>{c.productCount}</span>
              </Link>
            ))}
          </div>
        </nav>
      ) : (
        <nav aria-label="Хлебные крошки" className={styles.breadcrumbs}>
          <Link href="/">Главная</Link>
          <span aria-hidden="true">/</span>
          <Link href="/catalog#categories">Каталог</Link>
          {category && search && <><span aria-hidden="true">/</span><Link href={reset}>{category.name}</Link></>}
        </nav>
      )}
      {(showCategories || phone || special || apple || otherGroup || appleGroup !== "iPhone" || filters.brand?.includes("Apple")) &&
        <nav className={collection.links} aria-label="Подборки каталога">
          {(!otherGroup || apple) &&
          <Link prefetch={false} href={"/catalog/apple?group=" + encodeURIComponent(appleGroup)}>Все цвета Apple</Link>
          }
          {(showCategories || phone || otherGroup || category?.slug === "planshety") &&
            <Link prefetch={false} href={"/catalog/colors?group=" + encodeURIComponent(otherGroup || "Samsung")}>{otherGroup ? "Модели и цвета · " + otherGroup : "Цвета других брендов"}</Link>}
          {(showCategories || phone || special) &&
            <Link prefetch={false} href="/catalog/iphone-special">iPhone CPO, REPACK и ASIS</Link>}
        </nav>}
      {isDyson && <nav className={collection.brands + " mb-4"} aria-label="Виды техники Dyson">
        <Link prefetch={false} href={reset} aria-current={!search ? "page" : undefined}>Все Dyson</Link>
        {dysonTypes.map(group => (
          <Link prefetch={false} key={group} href={catalogHref({ categorySlug: "daisony", search: group })}
            aria-current={search === group ? "page" : undefined}>{group}</Link>
        ))}
      </nav>}
      <CatalogAutoForm key={request} heading={heading} count={products.length}
        filters={filters} sort={sort} index={index}>
        {products.length ? (sections.length > 1 ? sections.map(({name, models}) => (
          <section className={collection.family} key={name} aria-label={name}>
            <h2>{name}<span aria-hidden="true">{models.length}</span></h2>
            {renderCards(models)}
          </section>
        )) : renderCards(visible)) : special ? (
          <div className={styles.empty}>
            <h2>Восстановленные и обменные iPhone</h2>
            <Link href="/catalog/iphone-special">Выбрать модель и состояние</Link>
          </div>
        ) : (apple || otherGroup) && search ? (
          <div className={styles.empty}>
            <h2>Готовых предложений пока нет</h2>
            <p>Проверьте другие цвета или уточните поставку у менеджера.</p>
            <Link href={otherGroup ? "/catalog/colors?group=" + encodeURIComponent(otherGroup) : "/catalog/apple?group=" + encodeURIComponent(appleGroup)}>Посмотреть модели и цвета</Link>
            {suggestedSearch && <Link href={catalogHref({ ...filters, search: suggestedSearch }, sort)}>Другие варианты {suggestedSearch}</Link>}
            <Link href={reset}>Сбросить фильтры</Link>
          </div>
        ) : (
          <div className={styles.empty}>
            <h2>Ничего не найдено</h2>
            <p>{suggestedSearch
              ? "Такой комплектации не нашли. Посмотрите, какие ещё варианты есть у этой модели."
              : search
              ? "Проверьте название или попробуйте указать только модель."
              : "Попробуйте убрать часть фильтров или расширить диапазон цен."}</p>
            {suggestedSearch ? (
              <Link href={catalogHref({ ...filters, search: suggestedSearch }, sort)}>Другие варианты {suggestedSearch}</Link>
            ) : (
              <Link href={search ? catalogHref({ ...filters, search: undefined }, sort) : reset}>
                {search ? "Сбросить поиск" : "Сбросить фильтры"}
              </Link>
            )}
          </div>
        )}
        {pageCount > 1 && (
          <nav aria-label="Страницы каталога" className={styles.pages}>
            {Array.from({ length: pageCount }, (_, i) => i + 1).map(n => (
              <Link key={n} prefetch={false} href={catalogHref(filters, sort, n)}
                aria-current={n === currentPage ? "page" : undefined} aria-label={`Страница ${n}`}>{n}</Link>
            ))}
          </nav>
        )}
      </CatalogAutoForm>
      <CallbackForm title="Помочь с выбором?" source="Не нашли нужный гаджет" />
    </div>
  );
}
