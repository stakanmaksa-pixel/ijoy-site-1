// Enquiries never set stock, create a shopping-cart line or supply a numeric price.
export function catalogInquiry(slug: string, price: number | null) {
  return price == null && (slug.startsWith("dyson-") || slug === "apple-tv-4k-2026");
}
export const inquiryLabel = "Уточнить цену и наличие";
