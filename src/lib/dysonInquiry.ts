// Enquiries never set stock, create a shopping-cart line or supply a numeric price.
export function dysonInquiry(slug: string, price: number | null) {
  return slug.startsWith("dyson-") && price == null;
}
export const inquiryLabel = "Уточнить цену и наличие";
