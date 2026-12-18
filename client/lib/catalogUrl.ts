// The catalog keeps ALL its state in the URL, so any results page can be
// shared or bookmarked, e.g.
//   /products?category=laptops&brand=asus,msi&f_ram_gb=16&sort=price_asc&page=2
//
// These helpers read and change that URL state.

export const SORT_OPTIONS = [
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "rating", label: "Top rated" },
] as const;

// Read a comma separated list: "asus,msi" -> ["asus", "msi"]
export function getList(params: URLSearchParams, name: string): string[] {
  return params.get(name)?.split(",").filter(Boolean) ?? [];
}

// Returns a copy of the params with `name` set (or removed when empty).
// Any filter change goes back to page 1, unless the page itself is changed.
export function withParam(params: URLSearchParams, name: string, value: string | string[] | null): URLSearchParams {
  const next = new URLSearchParams(params);
  const text = Array.isArray(value) ? value.join(",") : value;
  if (text) next.set(name, text);
  else next.delete(name);
  if (name !== "page") next.delete("page");
  return next;
}

// Adds or removes one value of a multi-select filter (a checkbox)
export function toggleInList(params: URLSearchParams, name: string, value: string): URLSearchParams {
  const list = getList(params, name);
  const nextList = list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
  return withParam(params, name, nextList);
}

// Removes every filter but keeps the category and search text
export function clearFilters(params: URLSearchParams): URLSearchParams {
  const next = new URLSearchParams();
  for (const keep of ["category", "q", "sort"]) {
    const v = params.get(keep);
    if (v) next.set(keep, v);
  }
  return next;
}

// How many filters are active (for the "Filters (3)" button on mobile)
export function countActiveFilters(params: URLSearchParams): number {
  let n = 0;
  for (const [name, value] of params.entries()) {
    if (name === "brand" || name.startsWith("f_")) n += value.split(",").filter(Boolean).length;
    else if (["minPrice", "maxPrice", "rating", "inStock", "onSale"].includes(name)) n++;
  }
  return n;
}
