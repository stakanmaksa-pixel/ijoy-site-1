import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { PageHero } from "@/components/PageHero";

export const metadata: Metadata = { title: "Блог" };
export const dynamic = "force-dynamic";

export default async function BlogPage() {
  const articles = await prisma.article.findMany({
    where: { status: "PUBLISHED" },
    orderBy: { publishedAt: "desc" },
  });

  return (
    <>
      <PageHero title="Блог" />
      <div className="shop-wrap mb-10 shop-panel p-5 wrap-anywhere sm:mb-14 sm:p-8">
        {articles.length === 0 ? (
          <>
            <p className="mb-5 text-(--muted)">Здесь пока нет публикаций. Посмотреть устройства и цены можно в каталоге.</p>
            <Link href="/catalog" className="shop-primary">Перейти в каталог</Link>
          </>
        ) : (
          <ul className="divide-y divide-(--line)">
            {articles.map(article => (
              <li key={article.id} className="py-6 first:pt-0 last:pb-0">
                <Link href={`/blog/${article.slug}`} className="group grid min-h-11 gap-2">
                  <h2 className="max-w-[48ch] font-display text-lg font-medium text-balance tracking-tight group-hover:underline sm:text-xl">
                    {article.title}
                  </h2>
                  {article.excerpt && <p className="max-w-[72ch] leading-relaxed">{article.excerpt}</p>}
                  {article.publishedAt && (
                    <time className="text-sm text-(--muted)" dateTime={article.publishedAt.toISOString()}>
                      {new Intl.DateTimeFormat("ru-RU", { dateStyle: "long" }).format(article.publishedAt)}
                    </time>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
