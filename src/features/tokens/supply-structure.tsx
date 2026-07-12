"use client";

import { Card, CardHeader } from "@/components/ui/card";
import { fmtNum } from "@/lib/format";
import { motion } from "framer-motion";
import type { Token } from "@/types/domain";

/**
 * Supply structure: circulating vs locked vs unminted, plus holder
 * distribution. Horizontal stacked bar with direct labels (no legend
 * decoding needed — segments are labeled inline).
 */
export function SupplyStructure({ token }: { token: Token }) {
  const total = token.maxSupply ?? token.totalSupply;
  const circulating = token.circulatingSupply / total;
  const locked = Math.max(0, (token.totalSupply - token.circulatingSupply) / total);
  const unminted = Math.max(0, 1 - circulating - locked);

  const segments = [
    { label: "Circulating", frac: circulating, color: "var(--color-series-1)" },
    { label: "Locked / vesting", frac: locked, color: "var(--color-series-3)" },
    ...(unminted > 0.001
      ? [{ label: "Unminted", frac: unminted, color: "rgba(255,255,255,0.12)" }]
      : []),
  ];

  const whale = token.top10HolderPct;

  return (
    <Card>
      <CardHeader title="Supply structure" subtitle={`Total ${fmtNum(total)} ${token.symbol}`} />

      <div className="flex h-3 w-full gap-0.5 overflow-hidden rounded-full">
        {segments.map((s, i) => (
          <motion.div
            key={s.label}
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.5, delay: i * 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="h-full origin-left rounded-sm"
            style={{ width: `${s.frac * 100}%`, background: s.color }}
            title={`${s.label}: ${(s.frac * 100).toFixed(1)}%`}
          />
        ))}
      </div>
      <div className="mt-3 space-y-1.5">
        {segments.map((s) => (
          <div key={s.label} className="flex items-center gap-2 text-xs">
            <span className="h-2 w-2 rounded-full" style={{ background: s.color }} />
            <span className="flex-1 text-ink-2">{s.label}</span>
            <span className="tabular">{(s.frac * 100).toFixed(1)}%</span>
          </div>
        ))}
      </div>

      <div className="mt-5 border-t border-line pt-4">
        <p className="mb-2 text-[11px] font-medium tracking-widest text-ink-3 uppercase">
          Whale distribution
        </p>
        <div className="flex h-3 w-full gap-0.5 overflow-hidden rounded-full">
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.5, delay: 0.25 }}
            className="h-full origin-left rounded-sm bg-series-5"
            style={{ width: `${whale * 100}%` }}
            title={`Top 10 holders: ${(whale * 100).toFixed(0)}%`}
          />
          <div className="h-full flex-1 rounded-sm bg-white/[0.08]" />
        </div>
        <div className="mt-2 flex justify-between text-xs">
          <span className="text-ink-2">Top-10 addresses</span>
          <span className="tabular">{(whale * 100).toFixed(0)}%</span>
        </div>
        <div className="mt-1 flex justify-between text-xs">
          <span className="text-ink-2">Everyone else</span>
          <span className="tabular">{((1 - whale) * 100).toFixed(0)}%</span>
        </div>
        <p className="mt-3 text-[11px] leading-relaxed text-ink-3">
          {whale > 0.45
            ? "Highly concentrated — treat large-holder flows as a first-order price risk."
            : whale > 0.3
              ? "Moderately concentrated — typical for a protocol token at this stage."
              : "Well distributed relative to sector peers."}
        </p>
      </div>
    </Card>
  );
}
