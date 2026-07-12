"use client";

import { Area, AreaChart, ResponsiveContainer, YAxis } from "recharts";
import { UP, DOWN, SERIES } from "./palette";
import type { SeriesPoint } from "@/types/domain";
import { useId } from "react";

/**
 * Mini sparkline for stat tiles and table rows. Decorative trend cue —
 * always paired with the numeric value it summarizes (never color-alone).
 */
export function SparkLine({
  data,
  trend,
  height = 36,
}: {
  data: SeriesPoint[];
  trend?: "up" | "down" | "neutral";
  height?: number;
}) {
  const id = useId();
  const derived =
    trend ?? (data.length > 1 && data[data.length - 1].v >= data[0].v ? "up" : "down");
  const color = derived === "up" ? UP : derived === "down" ? DOWN : SERIES[0];
  return (
    <div style={{ height }} aria-hidden>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 2, right: 0, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.25} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <YAxis hide domain={["dataMin", "dataMax"]} />
          <Area
            type="monotone"
            dataKey="v"
            stroke={color}
            strokeWidth={1.5}
            fill={`url(#${id})`}
            isAnimationActive={false}
            dot={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
