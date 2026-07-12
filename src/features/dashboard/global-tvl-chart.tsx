"use client";

import { useState } from "react";
import { Card, CardHeader } from "@/components/ui/card";
import { AreaSeries } from "@/components/charts/area-series";
import type { SeriesPoint } from "@/types/domain";
import { cn } from "@/lib/utils";

const RANGES = [
  { label: "30D", days: 30 },
  { label: "90D", days: 90 },
  { label: "120D", days: 120 },
] as const;

export function GlobalTvlChart({ data }: { data: SeriesPoint[] }) {
  const [range, setRange] = useState<(typeof RANGES)[number]>(RANGES[2]);
  return (
    <Card>
      <CardHeader
        title="Total value locked — all DeFi"
        subtitle="Daily aggregate across chains"
        action={
          <div className="flex gap-1 rounded-lg border border-line p-0.5">
            {RANGES.map((r) => (
              <button
                key={r.label}
                onClick={() => setRange(r)}
                className={cn(
                  "ring-focus cursor-pointer rounded-md px-2 py-1 text-[11px] font-medium transition-colors",
                  range.label === r.label
                    ? "bg-white/[0.08] text-ink"
                    : "text-ink-3 hover:text-ink",
                )}
              >
                {r.label}
              </button>
            ))}
          </div>
        }
      />
      <AreaSeries data={data.slice(-range.days)} height={280} />
    </Card>
  );
}
