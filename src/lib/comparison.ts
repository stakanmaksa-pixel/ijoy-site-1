"use client";

import { useSyncExternalStore } from "react";
import { comparisonSlugs, MAX_COMPARISON_ITEMS, type ComparisonChoice } from "./comparisonSelection";
export { comparisonHref, MAX_COMPARISON_ITEMS, type ComparisonChoice } from "./comparisonSelection";

// Сохраняем прежний формат списка моделей, включая порядок. Названия
// для диалога замены запоминаем отдельно, без цен и характеристик.
const STORAGE_KEY = "ijoy:comparison:v1";
const NAMES_KEY = "ijoy:comparison:names:v1";

const listeners = new Set<() => void>();
let transientNames: Record<string, string> | undefined;
let transient: string[] | undefined;
// Undo belongs only to the tab where the buyer cleared the list.
let cleared: ComparisonChoice[] | null = null;
const empty: string[] = [];
let snapshot = empty;
let lastRaw: string | null = null;

function readSlugs(): string[] {
  if (transient) return transient;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw !== lastRaw) {
      snapshot = comparisonSlugs(JSON.parse(raw ?? "[]"));
      lastRaw = raw;
    }
    return snapshot;
  } catch {
    return empty;
  }
}

function notify() {
  listeners.forEach((listener) => listener());
}

function handleStorage(event: StorageEvent) {
  if (event.key === NAMES_KEY || event.key === null) transientNames = undefined;
  if (event.key !== STORAGE_KEY && event.key !== null) return;
  transient = undefined;
  cleared = null;
  notify();
}

function subscribe(listener: () => void) {
  if (!listeners.size) window.addEventListener("storage", handleStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (!listeners.size) window.removeEventListener("storage", handleStorage);
  };
}

export function useComparisonSlugs() {
  return useSyncExternalStore(subscribe, readSlugs, () => empty);
}

export function useClearedComparison() {
  return useSyncExternalStore(subscribe, () => cleared, () => null);
}

export function dismissComparisonUndo() {
  cleared = null;
  notify();
}

export function comparisonName(slug: string) {
  try {
    const stored = transientNames ?? JSON.parse(window.localStorage.getItem(NAMES_KEY) ?? "{}");
    if (typeof stored?.[slug] === "string") return stored[slug] as string;
  } catch { /* Для старых подборок и при недоступном хранилище остаётся адрес модели. */ }
  return slug.replaceAll("-", " ").replace(/^iphone\b/i, "iPhone").replace(/^ipad\b/i, "iPad");
}

function writeComparison(items: ComparisonChoice[], previous: ComparisonChoice[] | null) {
  const slugs = [...new Set(items.map((model) => model.slug))];
  if (slugs.length > MAX_COMPARISON_ITEMS) return;
  const names = Object.fromEntries(items.map((model) => [model.slug, model.name]));
  try {
    if (slugs.length) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(slugs));
      window.localStorage.setItem(NAMES_KEY, JSON.stringify(names));
    } else {
      window.localStorage.removeItem(STORAGE_KEY);
      window.localStorage.removeItem(NAMES_KEY);
    }
    transient = undefined;
    transientNames = undefined;
  } catch {
    // Без доступа к хранилищу сравнение продолжает работать в этой вкладке.
    transient = slugs;
    transientNames = names;
  }
  cleared = previous;
  notify();
}

export function saveComparison(items: ComparisonChoice[]) {
  writeComparison(items, null);
}

export function clearComparison(visible?: ComparisonChoice[]) {
  const previous = visible?.length
    ? visible.map(({ slug, name }) => ({ slug, name }))
    : readSlugs().map(slug => ({ slug, name: comparisonName(slug) }));
  writeComparison([], previous.length ? previous : null);
}

export function toggleComparison(slug: string, name = comparisonName(slug), replace?: string) {
  const current = readSlugs();
  const items = current.map((key) => ({ slug: key, name: comparisonName(key) }));
  if (current.includes(slug)) {
    if (!replace) saveComparison(items.filter((item) => item.slug !== slug));
  } else if (items.length < MAX_COMPARISON_ITEMS) {
    saveComparison([...items, { slug, name }]);
  } else if (replace && current.includes(replace)) {
    saveComparison(items.map((model) => model.slug === replace ? { slug, name } : model));
  }
}
