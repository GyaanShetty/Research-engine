"use client";

import { motion } from "framer-motion";
import { Card, CardHeader } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { StablecoinInfo } from "@/types/domain";

/**
 * Peg monitor: deviation from $1.00 in basis points on a symmetric scale.
 * Green within ±20bps, amber to ±50bps, red beyond.
 */
export function PegMonitor({ coins }: { coins: StablecoinInfo[] }) {
  const MAX = 50; // bps full-scale
  const sorted = coins.slice().sort((a, b) => Math.abs(b.pegDeviationBps) - Math.abs(a.pegDeviationBps));
  return (
    <Card>
      <CardHeader title="Peg monitor" subtitle="Deviation from $1.00 (bps)" />
      <div className="space-y-3">
        {sorted.map((s, i) => {
          const dev = s.pegDeviationBps;
          const abs = Math.abs(dev);
          const severity = abs <= 20 ? "ok" : abs <= 50 ? "warn" : "bad";
          const color =
            severity === "ok" ? "var(--color-good)" : severity === "warn" ? "var(--color-warning)" : "var(--color-critical)";
          const width = Math.min(abs / MAX, 1) * 50; // % of half-track
          return (
            <div key={s.symbol} title={`${s.name}: ${s.price.toFixed(4)}`}>
              <div className="mb-1 flex justify-between text-xs">
                <span className="font-medium text-ink">{s.symbol}</span>
                <span
                  className={cn(
                    "tabular",
                    severity === "ok" ? "text-ink-3" : severity === "warn" ? "text-warning" : "text-critical",
                  )}
                >
                  {dev > 0 ? "+" : ""}
                  {dev} bps
                </span>
              </div>
              <div className="relative h-2 rounded-full bg-white/[0.05]">
                {/* center line */}
                <span className="absolute top-0 left-1/2 h-full w-px bg-white/20" />
                <motion.span
                  initial={{ width: 0 }}
                  animate={{ width: `${width}%` }}
                  transition={{ duration: 0.5, delay: i * 0.05 }}
                  className="absolute top-0 h-full rounded-full"
                  style={{
                    background: color,
                    left: dev >= 0 ? "50%" : undefined,
                    right: dev < 0 ? "50%" : undefined,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
      <p className="mt-4 text-[11px] leading-relaxed text-ink-3">
        Center line = perfect peg. Left of center trades under $1 (redemption pressure), right of
        center over $1 (demand premium). GHO&apos;s persistent small discount is structural — no
        direct redemption arb.
      </p>
    </Card>
  );
}
