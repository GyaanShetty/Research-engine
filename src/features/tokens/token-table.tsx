"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Star } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TOKENS } from "@/data/seed";
import { changeColor, fmtPct, fmtUsd, fmtUsdFull } from "@/lib/format";
import { SparkLine } from "@/components/charts/spark-line";
import { seededSeries, cn } from "@/lib/utils";
import { usePreferences } from "@/stores/preferences";

type SortKey = "marketCapUsd" | "priceUsd" | "change24h" | "volume24hUsd" | "fdvUsd";

export function TokenTable() {
  const router = useRouter();
  const [sortKey, setSortKey] = useState<SortKey>("marketCapUsd");
  const [desc, setDesc] = useState(true);
  const [watchOnly, setWatchOnly] = useState(false);
  const watchlist = usePreferences((s) => s.watchlist);
  const toggleWatch = usePreferences((s) => s.toggleWatch);

  const rows = useMemo(() => {
    const base = watchOnly ? TOKENS.filter((t) => watchlist.includes(t.slug)) : TOKENS;
    return base.slice().sort((a, b) => (desc ? b[sortKey] - a[sortKey] : a[sortKey] - b[sortKey]));
  }, [sortKey, desc, watchOnly, watchlist]);

  const onSort = (key: SortKey) => {
    if (key === sortKey) setDesc(!desc);
    else {
      setSortKey(key);
      setDesc(true);
    }
  };

  const Th = ({ k, children, className }: { k?: SortKey; children: React.ReactNode; className?: string }) => (
    <th className={cn("border-b border-line pb-2.5 pr-4 text-[11px] font-medium tracking-wide text-ink-3 uppercase", className)}>
      {k ? (
        <button onClick={() => onSort(k)} className={cn("ring-focus cursor-pointer uppercase", sortKey === k && "text-ink")}>
          {children} {sortKey === k ? (desc ? "↓" : "↑") : ""}
        </button>
      ) : (
        children
      )}
    </th>
  );

  return (
    <Card className="p-0">
      <div className="flex items-center gap-2 border-b border-line p-3">
        <button
          onClick={() => setWatchOnly(false)}
          className={cn("ring-focus cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium", !watchOnly ? "bg-white/[0.08] text-ink" : "text-ink-3 hover:text-ink")}
        >
          All assets
        </button>
        <button
          onClick={() => setWatchOnly(true)}
          className={cn("ring-focus cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium", watchOnly ? "bg-white/[0.08] text-ink" : "text-ink-3 hover:text-ink")}
        >
          ★ Watchlist ({watchlist.length})
        </button>
      </div>
      <div className="overflow-x-auto p-3">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left">
              <Th className="w-8"><span /></Th>
              <Th>Asset</Th>
              <Th k="priceUsd" className="text-right">Price</Th>
              <Th k="change24h" className="text-right">24h</Th>
              <Th className="text-right">7d trend</Th>
              <Th k="marketCapUsd" className="text-right">Mcap</Th>
              <Th k="fdvUsd" className="text-right">FDV</Th>
              <Th k="volume24hUsd" className="text-right">Vol 24h</Th>
              <Th>Narrative</Th>
            </tr>
          </thead>
          <tbody>
            {rows.map((t, i) => (
              <motion.tr
                key={t.slug}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.02, duration: 0.3 }}
                onClick={() => router.push(`/tokens/${t.slug}`)}
                className="cursor-pointer border-b border-line/60 transition-colors last:border-0 hover:bg-white/[0.03]"
              >
                <td className="py-2.5 pr-2">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleWatch(t.slug);
                    }}
                    className="cursor-pointer"
                    aria-label="Toggle watchlist"
                  >
                    <Star className={cn("h-3.5 w-3.5 transition-colors", watchlist.includes(t.slug) ? "fill-warning text-warning" : "text-ink-3 hover:text-ink")} />
                  </button>
                </td>
                <td className="py-2.5 pr-4">
                  <span className="font-medium">{t.symbol}</span>
                  <span className="ml-2 text-xs text-ink-3">{t.name}</span>
                </td>
                <td className="tabular py-2.5 pr-4 text-right font-medium">{fmtUsdFull(t.priceUsd)}</td>
                <td className={cn("tabular py-2.5 pr-4 text-right", changeColor(t.change24h))}>{fmtPct(t.change24h)}</td>
                <td className="py-2.5 pr-4">
                  <div className="ml-auto w-24">
                    <SparkLine
                      data={seededSeries({ id: `tk:${t.slug}`, points: 28, endValue: t.priceUsd, drift: t.change7d, volatility: 0.02 })}
                      trend={t.change7d >= 0 ? "up" : "down"}
                      height={24}
                    />
                  </div>
                </td>
                <td className="tabular py-2.5 pr-4 text-right">{fmtUsd(t.marketCapUsd)}</td>
                <td className="tabular py-2.5 pr-4 text-right text-ink-2">{fmtUsd(t.fdvUsd)}</td>
                <td className="tabular py-2.5 pr-4 text-right text-ink-2">{fmtUsd(t.volume24hUsd)}</td>
                <td className="py-2.5">
                  <Badge className="max-w-52 truncate">{t.narrative}</Badge>
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && (
          <p className="py-10 text-center text-sm text-ink-3">
            Watchlist is empty — star any asset to pin it here.
          </p>
        )}
      </div>
    </Card>
  );
}
