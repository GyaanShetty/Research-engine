"use client";

import { StatTile } from "@/components/ui/stat-tile";
import type { SeriesPoint } from "@/types/domain";

export interface TileData {
  label: string;
  value: string;
  change: number | null;
  series: SeriesPoint[];
  hint?: string;
}

export function DashboardGrid({ tiles }: { tiles: TileData[] }) {
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
      {tiles.map((t, i) => (
        <StatTile key={t.label} index={i} {...t} />
      ))}
    </div>
  );
}
