/**
 * Sliding-window in-memory rate limiter for API routes / server actions.
 * Per-instance; adequate for abuse protection on serverless. For hard global
 * limits, back with Upstash/Redis — the interface stays the same.
 */
const windows = new Map<string, number[]>();

export function rateLimit(
  key: string,
  opts: { limit: number; windowMs: number },
): { ok: boolean; remaining: number; retryAfterMs: number } {
  const now = Date.now();
  const cutoff = now - opts.windowMs;
  const hits = (windows.get(key) ?? []).filter((t) => t > cutoff);
  if (hits.length >= opts.limit) {
    const retryAfterMs = hits[0] + opts.windowMs - now;
    windows.set(key, hits);
    return { ok: false, remaining: 0, retryAfterMs };
  }
  hits.push(now);
  windows.set(key, hits);
  return { ok: true, remaining: opts.limit - hits.length, retryAfterMs: 0 };
}
