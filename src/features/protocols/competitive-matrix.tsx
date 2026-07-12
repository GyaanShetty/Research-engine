"use client";

import Link from "next/link";
import { Card, CardHeader } from "@/components/ui/card";
import { PROTOCOLS } from "@/data/seed";
import { fmtApy, fmtUsd } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Compare the protocol against its category peers. */
export function CompetitiveMatrix({ currentSlug }: { currentSlug: string }) {
  const current = PROTOCOLS.find((p) => p.slug === currentSlug)!;
  const peers = PROTOCOLS.filter(
    (p) => p.category === current.category || p.slug === currentSlug,
  )
    .sort((a, b) => b.tvlUsd - a.tvlUsd)
    .slice(0, 5);

  return (
    <Card>
      <CardHeader
        title="Competitive set"
        subtitle={`${current.category} peers by TVL`}
      />
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-[11px] tracking-wide text-ink-3 uppercase">
              <th className="border-b border-line pb-2 pr-4">Protocol</th>
              <th className="border-b border-line pb-2 pr-4 text-right">TVL</th>
              <th className="border-b border-line pb-2 pr-4 text-right">Rev 30d</th>
              <th className="border-b border-line pb-2 text-right">Avg APY</th>
            </tr>
          </thead>
          <tbody>
            {peers.map((p) => (
              <tr
                key={p.slug}
                className={cn(
                  "border-b border-line/60 last:border-0",
                  p.slug === currentSlug && "bg-accent-soft/40",
                )}
              >
                <td className="py-2.5 pr-4">
                  <Link
                    href={`/protocols/${p.slug}`}
                    className={cn("hover:text-accent", p.slug === currentSlug && "font-semibold")}
                  >
                    {p.name}
                  </Link>
                </td>
                <td className="tabular py-2.5 pr-4 text-right">{fmtUsd(p.tvlUsd)}</td>
                <td className="tabular py-2.5 pr-4 text-right text-ink-2">{fmtUsd(p.revenue30dUsd)}</td>
                <td className="tabular py-2.5 text-right text-ink-2">{fmtApy(p.avgSupplyApy)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
