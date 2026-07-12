"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AXIS_TEXT, GRID, SERIES, TOOLTIP_STYLE } from "./palette";
import { fmtDateShort, fmtUsd } from "@/lib/format";
import type { SeriesPoint } from "@/types/domain";
import { useId } from "react";

/**
 * Primary time-series chart: single-series area with crosshair tooltip.
 * One axis, recessive grid, 2px line — per Sentinel chart spec.
 */
export function AreaSeries({
  data,
  height = 260,
  color = SERIES[0],
  valueFormatter = fmtUsd,
}: {
  data: SeriesPoint[];
  height?: number;
  color?: string;
  valueFormatter?: (v: number) => string;
}) {
  const id = useId();
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: 4 }}>
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.22} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis
            dataKey="t"
            tickFormatter={(t: number) => fmtDateShort(t)}
            tick={{ fill: AXIS_TEXT, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            minTickGap={48}
          />
          <YAxis
            tickFormatter={(v: number) => valueFormatter(v)}
            tick={{ fill: AXIS_TEXT, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={64}
            domain={["auto", "auto"]}
          />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            labelFormatter={(t) => fmtDateShort(t as number)}
            formatter={(v) => [valueFormatter(v as number), ""]}
            cursor={{ stroke: "rgba(255,255,255,0.18)", strokeWidth: 1 }}
            separator=""
          />
          <Area
            type="monotone"
            dataKey="v"
            stroke={color}
            strokeWidth={2}
            fill={`url(#${id})`}
            dot={false}
            activeDot={{ r: 4, strokeWidth: 2, stroke: "#050505" }}
            animationDuration={600}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
