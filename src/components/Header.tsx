import { getCatalogNavTree } from "@/lib/catalog";
import { StoreHeader } from "./StoreHeader";

export async function Header() {
  const tree = await getCatalogNavTree().catch(() => []);
  return <StoreHeader tree={tree} />;
}
