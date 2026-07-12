"use client";

import Link from "next/link";
import { Card, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TOKENS } from "@/data/seed";
import { fmtPct, fmtUsdFull } from "@/lib/format";
import { SparkLine } from "@/components/charts/spark-line";
import { seededSeries } from "@/lib/utils";

/** Top gainers / losers over 24h across tracked tokens. */
export function MoversPanel() {
  const sorted = TOKENS.slice().sort((a, b) => b.change24h - a.change24h);
  const gainers = sorted.slice(0, 4);
  const losers = sorted.slice(-4).reverse();

  const Row = ({ slug, symbol, priceUsd, change24h }: (typeof TOKENS)[number]) => (
    <Link
      href={`/tokens/${slug}`}
      className="flex items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-white/[0.04]"
    >
      <span className="w-16 text-sm font-medium">{symbol}</span>
      <div className="w-20 flex-1">
        <SparkLine
          data={seededSeries({ id: `mv:${slug}`, points: 24, endValue: priceUsd, drift: change24h, volatility: 0.02 })}
          trend={change24h >= 0 ? "up" : "down"}
          height={24}
        />
      </div>
      <span className="tabular w-24 text-right text-sm text-ink-2">{fmtUsdFull(priceUsd)}</span>
      <Badge tone={change24h >= 0 ? "up" : "down"} className="tabular w-18 justify-center">
        {fmtPct(change24h)}
      </Badge>
    </Link>
  );

  return (
    <Card>
      <CardHeader title="Movers · 24h" subtitle="Across tracked tokens" />
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <p className="mb-1 px-2 text-[10px] font-medium tracking-widest text-up uppercase">Gainers</p>
          {gainers.map((t) => (
            <Row key={t.slug} {...t} />
          ))}
        </div>
        <div>
          <p className="mb-1 px-2 text-[10px] font-medium tracking-widest text-down uppercase">Losers</p>
          {losers.map((t) => (
            <Row key={t.slug} {...t} />
          ))}
        </div>
      </div>
    </Card>
  );
}
