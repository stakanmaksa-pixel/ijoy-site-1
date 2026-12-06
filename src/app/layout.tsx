import type { Metadata } from "next";
import { Montserrat, Unbounded } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/Header";
import { StoreAnalytics } from "@/components/StoreAnalytics";
import { Footer } from "@/components/Footer";
import { CompareTray } from "@/components/CompareTray";

// Те же шрифты, что и на прежнем сайте на Тильде: Unbounded — для
// заголовков и кнопок, Montserrat — для основного текста.
const bodyFont = Montserrat({
  variable: "--font-body",
  subsets: ["latin", "cyrillic"],
});

const headingFont = Unbounded({
  variable: "--font-heading",
  subsets: ["latin", "cyrillic"],
  weight: ["500", "600", "700"],
});

// Шапка сайта (Header) на каждой странице читает меню каталога из базы,
// поэтому статическая пре-генерация страниц при сборке Docker-образа
// ломается: на этапе сборки базы данных ещё нет (она поднимается только
// в отдельном контейнере при запуске). Явно делаем весь сайт динамическим,
// чтобы меню каталога всегда читалось "живьём" при заходе пользователя —
// это и правильно с точки зрения актуальности каталога после апдейта цен.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    default: "Айджой — магазин электроники",
    template: "%s — Айджой",
  },
  description:
    "Айджой — телефоны, часы, планшеты, дайсоны и другая электроника с гарантией.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const counter = Number(process.env.YANDEX_METRIKA_ID);
  return (
    <html
      lang="ru"
      // scroll-pt компенсирует высоту закреплённой (sticky) шапки — без
      // этого блоки со snap-start "прилипали" бы наполовину под шапкой.
      // Значения разные для мобильных/десктопа, т.к. на мобильных у шапки
      // ещё одна строка меню (см. Header.tsx).
      className={`${bodyFont.variable} ${headingFont.variable} h-full antialiased snap-y snap-proximity scroll-pt-[184px] md:scroll-pt-[132px]`}
    >
      <body className="flex min-h-full flex-col bg-white text-foreground">
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
        {Number.isSafeInteger(counter) && counter > 0 && <StoreAnalytics counter={counter} />}
        <CompareTray />
      </body>
    </html>
  );
}
