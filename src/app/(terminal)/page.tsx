import { Suspense } from "react";
import { PageHeader } from "@/components/layout/shell";
import { CardSkeleton } from "@/components/ui/skeleton";
import {
  getGlobalTvlSeries,
  getStablecoinSupplySeries,
} from "@/server/datasources/defillama";
import { GLOBAL_METRICS } from "@/data/seed";
import { fmtUsd } from "@/lib/format";
import { seededSeries } from "@/lib/utils";
import { DashboardGrid } from "@/features/dashboard/dashboard-grid";
import { MoversPanel } from "@/features/dashboard/movers-panel";
import { NarrativeBoard } from "@/features/dashboard/narrative-board";
import { MarketGauges } from "@/features/dashboard/market-gauges";
import { GlobalTvlChart } from "@/features/dashboard/global-tvl-chart";

export const revalidate = 300;

export default function DashboardPage() {
  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Market overview"
        subtitle="Live macro state of on-chain markets. Hover any tile for its 30-day trend."
      />
      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardContent />
      </Suspense>
    </div>
  );
}

async function DashboardContent() {
  const [tvlSeries, stableSeries] = await Promise.all([
    getGlobalTvlSeries(120),
    getStablecoinSupplySeries(120),
  ]);

  const g = GLOBAL_METRICS;
  const last = (s: { v: number }[]) => s[s.length - 1]?.v;
  const delta30 = (s: { v: number }[]) => {
    if (s.length < 31) return null;
    const prev = s[s.length - 31].v;
    return prev ? (last(s) - prev) / prev : null;
  };

  const tiles = [
    {
      label: "Global TVL",
      value: fmtUsd(last(tvlSeries) ?? g.totalTvlUsd),
      change: delta30(tvlSeries),
      series: tvlSeries.slice(-30),
      hint: "Total value locked across all DeFi protocols (DefiLlama)",
    },
    {
      label: "Stablecoin supply",
      value: fmtUsd(last(stableSeries) ?? g.stablecoinSupplyUsd),
      change: delta30(stableSeries),
      series: stableSeries.slice(-30),
      hint: "Aggregate circulating stablecoin market cap",
    },
    {
      label: "Total borrowed",
      value: fmtUsd(g.totalBorrowedUsd),
      change: 0.041,
      series: seededSeries({ id: "borrowed", points: 30, endValue: g.totalBorrowedUsd, drift: 0.041 }),
      hint: "Outstanding debt across tracked lending markets",
    },
    {
      label: "Liquidations 24h",
      value: fmtUsd(g.liquidations24hUsd),
      change: -0.12,
      series: seededSeries({ id: "liqs", points: 30, endValue: g.liquidations24hUsd, drift: -0.12, volatility: 0.2 }),
      hint: "Collateral liquidated across lending venues, trailing 24h",
    },
    {
      label: "DEX volume 24h",
      value: fmtUsd(g.dexVolume24hUsd),
      change: 0.067,
      series: seededSeries({ id: "dexvol", points: 30, endValue: g.dexVolume24hUsd, drift: 0.067, volatility: 0.09 }),
      hint: "Spot volume across decentralized exchanges",
    },
    {
      label: "Bridge volume 24h",
      value: fmtUsd(g.bridgeVolume24hUsd),
      change: 0.021,
      series: seededSeries({ id: "bridgevol", points: 30, endValue: g.bridgeVolume24hUsd, drift: 0.021, volatility: 0.11 }),
      hint: "Cross-chain bridge flow, trailing 24h",
    },
  ];

  return (
    <div className="space-y-5">
      <DashboardGrid tiles={tiles} />
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <GlobalTvlChart data={tvlSeries} />
        </div>
        <MarketGauges
          gasGwei={g.gasGwei}
          fearGreed={g.fearGreed}
          btcDominance={g.btcDominancePct}
          ethDominance={g.ethDominancePct}
        />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <MoversPanel />
        <NarrativeBoard />
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <CardSkeleton key={i} rows={1} />
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <CardSkeleton rows={8} />
        </div>
        <CardSkeleton rows={8} />
      </div>
    </div>
  );
}
