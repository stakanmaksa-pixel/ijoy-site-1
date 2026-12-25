"use client";

import { useEffect, useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CompareTable } from "@/components/CompareTable";
import type { CompareModel } from "@/lib/catalog";
import { clearComparison, comparisonHref, saveComparison, useComparisonSlugs, type ComparisonChoice } from "@/lib/comparison";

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
  const previousSaved = useRef(saved);
  useEffect(() => {
    // A clear in another tab should also close the matching comparison here.
    // A separately opened shared link keeps its own selection.
    const previous = previousSaved.current;
    previousSaved.current = saved;
    if (resumeHref) router.replace(resumeHref, { scroll: false });
    else if (!saved.length && previous.length && comparisonHref(requested) === comparisonHref(previous)) {
      router.replace("/compare", { scroll: false });
    }
  }, [router, resumeHref, saved, requested]);

  function update(items: ComparisonChoice[]) {
    previousSaved.current = [];
    if (items.length) saveComparison(items);
    else clearComparison(models);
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
