"use client";

import { cn } from "@/lib/utils";

/**
 * Compact semicircular gauge for bounded 0–100 indicators
 * (Fear & Greed, risk scores). Value is always shown as text —
 * the arc is a redundant encoding, never color-alone.
 */
export function Gauge({
  value,
  label,
  size = 120,
  tone,
}: {
  value: number; // 0..100
  label: string;
  size?: number;
  tone?: "good" | "warning" | "critical" | "accent";
}) {
  const clamped = Math.min(100, Math.max(0, value));
  const derivedTone =
    tone ?? (clamped >= 70 ? "good" : clamped >= 45 ? "warning" : "critical");
  const color = {
    good: "#0ca30c",
    warning: "#fab219",
    critical: "#d03b3b",
    accent: "#3987e5",
  }[derivedTone];

  const r = (size - 16) / 2;
  const c = Math.PI * r; // half circumference
  const filled = (clamped / 100) * c;

  return (
    <div className="flex flex-col items-center" style={{ width: size }}>
      <svg width={size} height={size / 2 + 12} viewBox={`0 0 ${size} ${size / 2 + 12}`}>
        <path
          d={`M 8 ${size / 2 + 4} A ${r} ${r} 0 0 1 ${size - 8} ${size / 2 + 4}`}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth={7}
          strokeLinecap="round"
        />
        <path
          d={`M 8 ${size / 2 + 4} A ${r} ${r} 0 0 1 ${size - 8} ${size / 2 + 4}`}
          fill="none"
          stroke={color}
          strokeWidth={7}
          strokeLinecap="round"
          strokeDasharray={`${filled} ${c}`}
          style={{ transition: "stroke-dasharray 700ms cubic-bezier(0.16,1,0.3,1)" }}
        />
      </svg>
      <div className="-mt-6 text-center">
        <div className={cn("tabular text-xl font-semibold")} style={{ color }}>
          {Math.round(clamped)}
        </div>
        <div className="text-[11px] text-ink-3">{label}</div>
      </div>
    </div>
  );
}
