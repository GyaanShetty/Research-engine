"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { GitCommitHorizontal, Star, Tag, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import { BarCompare } from "@/components/charts/bar-compare";
import { PROTOCOLS, REPOS } from "@/data/seed";
import { fmtDate, fmtNum } from "@/lib/format";
import { cn } from "@/lib/utils";

export function DevActivityBoard() {
  const ranked = REPOS.slice().sort((a, b) => b.commits30d - a.commits30d);

  const chartData = ranked.map((r) => ({
    label: PROTOCOLS.find((p) => p.slug === r.protocolSlug)?.name ?? r.repo,
    "Commits (last 30d)": r.commits30d,
    "Commits (prior 30d)": r.commitsPrev30d,
  }));

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader title="Commit velocity" subtitle="Last 30 days vs the 30 before — the cleanest single signal of protocol momentum" />
        <BarCompare data={chartData} series={["Commits (last 30d)", "Commits (prior 30d)"]} height={300} />
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {ranked.map((r, i) => {
          const p = PROTOCOLS.find((x) => x.slug === r.protocolSlug);
          const delta = ((r.commits30d - r.commitsPrev30d) / Math.max(r.commitsPrev30d, 1)) * 100;
          const summary =
            delta > 25
              ? `Development is accelerating sharply (+${delta.toFixed(0)}%) — usually precedes a major release.`
              : delta > 0
                ? `Healthy, rising cadence (+${delta.toFixed(0)}%) with ${r.contributors30d} active contributors.`
                : delta > -20
                  ? `Steady maintenance mode (${delta.toFixed(0)}%); issue backlog ${r.openIssues > 30 ? "growing" : "under control"}.`
                  : `Velocity cooling (${delta.toFixed(0)}%) — check whether work moved to a private or successor repo.`;
          return (
            <motion.div
              key={r.repo}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04, duration: 0.3 }}
            >
              <Card className="glass-hover flex h-full flex-col">
                <div className="flex items-start justify-between">
                  <div>
                    <Link href={`/protocols/${r.protocolSlug}`} className="text-xs text-accent hover:underline">
                      {p?.name}
                    </Link>
                    <a
                      href={`https://github.com/${r.org}/${r.repo}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block font-mono text-sm font-medium hover:underline"
                    >
                      {r.org}/{r.repo}
                    </a>
                  </div>
                  <Badge tone={delta >= 0 ? "up" : "down"} className="tabular">
                    {delta >= 0 ? "+" : ""}
                    {delta.toFixed(0)}%
                  </Badge>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                  <Fact icon={GitCommitHorizontal} label={`${r.commits30d} commits / 30d`} />
                  <Fact icon={Users} label={`${r.contributors30d} contributors`} />
                  <Fact icon={Star} label={`${fmtNum(r.stars)} stars`} />
                  <Fact icon={Tag} label={`${r.lastRelease.tag} · ${fmtDate(r.lastRelease.date)}`} />
                </div>

                <div className="mt-3 flex items-center gap-2 text-[11px] text-ink-3">
                  <span>
                    Issues: {r.openIssues} open · {r.closedIssues30d} closed/30d
                  </span>
                  <span className="ml-auto rounded border border-line px-1.5 py-0.5">{r.language}</span>
                </div>

                <p className={cn("mt-3 border-t border-line pt-3 text-xs leading-relaxed", delta >= 0 ? "text-ink-2" : "text-ink-3")}>
                  {summary}
                </p>
              </Card>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

function Fact({ icon: Icon, label }: { icon: React.ComponentType<{ className?: string }>; label: string }) {
  return (
    <span className="flex items-center gap-1.5 text-ink-2">
      <Icon className="h-3.5 w-3.5 shrink-0 text-ink-3" />
      <span className="truncate">{label}</span>
    </span>
  );
}
