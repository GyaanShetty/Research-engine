"use client";

import { useState } from "react";
import { Card, CardHeader } from "@/components/ui/card";
import { AreaSeries } from "@/components/charts/area-series";
import { fmtUsdFull } from "@/lib/format";
import type { SeriesPoint } from "@/types/domain";
import { cn } from "@/lib/utils";

const RANGES = [
  { label: "1M", days: 30 },
  { label: "3M", days: 90 },
  { label: "6M", days: 180 },
] as const;

export function TokenPriceChart({ data, symbol }: { data: SeriesPoint[]; symbol: string }) {
  const [days, setDays] = useState<number>(180);
  const window = data.slice(-days);
  const up = window.length > 1 && window[window.length - 1].v >= window[0].v;
  return (
    <Card>
      <CardHeader
        title={`${symbol} price`}
        subtitle="Daily close (terminal reference series)"
        action={
          <div className="flex gap-1 rounded-lg border border-line p-0.5">
            {RANGES.map((r) => (
              <button
                key={r.label}
                onClick={() => setDays(r.days)}
                className={cn(
                  "ring-focus cursor-pointer rounded-md px-2 py-1 text-[11px] font-medium transition-colors",
                  days === r.days ? "bg-white/[0.08] text-ink" : "text-ink-3 hover:text-ink",
                )}
              >
                {r.label}
              </button>
            ))}
          </div>
        }
      />
      <AreaSeries
        data={window}
        height={300}
        color={up ? "#199e70" : "#e66767"}
        valueFormatter={fmtUsdFull}
      />
    </Card>
  );
}
