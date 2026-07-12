import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Merge Tailwind classes with conflict resolution. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Deterministic 32-bit hash — used to derive stable pseudo-random series from ids. */
export function hashCode(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Deterministic PRNG (mulberry32). Seeded series look organic but are
 * reproducible across server/client renders — no hydration mismatches.
 */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generate a deterministic time series ending at `endValue`, walking
 * backwards with bounded noise + drift. Used as offline/seed chart data.
 */
export function seededSeries(opts: {
  id: string;
  points: number;
  endValue: number;
  volatility?: number; // fraction per step, e.g. 0.03
  drift?: number; // cumulative trend over the window, e.g. 0.2 = +20%
}): { t: number; v: number }[] {
  const { id, points, endValue, volatility = 0.025, drift = 0.12 } = opts;
  const rand = mulberry32(hashCode(id));
  const now = Date.now();
  const dayMs = 86_400_000;
  const values: number[] = new Array(points);
  values[points - 1] = endValue;
  for (let i = points - 2; i >= 0; i--) {
    const noise = (rand() - 0.5) * 2 * volatility;
    const stepDrift = drift / points;
    values[i] = values[i + 1] / (1 + stepDrift + noise);
  }
  return values.map((v, i) => ({ t: now - (points - 1 - i) * dayMs, v }));
}

export function isBrowser() {
  return typeof window !== "undefined";
}

export function truncateAddress(addr: string, size = 4): string {
  if (addr.length <= size * 2 + 2) return addr;
  return `${addr.slice(0, size + 2)}…${addr.slice(-size)}`;
}
