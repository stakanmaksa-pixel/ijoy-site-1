import { getCompareChoices, getDeviceCompareLineup } from "@/lib/catalog";
import { comparisonSlugs } from "@/lib/comparisonSelection";
import { CompareSelection } from "./CompareSelection";

export const metadata = {
  title: "Сравнить устройства — iJoy Gadget Store",
  description: "Сравнение смартфонов и планшетов Apple, Samsung, Google, Sony, Xiaomi и POCO по характеристикам.",
};

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const raw = Array.isArray(params.models) ? params.models[0] : params.models;
  const requested = comparisonSlugs(raw?.split(","));
  const [choices, models] = await Promise.all([getCompareChoices(), getDeviceCompareLineup(requested)]);

  return (
    <CompareSelection choices={choices} models={models} requested={requested} />
  );
}
