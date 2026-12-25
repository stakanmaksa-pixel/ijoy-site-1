import type { Metadata } from "next";
import Link from "next/link";
import { ProductCard } from "@/components/ProductCard";
import { CallbackForm } from "@/components/CallbackForm";
import { CatalogAutoForm } from "@/components/CatalogAutoForm";
import { getCategoriesWithCounts, getCatalogResults } from "@/lib/catalog";
import { byPrice, catalogHref, readCatalogQuery } from "@/lib/catalogFiltering";
import styles from "./catalog.module.css";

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
  const heading = search ? "Результаты поиска" : category?.name ?? "Каталог";
  const request = catalogHref(filters, sort, currentPage);
  const reset = catalogHref({ categorySlug: category?.slug });
  const showCategories = request === "/catalog";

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
      <CatalogAutoForm key={request} heading={heading} count={products.length}
        filters={filters} sort={sort} index={index}>
        {products.length ? (
          <div className={styles.grid}>
            {products.slice((currentPage - 1) * pageSize, currentPage * pageSize).map(product => (
              <ProductCard key={product.id} {...product} singleResult={products.length === 1} />
            ))}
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
