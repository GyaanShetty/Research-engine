"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AXIS_TEXT, GRID, SERIES, TOOLTIP_STYLE } from "./palette";

export interface BarCompareDatum {
  label: string;
  [series: string]: string | number;
}

/**
 * Grouped bar comparison. Series colors follow the fixed categorical order;
 * legend always shown for ≥2 series. Rounded data-ends, 2px gaps.
 */
export function BarCompare({
  data,
  series,
  height = 280,
  valueFormatter = (v: number) => `${v}`,
}: {
  data: BarCompareDatum[];
  series: string[];
  height?: number;
  valueFormatter?: (v: number) => string;
}) {
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: 4 }} barGap={2}>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: AXIS_TEXT, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tickFormatter={valueFormatter}
            tick={{ fill: AXIS_TEXT, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={56}
          />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            formatter={(v, name) => [valueFormatter(v as number), name as string]}
            cursor={{ fill: "rgba(255,255,255,0.04)" }}
          />
          {series.length > 1 && (
            <Legend
              wrapperStyle={{ fontSize: 12 }}
              iconType="circle"
              iconSize={8}
              formatter={(value: string) => (
                <span style={{ color: "#a3a29b" }}>{value}</span>
              )}
            />
          )}
          {series.map((s, i) => (
            <Bar
              key={s}
              dataKey={s}
              fill={SERIES[i % SERIES.length]}
              radius={[4, 4, 0, 0]}
              maxBarSize={28}
              animationDuration={500}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
