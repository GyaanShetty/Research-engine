"use client";

import Link from "next/link";
import { Card, CardHeader } from "@/components/ui/card";
import { NARRATIVES, TOKENS } from "@/data/seed";
import { motion } from "framer-motion";

/** Narrative tracker: momentum bars with member tokens. */
export function NarrativeBoard() {
  const items = NARRATIVES.slice().sort((a, b) => b.momentum - a.momentum);
  return (
    <Card>
      <CardHeader title="Narrative tracker" subtitle="Momentum scored from flows, TVL and dev activity" />
      <div className="space-y-3.5">
        {items.map((n, i) => (
          <div key={n.id} title={n.summary}>
            <div className="mb-1 flex items-center justify-between text-sm">
              <span className="text-ink">{n.label}</span>
              <span className="tabular text-xs text-ink-2">{Math.round(n.momentum * 100)}</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${n.momentum * 100}%` }}
                transition={{ duration: 0.7, delay: i * 0.06, ease: [0.16, 1, 0.3, 1] }}
                className="h-full rounded-full bg-accent"
              />
            </div>
            <div className="mt-1 flex gap-2">
              {n.tokens.map((slug) => {
                const t = TOKENS.find((x) => x.slug === slug);
                return t ? (
                  <Link
                    key={slug}
                    href={`/tokens/${slug}`}
                    className="text-[11px] text-ink-3 transition-colors hover:text-accent"
                  >
                    {t.symbol}
                  </Link>
                ) : null;
              })}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
