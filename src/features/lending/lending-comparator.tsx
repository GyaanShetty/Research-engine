"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BarCompare } from "@/components/charts/bar-compare";
import { LENDING_MARKETS, PROTOCOLS } from "@/data/seed";
import { fmtApy, fmtUsd } from "@/lib/format";
import { cn } from "@/lib/utils";

const ASSETS = ["USDC", "USDT", "ETH", "wstETH", "WBTC"] as const;
type AssetSym = (typeof ASSETS)[number];

export function LendingComparator() {
  const [asset, setAsset] = useState<AssetSym>("USDC");
  const [mode, setMode] = useState<"supply" | "borrow">("supply");

  const venues = useMemo(
    () =>
      LENDING_MARKETS.map((m) => {
        const p = PROTOCOLS.find((x) => x.slug === m.protocolSlug)!;
        const a = m.assets.find((x) => x.symbol === asset);
        return a ? { protocol: p, asset: a } : null;
      }).filter((x): x is NonNullable<typeof x> => x !== null),
    [asset],
  );

  const chartData = venues.map((v) => ({
    label: v.protocol.name,
    "Supply APY": v.asset.supplyApy,
    "Borrow APR": v.asset.borrowApr,
  }));

  const bestSupply = venues.slice().sort((a, b) => b.asset.supplyApy - a.asset.supplyApy)[0];
  const bestBorrow = venues
    .filter((v) => v.asset.borrowApr > 0)
    .sort((a, b) => a.asset.borrowApr - b.asset.borrowApr)[0];

  const recommendation =
    mode === "supply"
      ? bestSupply
        ? `For ${asset} suppliers, ${bestSupply.protocol.name} pays the most (${fmtApy(bestSupply.asset.supplyApy)}) at ${(bestSupply.asset.utilization * 100).toFixed(0)}% utilization. The premium over the cheapest venue compensates for ${
            bestSupply.asset.utilization > 0.85 ? "tight exit liquidity — size positions so you can wait out full utilization" : "newer market structure; exit liquidity is currently comfortable"
          }. If you're depositing treasury-scale size, prefer the deepest book even at a lower rate.`
        : ""
      : bestBorrow
        ? `For ${asset} borrowers, ${bestBorrow.protocol.name} is cheapest (${fmtApy(bestBorrow.asset.borrowApr)}) with a ${(bestBorrow.asset.ltv * 100).toFixed(0)}% max LTV and liquidation at ${(bestBorrow.asset.liquidationThreshold * 100).toFixed(1)}%. Keep health factor above 1.5 — the gap between LTV and liquidation threshold is your only buffer in a fast market.`
        : `No borrow market for ${asset} across tracked venues.`;

  return (
    <div className="space-y-5">
      {/* Controls */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex gap-1 rounded-lg border border-line p-0.5">
          {ASSETS.map((a) => (
            <button
              key={a}
              onClick={() => setAsset(a)}
              className={cn(
                "ring-focus cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                asset === a ? "bg-white/[0.08] text-ink" : "text-ink-3 hover:text-ink",
              )}
            >
              {a}
            </button>
          ))}
        </div>
        <div className="flex gap-1 rounded-lg border border-line p-0.5">
          {(["supply", "borrow"] as const).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={cn(
                "ring-focus cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors",
                mode === m ? "bg-white/[0.08] text-ink" : "text-ink-3 hover:text-ink",
              )}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* AI recommendation */}
      <motion.div
        key={asset + mode}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <Card className="border-accent/20 bg-accent-soft/30">
          <div className="flex gap-3">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
            <p className="text-sm leading-relaxed">{recommendation}</p>
          </div>
        </Card>
      </motion.div>

      {/* Rate chart */}
      <Card>
        <CardHeader title={`${asset} rates by venue`} subtitle="Supply APY vs borrow APR, current epoch" />
        <BarCompare
          data={chartData}
          series={["Supply APY", "Borrow APR"]}
          valueFormatter={(v) => `${v}%`}
          height={260}
        />
      </Card>

      {/* Detail table */}
      <Card>
        <CardHeader title="Market detail" subtitle="Collateral factors, utilization and depth" />
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[11px] tracking-wide text-ink-3 uppercase">
                <th className="border-b border-line pb-2 pr-4">Venue</th>
                <th className="border-b border-line pb-2 pr-4 text-right">Supply APY</th>
                <th className="border-b border-line pb-2 pr-4 text-right">Borrow APR</th>
                <th className="border-b border-line pb-2 pr-4 text-right">Max LTV</th>
                <th className="border-b border-line pb-2 pr-4 text-right">Liq. threshold</th>
                <th className="border-b border-line pb-2 pr-4 text-right">Utilization</th>
                <th className="border-b border-line pb-2 pr-4 text-right">Supplied</th>
                <th className="border-b border-line pb-2 text-right">Borrowed</th>
              </tr>
            </thead>
            <tbody>
              {venues.map((v) => {
                const best =
                  mode === "supply"
                    ? v.protocol.slug === bestSupply?.protocol.slug
                    : v.protocol.slug === bestBorrow?.protocol.slug;
                return (
                  <tr
                    key={v.protocol.slug}
                    className={cn("border-b border-line/60 last:border-0", best && "bg-accent-soft/30")}
                  >
                    <td className="py-3 pr-4">
                      <Link href={`/protocols/${v.protocol.slug}`} className="font-medium hover:text-accent">
                        {v.protocol.name}
                      </Link>
                      {best && <Badge tone="accent" className="ml-2">best {mode}</Badge>}
                    </td>
                    <td className="tabular py-3 pr-4 text-right text-up">{v.asset.supplyApy ? fmtApy(v.asset.supplyApy) : "—"}</td>
                    <td className="tabular py-3 pr-4 text-right">{v.asset.borrowApr ? fmtApy(v.asset.borrowApr) : "—"}</td>
                    <td className="tabular py-3 pr-4 text-right text-ink-2">{v.asset.ltv ? `${(v.asset.ltv * 100).toFixed(0)}%` : "—"}</td>
                    <td className="tabular py-3 pr-4 text-right text-ink-2">{v.asset.liquidationThreshold ? `${(v.asset.liquidationThreshold * 100).toFixed(1)}%` : "—"}</td>
                    <td className="py-3 pr-4">
                      <div className="ml-auto flex w-28 items-center gap-2">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                          <div
                            className={cn(
                              "h-full rounded-full",
                              v.asset.utilization > 0.9 ? "bg-critical" : v.asset.utilization > 0.8 ? "bg-warning" : "bg-series-2",
                            )}
                            style={{ width: `${v.asset.utilization * 100}%` }}
                          />
                        </div>
                        <span className="tabular w-9 text-right text-xs">{(v.asset.utilization * 100).toFixed(0)}%</span>
                      </div>
                    </td>
                    <td className="tabular py-3 pr-4 text-right">{fmtUsd(v.asset.suppliedUsd)}</td>
                    <td className="tabular py-3 text-right text-ink-2">{fmtUsd(v.asset.borrowedUsd)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
