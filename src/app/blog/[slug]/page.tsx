import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = await prisma.article.findUnique({ where: { slug } });
  return article ? { title: article.title } : {};
}

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = await prisma.article.findUnique({ where: { slug } });

  if (!article || article.status !== "PUBLISHED") {
    notFound();
  }

  return (
    <article className="shop-wrap py-8 wrap-anywhere sm:py-12">
      <div className="mx-auto max-w-3xl">
        <Link href="/blog" className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-accent hover:underline">
          <svg width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" fill="none" strokeWidth="1.7" aria-hidden="true">
            <path d="M10 3L5 8l5 5" />
          </svg>
          Все статьи
        </Link>
        <header className="shop-panel mt-3 p-5 sm:p-8">
          <h1 className="shop-title">
            {article.title}
          </h1>
          {article.publishedAt && (
            <time dateTime={article.publishedAt.toISOString()} className="mt-3 block text-sm text-(--muted)">
              {new Intl.DateTimeFormat("ru-RU", { dateStyle: "long" }).format(
                article.publishedAt,
              )}
            </time>
          )}
        </header>
        <div
          className="mt-8 space-y-5 leading-7 [&_h2]:mt-10 [&_h2]:text-2xl [&_h2]:font-semibold [&_h3]:text-xl [&_h3]:font-semibold [&_a]:text-accent [&_a]:underline [&_ul]:list-disc [&_ol]:list-decimal [&_ul]:pl-6 [&_ol]:pl-6 [&_table]:block [&_table]:overflow-x-auto [&_pre]:overflow-x-auto"
          dangerouslySetInnerHTML={{ __html: article.content }}
        />
      </div>
    </article>
  );
}
