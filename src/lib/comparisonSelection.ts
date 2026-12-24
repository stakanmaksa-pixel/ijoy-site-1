export const MAX_COMPARISON_ITEMS = 3;
export type ComparisonChoice = { slug: string; name: string; brand?: string | null };

export function comparisonSlugs(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  return [...new Set(input.filter((slug): slug is string => typeof slug === "string" && !!slug))]
    .slice(0, MAX_COMPARISON_ITEMS);
}

export function comparisonHref(slugs: string[]) {
  return slugs.length ? `/compare?models=${encodeURIComponent(slugs.join(","))}` : "/compare";
}
