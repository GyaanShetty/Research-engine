"use client";

import { useState } from "react";
import { Card, CardHeader } from "@/components/ui/card";
import { AreaSeries } from "@/components/charts/area-series";
import type { SeriesPoint } from "@/types/domain";
import { cn } from "@/lib/utils";

const RANGES = [30, 90, 120] as const;

export function ProtocolTvlChart({ data, name }: { data: SeriesPoint[]; name: string }) {
  const [days, setDays] = useState<number>(120);
  return (
    <Card>
      <CardHeader
        title={`${name} — TVL history`}
        subtitle="Daily total value locked"
        action={
          <div className="flex gap-1 rounded-lg border border-line p-0.5">
            {RANGES.map((d) => (
              <button
                key={d}
                onClick={() => setDays(d)}
                className={cn(
                  "ring-focus cursor-pointer rounded-md px-2 py-1 text-[11px] font-medium transition-colors",
                  days === d ? "bg-white/[0.08] text-ink" : "text-ink-3 hover:text-ink",
                )}
              >
                {d}D
              </button>
            ))}
          </div>
        }
      />
      <AreaSeries data={data.slice(-days)} height={300} />
    </Card>
  );
}
