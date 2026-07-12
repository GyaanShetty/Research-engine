"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Star, TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import { SparkLine } from "@/components/charts/spark-line";
import { PROTOCOLS, TOKENS } from "@/data/seed";
import { changeColor, fmtPct, fmtUsd, fmtUsdFull } from "@/lib/format";
import { seededSeries, cn } from "@/lib/utils";
import { usePreferences } from "@/stores/preferences";

/**
 * Portfolio view built from the user's watchlists (equal-weight virtual
 * book). Persisted locally via zustand; syncs to Supabase when configured.
 */
export function PortfolioBoard() {
  const watchlist = usePreferences((s) => s.watchlist);
  const protocolWatchlist = usePreferences((s) => s.protocolWatchlist);
  const toggleWatch = usePreferences((s) => s.toggleWatch);

  const tokens = TOKENS.filter((t) => watchlist.includes(t.slug));
  const protocols = PROTOCOLS.filter((p) => protocolWatchlist.includes(p.slug));

  // Equal-weight virtual book of $100k for tracking purposes.
  const BOOK = 100_000;
  const per = tokens.length ? BOOK / tokens.length : 0;
  const change24h = tokens.reduce((a, t) => a + t.change24h / Math.max(tokens.length, 1), 0);
  const change7d = tokens.reduce((a, t) => a + t.change7d / Math.max(tokens.length, 1), 0);
  const maxWeightNarrative = (() => {
    const counts = new Map<string, number>();
    tokens.forEach((t) => counts.set(t.narrative, (counts.get(t.narrative) ?? 0) + 1));
    return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  })();

  if (tokens.length === 0 && protocols.length === 0) {
    return (
      <Card className="grid h-72 place-items-center text-center">
        <div>
          <Star className="mx-auto mb-3 h-6 w-6 text-ink-3" />
          <p className="text-sm text-ink-2">Your book is empty.</p>
          <p className="mt-1 text-xs text-ink-3">
            Star assets in the{" "}
            <Link href="/tokens" className="text-accent hover:underline">
              Token Explorer
            </Link>{" "}
            or protocols in the{" "}
            <Link href="/protocols" className="text-accent hover:underline">
              Protocol Explorer
            </Link>{" "}
            to build it.
          </p>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      {/* Book summary */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Card className="p-4">
          <p className="text-[11px] font-medium tracking-wide text-ink-3 uppercase">Virtual book</p>
          <p className="tabular mt-1 text-lg font-semibold">{fmtUsd(BOOK * (1 + change7d))}</p>
          <p className="text-xs text-ink-3">equal-weight $100k base</p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] font-medium tracking-wide text-ink-3 uppercase">24h</p>
          <p className={cn("tabular mt-1 text-lg font-semibold", changeColor(change24h))}>{fmtPct(change24h)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] font-medium tracking-wide text-ink-3 uppercase">7d</p>
          <p className={cn("tabular mt-1 text-lg font-semibold", changeColor(change7d))}>{fmtPct(change7d)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] font-medium tracking-wide text-ink-3 uppercase">Dominant theme</p>
          <p className="mt-1 line-clamp-2 text-sm font-medium">{maxWeightNarrative ?? "—"}</p>
        </Card>
      </div>

      {/* Positions */}
      {tokens.length > 0 && (
        <Card>
          <CardHeader title="Watched assets" subtitle={`${tokens.length} positions · equal weight ${fmtUsd(per)} each`} />
          <div className="space-y-1">
            {tokens.map((t, i) => (
              <motion.div
                key={t.slug}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
                className="flex items-center gap-3 rounded-lg px-2 py-2.5 hover:bg-white/[0.03]"
              >
                <button onClick={() => toggleWatch(t.slug)} className="cursor-pointer" aria-label="Unpin">
                  <Star className="h-3.5 w-3.5 fill-warning text-warning" />
                </button>
                <Link href={`/tokens/${t.slug}`} className="w-20 text-sm font-medium hover:text-accent">
                  {t.symbol}
                </Link>
                <div className="w-28 flex-1">
                  <SparkLine
                    data={seededSeries({ id: `pf:${t.slug}`, points: 28, endValue: t.priceUsd, drift: t.change7d, volatility: 0.02 })}
                    trend={t.change7d >= 0 ? "up" : "down"}
                    height={26}
                  />
                </div>
                <span className="tabular hidden w-28 text-right text-sm text-ink-2 sm:block">{fmtUsdFull(t.priceUsd)}</span>
                <span className={cn("tabular w-20 text-right text-sm", changeColor(t.change7d))}>{fmtPct(t.change7d)}</span>
                <span className="tabular hidden w-24 text-right text-sm md:block">{fmtUsd(per * (1 + t.change7d))}</span>
              </motion.div>
            ))}
          </div>
        </Card>
      )}

      {/* Watched protocols */}
      {protocols.length > 0 && (
        <Card>
          <CardHeader title="Watched protocols" subtitle="TVL and revenue for pinned protocols" />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {protocols.map((p) => (
              <Link key={p.slug} href={`/protocols/${p.slug}`} className="glass glass-hover rounded-xl p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">{p.name}</span>
                  <Badge tone={p.tvlChange30d >= 0 ? "up" : "down"} className="tabular">
                    {fmtPct(p.tvlChange30d)}
                  </Badge>
                </div>
                <p className="tabular mt-2 text-lg font-semibold">{fmtUsd(p.tvlUsd)}</p>
                <p className="mt-0.5 flex items-center gap-1 text-xs text-ink-3">
                  <TrendingUp className="h-3 w-3" /> {fmtUsd(p.revenue30dUsd)} rev / 30d
                </p>
              </Link>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
