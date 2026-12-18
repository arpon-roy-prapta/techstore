// A tiny in-memory cache with an expiry time.
//
//   const data = await cached("home", 60_000, () => loadHomeData());
//
// The first call runs the function and remembers the result for `ttlMs`
// milliseconds; calls within that time get the remembered result instantly.
// Good for data that many visitors request and that may be a minute old
// (home page sections, filter options). Each server instance has its own cache.
type Entry = { expires: number; value: unknown };

const store = new Map<string, Entry>();
const MAX_ENTRIES = 500; // simple guard so memory can't grow forever

export async function cached<T>(key: string, ttlMs: number, load: () => Promise<T>): Promise<T> {
  const hit = store.get(key);
  if (hit && hit.expires > Date.now()) return hit.value as T;

  const value = await load();
  if (store.size >= MAX_ENTRIES) store.clear();
  store.set(key, { expires: Date.now() + ttlMs, value });
  return value;
}

// Forget everything (call after products change, e.g. a seller edits a product)
export function clearCache() {
  store.clear();
}
