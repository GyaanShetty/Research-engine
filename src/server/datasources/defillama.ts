import "server-only";
import { cachedSafe } from "@/lib/cache";
import { GLOBAL_METRICS, PROTOCOLS } from "@/data/seed";
import type { SeriesPoint } from "@/types/domain";
import { seededSeries } from "@/lib/utils";

/**
 * DefiLlama adapter — keyless public API.
 * Every function is wrapped in stale-while-error caching and falls back to
 * the seed catalog so pages never break when the provider is unreachable.
 */

const LLAMA = "https://api.llama.fi";
const STABLES = "https://stablecoins.llama.fi";

const SLUG_MAP: Record<string, string> = {
  aave: "aave",
  morpho: "morpho",
  pendle: "pendle",
  spark: "spark",
  maker: "sky",
  compound: "compound-finance",
  hyperliquid: "hyperliquid",
  maple: "maple",
  fluid: "fluid",
  euler: "euler",
};

async function get<T>(url: string, revalidate = 300): Promise<T> {
  const res = await fetch(url, {
    next: { revalidate },
    signal: AbortSignal.timeout(8000),
    headers: { accept: "application/json" },
  });
  if (!res.ok) throw new Error(`llama ${res.status}: ${url}`);
  return res.json() as Promise<T>;
}

/** Live TVL per tracked protocol; seeds as fallback. */
export async function getProtocolTvls(): Promise<Record<string, number>> {
  return cachedSafe(
    "llama:tvls",
    5 * 60_000,
    async () => {
      const entries = await Promise.all(
        Object.entries(SLUG_MAP).map(async ([ours, theirs]) => {
          const tvl = await get<number>(`${LLAMA}/tvl/${theirs}`);
          return [ours, typeof tvl === "number" ? tvl : 0] as const;
        }),
      );
      return Object.fromEntries(entries.filter(([, v]) => v > 0));
    },
    () => Object.fromEntries(PROTOCOLS.map((p) => [p.slug, p.tvlUsd])),
  );
}

/** Historical TVL series for one protocol (daily). */
export async function getProtocolTvlSeries(slug: string, days = 90): Promise<SeriesPoint[]> {
  const theirs = SLUG_MAP[slug];
  const seed = PROTOCOLS.find((p) => p.slug === slug);
  const fallback = () =>
    seededSeries({
      id: `tvl:${slug}`,
      points: days,
      endValue: seed?.tvlUsd ?? 1_000_000_000,
      drift: seed?.tvlChange30d ? seed.tvlChange30d * (days / 30) : 0.1,
    });
  if (!theirs) return fallback();
  return cachedSafe(
    `llama:series:${slug}:${days}`,
    10 * 60_000,
    async () => {
      const data = await get<{ tvl: { date: number; totalLiquidityUSD: number }[] }>(
        `${LLAMA}/protocol/${theirs}`,
        600,
      );
      const pts = (data.tvl ?? [])
        .slice(-days)
        .map((d) => ({ t: d.date * 1000, v: d.totalLiquidityUSD }));
      if (pts.length < 5) throw new Error("insufficient points");
      return pts;
    },
    fallback,
  );
}

/** Global DeFi TVL series. */
export async function getGlobalTvlSeries(days = 120): Promise<SeriesPoint[]> {
  return cachedSafe(
    `llama:global:${days}`,
    10 * 60_000,
    async () => {
      const data = await get<{ date: number; tvl: number }[]>(
        `${LLAMA}/v2/historicalChainTvl`,
        600,
      );
      const pts = data.slice(-days).map((d) => ({ t: d.date * 1000, v: d.tvl }));
      if (pts.length < 5) throw new Error("insufficient points");
      return pts;
    },
    () =>
      seededSeries({
        id: "global-tvl",
        points: days,
        endValue: GLOBAL_METRICS.totalTvlUsd,
        drift: 0.15,
      }),
  );
}

/** Total stablecoin market cap series. */
export async function getStablecoinSupplySeries(days = 120): Promise<SeriesPoint[]> {
  return cachedSafe(
    `llama:stables:${days}`,
    15 * 60_000,
    async () => {
      const data = await get<{ date: string; totalCirculatingUSD: { peggedUSD: number } }[]>(
        `${STABLES}/stablecoincharts/all?stablecoin=1`,
        900,
      );
      const pts = data
        .slice(-days)
        .map((d) => ({ t: Number(d.date) * 1000, v: d.totalCirculatingUSD.peggedUSD }));
      if (pts.length < 5) throw new Error("insufficient points");
      return pts;
    },
    () =>
      seededSeries({
        id: "stable-supply",
        points: days,
        endValue: GLOBAL_METRICS.stablecoinSupplyUsd,
        drift: 0.08,
        volatility: 0.006,
      }),
  );
}
