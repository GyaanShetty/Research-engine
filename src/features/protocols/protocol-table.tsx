"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Star } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { fmtApy, fmtPct, fmtUsd, changeColor } from "@/lib/format";
import { cn } from "@/lib/utils";
import { usePreferences } from "@/stores/preferences";
import type { RiskAssessment } from "@/types/domain";

export interface ProtocolRow {
  slug: string;
  name: string;
  category: string;
  chains: number;
  tvlUsd: number;
  borrowedUsd: number;
  revenue30dUsd: number;
  supplyApy: number;
  tvlChange30d: number;
  risk: RiskAssessment;
}

type SortKey = "tvlUsd" | "borrowedUsd" | "revenue30dUsd" | "supplyApy" | "risk";

const gradeTone = (grade: string) =>
  grade === "A" ? "good" : grade === "B" ? "accent" : grade === "C" ? "warning" : "critical";

export function ProtocolTable({ rows }: { rows: ProtocolRow[] }) {
  const router = useRouter();
  const [sortKey, setSortKey] = useState<SortKey>("tvlUsd");
  const [desc, setDesc] = useState(true);
  const [category, setCategory] = useState<string>("All");
  const watchlist = usePreferences((s) => s.protocolWatchlist);
  const toggleWatch = usePreferences((s) => s.toggleProtocolWatch);

  const categories = useMemo(
    () => ["All", ...Array.from(new Set(rows.map((r) => r.category)))],
    [rows],
  );

  const sorted = useMemo(() => {
    const filtered = category === "All" ? rows : rows.filter((r) => r.category === category);
    const val = (r: ProtocolRow) => (sortKey === "risk" ? r.risk.score : r[sortKey]);
    return filtered.slice().sort((a, b) => (desc ? val(b) - val(a) : val(a) - val(b)));
  }, [rows, sortKey, desc, category]);

  const onSort = (key: SortKey) => {
    if (key === sortKey) setDesc(!desc);
    else {
      setSortKey(key);
      setDesc(true);
    }
  };

  const SortTH = ({ k, children, className }: { k: SortKey; children: React.ReactNode; className?: string }) => (
    <TH className={className}>
      <button
        onClick={() => onSort(k)}
        className={cn("ring-focus cursor-pointer uppercase", sortKey === k && "text-ink")}
      >
        {children} {sortKey === k ? (desc ? "↓" : "↑") : ""}
      </button>
    </TH>
  );

  return (
    <Card className="p-0">
      <div className="flex gap-1 border-b border-line p-3">
        {categories.map((c) => (
          <button
            key={c}
            onClick={() => setCategory(c)}
            className={cn(
              "ring-focus cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
              category === c ? "bg-white/[0.08] text-ink" : "text-ink-3 hover:text-ink",
            )}
          >
            {c}
          </button>
        ))}
      </div>
      <div className="p-3">
        <Table>
          <THead>
            <TR className="hover:bg-transparent">
              <TH className="w-8" />
              <TH>Protocol</TH>
              <SortTH k="tvlUsd" className="text-right">TVL</SortTH>
              <SortTH k="borrowedUsd" className="text-right">Borrowed</SortTH>
              <SortTH k="revenue30dUsd" className="text-right">Rev 30d</SortTH>
              <SortTH k="supplyApy" className="text-right">Avg APY</SortTH>
              <TH className="text-right">Δ30d</TH>
              <SortTH k="risk" className="text-right">Risk</SortTH>
            </TR>
          </THead>
          <TBody>
            {sorted.map((r, i) => (
              <motion.tr
                key={r.slug}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.025, duration: 0.3 }}
                onClick={() => router.push(`/protocols/${r.slug}`)}
                className="cursor-pointer border-b border-line/60 transition-colors last:border-0 hover:bg-white/[0.03]"
              >
                <TD>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleWatch(r.slug);
                    }}
                    className="cursor-pointer"
                    aria-label="Toggle watchlist"
                  >
                    <Star
                      className={cn(
                        "h-3.5 w-3.5 transition-colors",
                        watchlist.includes(r.slug)
                          ? "fill-warning text-warning"
                          : "text-ink-3 hover:text-ink",
                      )}
                    />
                  </button>
                </TD>
                <TD>
                  <div className="flex items-center gap-2.5">
                    <span className="font-medium">{r.name}</span>
                    <Badge>{r.category}</Badge>
                    <span className="text-[11px] text-ink-3">{r.chains} chains</span>
                  </div>
                </TD>
                <TD className="tabular text-right font-medium">{fmtUsd(r.tvlUsd)}</TD>
                <TD className="tabular text-right text-ink-2">{r.borrowedUsd ? fmtUsd(r.borrowedUsd) : "—"}</TD>
                <TD className="tabular text-right text-ink-2">{fmtUsd(r.revenue30dUsd)}</TD>
                <TD className="tabular text-right text-ink-2">{fmtApy(r.supplyApy)}</TD>
                <TD className={cn("tabular text-right", changeColor(r.tvlChange30d))}>
                  {fmtPct(r.tvlChange30d)}
                </TD>
                <TD className="text-right">
                  <Badge tone={gradeTone(r.risk.grade)}>
                    {r.risk.score} · {r.risk.grade}
                  </Badge>
                </TD>
              </motion.tr>
            ))}
          </TBody>
        </Table>
      </div>
    </Card>
  );
}
