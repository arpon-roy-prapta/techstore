"use client";

// The compare list: up to 3 products of the same category, saved in the
// browser (localStorage) so it survives page changes and reloads.
//
//   const items = useCompareList();
//   const result = addToCompare({ slug, title, image, category, categoryName });
//
// useSyncExternalStore lets every component that shows the list (product
// page, compare bar, compare page) update together when it changes.
import { useSyncExternalStore } from "react";

export const MAX_COMPARE = 3;
const STORAGE_KEY = "techstore-compare";

export type CompareItem = {
  slug: string;
  title: string;
  image: string | null;
  category: string; // top-level category slug, e.g. "laptops"
  categoryName: string;
};

export type AddResult = "added" | "exists" | "full" | "other-category";

const EMPTY: CompareItem[] = [];
const listeners = new Set<() => void>();

// Cache the parsed list so React gets the same array until it really changes
let cachedRaw: string | null = null;
let cachedItems: CompareItem[] = EMPTY;

function read(): CompareItem[] {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    try {
      cachedItems = raw ? (JSON.parse(raw) as CompareItem[]) : EMPTY;
    } catch {
      cachedItems = EMPTY; // broken data: start again
    }
  }
  return cachedItems;
}

function write(items: CompareItem[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  listeners.forEach((notify) => notify());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener); // changes made in another tab
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function useCompareList(): CompareItem[] {
  // On the server there is no localStorage, so the list is empty there
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export function addToCompare(item: CompareItem): AddResult {
  const items = read();
  if (items.some((i) => i.slug === item.slug)) return "exists";
  if (items.length > 0 && items[0].category !== item.category) return "other-category";
  if (items.length >= MAX_COMPARE) return "full";
  write([...items, item]);
  return "added";
}

// Start a new list with just this product (used when the category is different)
export function startNewCompare(item: CompareItem) {
  write([item]);
}

export function removeFromCompare(slug: string) {
  write(read().filter((i) => i.slug !== slug));
}

export function clearCompare() {
  write([]);
}
