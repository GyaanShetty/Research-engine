"use client";

import { Card } from "@/components/ui/card";
import { SparkLine } from "@/components/charts/spark-line";
import { changeColor, fmtPct } from "@/lib/format";
import type { SeriesPoint } from "@/types/domain";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

/**
 * Stat tile: headline number + delta + mini trend. Hovering reveals the
 * 30-point history via the sparkline tooltip pattern (value is always
 * printed — the spark is a redundant cue).
 */
export function StatTile({
  label,
  value,
  change,
  series,
  hint,
  index = 0,
}: {
  label: string;
  value: string;
  change?: number | null;
  series?: SeriesPoint[];
  hint?: string;
  index?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: index * 0.04, ease: [0.16, 1, 0.3, 1] }}
    >
      <Card className="glass-hover group relative overflow-hidden p-4" title={hint}>
        <p className="text-[11px] font-medium tracking-wide text-ink-3 uppercase">{label}</p>
        <div className="mt-1.5 flex items-baseline gap-2">
          <span className="tabular text-lg font-semibold tracking-tight">{value}</span>
          {change != null && (
            <span className={cn("tabular text-xs font-medium", changeColor(change))}>
              {fmtPct(change)}
            </span>
          )}
        </div>
        {series && series.length > 1 && (
          <div className="mt-2 opacity-70 transition-opacity group-hover:opacity-100">
            <SparkLine data={series} height={30} />
          </div>
        )}
      </Card>
    </motion.div>
  );
}
