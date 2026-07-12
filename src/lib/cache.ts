/**
 * Minimal in-memory TTL cache for server-side data fetching.
 * Works per-instance (fine for Vercel serverless: each instance keeps a warm
 * cache between invocations). For cross-instance caching, Next's fetch cache
 * (`next: { revalidate }`) is used at the fetch layer as well.
 */
type Entry<T> = { value: T; expires: number };

const store = new Map<string, Entry<unknown>>();

export async function cached<T>(
  key: string,
  ttlMs: number,
  loader: () => Promise<T>,
): Promise<T> {
  const hit = store.get(key) as Entry<T> | undefined;
  const now = Date.now();
  if (hit && hit.expires > now) return hit.value;
  const value = await loader();
  store.set(key, { value, expires: now + ttlMs });
  return value;
}

/** Stale-while-error: keep serving the last good value if the loader throws. */
export async function cachedSafe<T>(
  key: string,
  ttlMs: number,
  loader: () => Promise<T>,
  fallback: () => T,
): Promise<T> {
  const hit = store.get(key) as Entry<T> | undefined;
  const now = Date.now();
  if (hit && hit.expires > now) return hit.value;
  try {
    const value = await loader();
    store.set(key, { value, expires: now + ttlMs });
    return value;
  } catch {
    if (hit) {
      // expired but present — extend briefly rather than failing
      store.set(key, { value: hit.value, expires: now + 60_000 });
      return hit.value;
    }
    return fallback();
  }
}
