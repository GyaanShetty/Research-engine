"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, Landmark, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { PROPOSALS, PROTOCOLS } from "@/data/seed";
import { cn } from "@/lib/utils";
import { fmtDate } from "@/lib/format";
import type { GovernanceProposal } from "@/types/domain";

const STATUSES = ["all", "active", "queued", "passed", "failed"] as const;

const statusTone = (s: GovernanceProposal["status"]) =>
  s === "active" ? "accent" : s === "passed" || s === "executed" || s === "queued" ? "good" : "critical";

const impactTone = (i: GovernanceProposal["impact"]) =>
  i === "high" ? "critical" : i === "medium" ? "warning" : "neutral";

export function GovernanceBoard() {
  const [status, setStatus] = useState<(typeof STATUSES)[number]>("all");
  const [open, setOpen] = useState<string | null>(PROPOSALS[0]?.id ?? null);

  const items = useMemo(
    () => (status === "all" ? PROPOSALS : PROPOSALS.filter((p) => p.status === status)),
    [status],
  );

  const activeCount = PROPOSALS.filter((p) => p.status === "active").length;
  const passRate =
    PROPOSALS.filter((p) => ["passed", "executed", "queued"].includes(p.status)).length /
    Math.max(PROPOSALS.filter((p) => p.status !== "active").length, 1);

  return (
    <div className="space-y-5">
      {/* Summary strip */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="p-4">
          <p className="text-[11px] font-medium tracking-wide text-ink-3 uppercase">Live votes</p>
          <p className="tabular mt-1 text-lg font-semibold">{activeCount}</p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] font-medium tracking-wide text-ink-3 uppercase">Pass rate (closed)</p>
          <p className="tabular mt-1 text-lg font-semibold">{(passRate * 100).toFixed(0)}%</p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] font-medium tracking-wide text-ink-3 uppercase">High-impact pending</p>
          <p className="tabular mt-1 text-lg font-semibold">
            {PROPOSALS.filter((p) => p.impact === "high" && p.status === "active").length}
          </p>
        </Card>
      </div>

      {/* Filter */}
      <div className="flex gap-1 rounded-lg border border-line p-0.5 w-fit">
        {STATUSES.map((s) => (
          <button
            key={s}
            onClick={() => setStatus(s)}
            className={cn(
              "ring-focus cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors",
              status === s ? "bg-white/[0.08] text-ink" : "text-ink-3 hover:text-ink",
            )}
          >
            {s}
          </button>
        ))}
      </div>

      {/* Proposals */}
      <div className="space-y-3">
        {items.map((g, idx) => {
          const p = PROTOCOLS.find((x) => x.slug === g.protocolSlug);
          const isOpen = open === g.id;
          return (
            <motion.div
              key={g.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.04, duration: 0.3 }}
            >
              <Card className="p-0">
                <button
                  onClick={() => setOpen(isOpen ? null : g.id)}
                  className="ring-focus flex w-full cursor-pointer items-center gap-3 p-4 text-left"
                >
                  <Landmark className="h-4 w-4 shrink-0 text-ink-3" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/protocols/${g.protocolSlug}`}
                        onClick={(e) => e.stopPropagation()}
                        className="text-xs font-medium text-accent hover:underline"
                      >
                        {p?.name}
                      </Link>
                      <Badge tone={statusTone(g.status)}>{g.status}</Badge>
                      <Badge tone={impactTone(g.impact)}>{g.impact} impact</Badge>
                      <span className="text-[11px] text-ink-3">{g.platform} · ends {fmtDate(g.endsAt)}</span>
                    </div>
                    <p className="mt-1 truncate text-sm font-medium">{g.title}</p>
                  </div>

                  {/* Vote bar */}
                  <div className="hidden w-40 shrink-0 sm:block">
                    <div className="flex h-1.5 w-full gap-0.5 overflow-hidden rounded-full bg-white/[0.06]">
                      <div className="h-full rounded-sm bg-up" style={{ width: `${g.forPct}%` }} />
                      <div className="h-full rounded-sm bg-down" style={{ width: `${g.againstPct}%` }} />
                    </div>
                    <div className="tabular mt-1 flex justify-between text-[10px] text-ink-3">
                      <span className="text-up">{g.forPct}% for</span>
                      <span className="text-down">{g.againstPct}% against</span>
                    </div>
                  </div>
                  <ChevronDown className={cn("h-4 w-4 shrink-0 text-ink-3 transition-transform", isOpen && "rotate-180")} />
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.22 }}
                      className="overflow-hidden"
                    >
                      <div className="grid gap-4 border-t border-line p-4 md:grid-cols-2">
                        <div>
                          <p className="mb-1.5 text-[11px] font-medium tracking-widest text-ink-3 uppercase">
                            AI summary & impact
                          </p>
                          <p className="text-sm leading-relaxed text-ink-2">{g.summary}</p>
                          <p className="mt-2 text-xs text-ink-3">
                            Quorum reached: {g.quorumPct}% of requirement.
                          </p>
                        </div>
                        <div>
                          <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium tracking-widest text-ink-3 uppercase">
                            <Users className="h-3 w-3" /> Whale votes
                          </p>
                          <div className="space-y-1.5">
                            {g.topVoters.map((v) => (
                              <div key={v.name} className="flex items-center gap-2 text-sm">
                                <span
                                  className={cn(
                                    "h-1.5 w-1.5 rounded-full",
                                    v.vote === "for" ? "bg-up" : v.vote === "against" ? "bg-down" : "bg-ink-3",
                                  )}
                                />
                                <span className="flex-1 text-ink-2">{v.name}</span>
                                <span className="tabular text-xs text-ink-3">{v.weightPct}% weight</span>
                                <Badge tone={v.vote === "for" ? "up" : v.vote === "against" ? "down" : "neutral"}>
                                  {v.vote}
                                </Badge>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </Card>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
