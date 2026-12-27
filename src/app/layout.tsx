import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import localFont from "next/font/local";
import "./globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { SiteFeedback } from "@/components/SiteFeedback";
import { CompareTray } from "@/components/CompareTray";
import { activeCounter, configuredCampaign } from "@/lib/storeAttribution";
import { StoreAnalytics } from "@/components/StoreAnalytics";

// Те же шрифты, что и на прежнем сайте на Тильде: Unbounded — для
// заголовков, Montserrat — для основного текста и кнопок.
const bodyFont = localFont({
  src: "../../public/fonts/Montserrat.woff2",
  variable: "--font-body",
  display: "swap",
  weight: "100 900",
});

const headingFont = localFont({
  src: "../../public/fonts/Unbounded.woff2",
  variable: "--font-heading",
  display: "swap",
  weight: "200 900",
});

// Шапка сайта (Header) на каждой странице читает меню каталога из базы,
// поэтому статическая пре-генерация страниц при сборке Docker-образа
// ломается: на этапе сборки базы данных ещё нет (она поднимается только
// в отдельном контейнере при запуске). Явно делаем весь сайт динамическим,
// чтобы меню каталога всегда читалось "живьём" при заходе пользователя —
// это и правильно с точки зрения актуальности каталога после апдейта цен.
export const dynamic = "force-dynamic";

export const viewport: Viewport = { themeColor: "#241C40", colorScheme: "dark" };

export const metadata: Metadata = {
  title: {
    default: "Айджой — магазин электроники",
    template: "%s — Айджой",
  },
  description:
    "Айджой — телефоны, часы, планшеты, дайсоны и другая электроника с гарантией.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const counter = activeCounter((await headers()).get("host"), process.env.YANDEX_METRIKA_ID, process.env.NODE_ENV === "production");
  const campaignId = configuredCampaign(process.env.YANDEX_DIRECT_CAMPAIGN_ID);
  return (
    <html
      lang="ru"
      className={`${bodyFont.variable} ${headingFont.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col text-foreground">
        {/* Drop the neutral white matte on supplier shots without tinting the device. */}
        <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
          <defs>
            <filter id="shop-matte" colorInterpolationFilters="sRGB" x="0" y="0" width="100%" height="100%">
              <feColorMatrix in="SourceGraphic" type="matrix" result="matte"
                values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -12 -24 -6 0 41.55" />
              {/* Close small holes so bright lettering and metal highlights survive. */}
              <feComposite in="matte" in2="SourceAlpha" operator="in" result="masked" />
              <feGaussianBlur in="masked" stdDeviation="3" />
              <feComponentTransfer result="interior">
                <feFuncA type="linear" slope="8" intercept="-4.2" />
              </feComponentTransfer>
              <feComposite in="interior" in2="masked" operator="over" result="silhouette" />
              <feComposite in="SourceGraphic" in2="silhouette" operator="in" />
            </filter>
          </defs>
        </svg>
        <Header />
        <main className="flex-1">{children}</main>
        <SiteFeedback />
        <Footer />
        <CompareTray />
        {Number.isSafeInteger(counter) && counter > 0 && <StoreAnalytics counter={counter} campaignId={campaignId} />}
      </body>
    </html>
  );
}
