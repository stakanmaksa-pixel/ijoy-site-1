"use client";

import { useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CompareTable } from "@/components/CompareTable";
import type { CompareModel } from "@/lib/catalog";
import { comparisonHref, saveComparison, useComparisonSlugs, type ComparisonChoice } from "@/lib/comparison";

export function CompareSelection({ choices, models, requested }: {
  choices: ComparisonChoice[];
  models: CompareModel[];
  requested: string[];
}) {
  const router = useRouter();
  const saved = useComparisonSlugs();
  const [pending, startTransition] = useTransition();
  // Прямые ссылки можно открыть, не перезаписывая свою подборку. Сохраняем
  // изменения только при явном добавлении, удалении или замене устройства.
  const resumeHref = !requested.length && saved.length ? comparisonHref(saved) : "";
  useEffect(() => {
    if (resumeHref) router.replace(resumeHref, { scroll: false });
  }, [router, resumeHref]);

  function update(items: ComparisonChoice[]) {
    saveComparison(items);
    startTransition(() => {
      router.replace(comparisonHref(items.map((model) => model.slug)), { scroll: false });
    });
  }

  return (
    <CompareTable
      models={models}
      choices={choices}
      updating={pending || !!resumeHref}
      unavailable={requested.length > models.length}
      onSelectionChange={update}
    />
  );
}
