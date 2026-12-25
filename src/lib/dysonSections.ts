import categories from "./dysonGroups.json";

const bySlug = new Map(Object.entries(categories));
export const dysonTypes = [...new Set(bySlug.values())];

// Keep the same order in the menu, on the shelf and in the colour guide.
// Products without a mapping remain visible until a type is assigned.
export function dysonSections<T extends { slug: string | null }>(items: readonly T[]) {
  const sections = new Map(dysonTypes.map(name => [name, [] as T[]]));
  const other: T[] = [];
  for (const item of items) {
    const type = bySlug.get(item.slug ?? "");
    (type ? sections.get(type)! : other).push(item);
  }
  if (other.length) sections.set("Другая техника", other);
  return Array.from(sections, ([name, models]) => ({ name, models })).filter(s => s.models.length);
}
