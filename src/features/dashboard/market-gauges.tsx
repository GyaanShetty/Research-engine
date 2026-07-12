"use client";

import { Card, CardHeader } from "@/components/ui/card";
import { Gauge } from "@/components/charts/gauge";
import { Fuel } from "lucide-react";

/** Gas, Fear & Greed, and dominance panel. */
export function MarketGauges({
  gasGwei,
  fearGreed,
  btcDominance,
  ethDominance,
}: {
  gasGwei: number;
  fearGreed: number;
  btcDominance: number;
  ethDominance: number;
}) {
  return (
    <Card>
      <CardHeader title="Market conditions" subtitle="Sentiment, gas & dominance" />
      <div className="flex items-start justify-around">
        <Gauge value={fearGreed} label="Fear & Greed" tone={fearGreed >= 55 ? "good" : fearGreed >= 40 ? "warning" : "critical"} />
        <div className="flex flex-col items-center gap-1 pt-2">
          <Fuel className="h-4 w-4 text-ink-3" />
          <span className="tabular text-xl font-semibold">{gasGwei.toFixed(1)}</span>
          <span className="text-[11px] text-ink-3">gwei · ETH gas</span>
        </div>
      </div>
      <div className="mt-5 space-y-3">
        <DominanceBar label="BTC dominance" pct={btcDominance} color="var(--color-series-3)" />
        <DominanceBar label="ETH dominance" pct={ethDominance} color="var(--color-series-1)" />
      </div>
    </Card>
  );
}

function DominanceBar({ label, pct, color }: { label: string; pct: number; color: string }) {
  return (
    <div>
      <div className="mb-1 flex justify-between text-xs">
        <span className="text-ink-2">{label}</span>
        <span className="tabular text-ink">{pct.toFixed(1)}%</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{ width: `${pct}%`, background: color }}
        />
      </div>
    </div>
  );
}
