"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/card";
import { Gauge } from "@/components/charts/gauge";
import { cn } from "@/lib/utils";
import type { RiskAssessment } from "@/types/domain";

/** Full risk factor breakdown with expandable explanations. */
export function RiskBreakdown({ risk }: { risk: RiskAssessment }) {
  const [open, setOpen] = useState<string | null>(null);
  const tone = risk.score >= 68 ? "good" : risk.score >= 55 ? "warning" : "critical";

  return (
    <Card>
      <CardHeader
        title="Risk engine"
        subtitle="Explainable 0–100 score; expand any factor for the reasoning"
        action={<Gauge value={risk.score} label={`Grade ${risk.grade}`} size={96} tone={tone} />}
      />
      <div className="space-y-1.5">
        {risk.factors.map((f) => {
          const isOpen = open === f.key;
          const barColor =
            f.score >= 70 ? "var(--color-good)" : f.score >= 50 ? "var(--color-warning)" : "var(--color-critical)";
          return (
            <div key={f.key} className="rounded-lg border border-line/70">
              <button
                onClick={() => setOpen(isOpen ? null : f.key)}
                className="ring-focus flex w-full cursor-pointer items-center gap-3 px-3 py-2.5 text-left"
              >
                <span className="w-44 shrink-0 text-[13px] text-ink-2">{f.label}</span>
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                  <motion.span
                    initial={{ width: 0 }}
                    animate={{ width: `${f.score}%` }}
                    transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                    className="block h-full rounded-full"
                    style={{ background: barColor }}
                  />
                </span>
                <span className="tabular w-8 text-right text-xs text-ink">{Math.round(f.score)}</span>
                <span className="tabular w-10 text-right text-[10px] text-ink-3">
                  ×{(f.weight * 100).toFixed(0)}%
                </span>
                <ChevronDown
                  className={cn("h-3.5 w-3.5 text-ink-3 transition-transform", isOpen && "rotate-180")}
                />
              </button>
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <p className="px-3 pb-3 text-xs leading-relaxed text-ink-3">{f.explanation}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
