"use client";

import { Card, CardHeader } from "@/components/ui/card";
import { AreaSeries } from "@/components/charts/area-series";
import type { SeriesPoint } from "@/types/domain";

export function StablecoinSupplyChart({ data }: { data: SeriesPoint[] }) {
  return (
    <Card>
      <CardHeader
        title="Aggregate stablecoin supply"
        subtitle="Total circulating market cap — the closest thing DeFi has to a money supply chart"
      />
      <AreaSeries data={data} height={300} color="#199e70" />
    </Card>
  );
}
