"use client";

import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Bookmark, ExternalLink, Quote, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { PAPERS } from "@/data/seed";
import { cn } from "@/lib/utils";
import { fmtNum } from "@/lib/format";
import { usePreferences } from "@/stores/preferences";
import type { Paper } from "@/types/domain";

const TOPICS = ["all", ...Array.from(new Set(PAPERS.flatMap((p) => p.topics)))];

export function PaperLibrary() {
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState("all");
  const [selected, setSelected] = useState<Paper | null>(null);
  const bookmarks = usePreferences((s) => s.bookmarkedPapers);
  const toggleBookmark = usePreferences((s) => s.togglePaperBookmark);

  const items = useMemo(() => {
    const q = query.toLowerCase();
    return PAPERS.filter(
      (p) =>
        (topic === "all" || p.topics.includes(topic)) &&
        (!q ||
          p.title.toLowerCase().includes(q) ||
          p.abstract.toLowerCase().includes(q) ||
          p.authors.some((a) => a.toLowerCase().includes(q))),
    ).sort((a, b) => b.citations - a.citations);
  }, [query, topic]);

  return (
    <div className="grid gap-5 lg:grid-cols-5">
      {/* List */}
      <div className="space-y-4 lg:col-span-3">
        <div className="glass flex h-11 items-center gap-2.5 rounded-xl px-3.5">
          <Search className="h-4 w-4 shrink-0 text-ink-3" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search titles, abstracts, authors…"
            className="w-full bg-transparent text-sm outline-none placeholder:text-ink-3"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {TOPICS.map((t) => (
            <button
              key={t}
              onClick={() => setTopic(t)}
              className={cn(
                "ring-focus cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors",
                topic === t
                  ? "border-accent/40 bg-accent-soft text-accent"
                  : "border-line text-ink-3 hover:text-ink",
              )}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="space-y-3">
          <AnimatePresence initial={false}>
            {items.map((p, i) => (
              <motion.button
                key={p.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ delay: i * 0.02, duration: 0.25 }}
                onClick={() => setSelected(p)}
                className={cn(
                  "glass glass-hover ring-focus w-full cursor-pointer rounded-card p-4 text-left",
                  selected?.id === p.id && "border-accent/40",
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-medium leading-snug">{p.title}</p>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleBookmark(p.id);
                    }}
                    className="shrink-0 cursor-pointer"
                    aria-label="Bookmark"
                  >
                    <Bookmark
                      className={cn(
                        "h-4 w-4 transition-colors",
                        bookmarks.includes(p.id) ? "fill-accent text-accent" : "text-ink-3 hover:text-ink",
                      )}
                    />
                  </button>
                </div>
                <p className="mt-1 text-xs text-ink-3">
                  {p.authors.join(", ")} · {p.venue} {p.year}
                </p>
                <div className="mt-2 flex items-center gap-2">
                  {p.topics.map((t) => (
                    <Badge key={t}>{t}</Badge>
                  ))}
                  <span className="tabular ml-auto flex items-center gap-1 text-xs text-ink-3">
                    <Quote className="h-3 w-3" /> {fmtNum(p.citations)}
                  </span>
                </div>
              </motion.button>
            ))}
          </AnimatePresence>
          {items.length === 0 && (
            <p className="py-10 text-center text-sm text-ink-3">No papers match that filter.</p>
          )}
        </div>
      </div>

      {/* Reader panel */}
      <div className="lg:col-span-2">
        <div className="sticky top-20">
          <AnimatePresence mode="wait">
            {selected ? (
              <motion.div
                key={selected.id}
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                transition={{ duration: 0.25 }}
              >
                <Card>
                  <p className="text-sm font-semibold leading-snug">{selected.title}</p>
                  <p className="mt-1 text-xs text-ink-3">
                    {selected.authors.join(", ")} · {selected.venue} {selected.year}
                  </p>
                  <a
                    href={selected.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1 text-xs text-accent hover:underline"
                  >
                    Open source <ExternalLink className="h-3 w-3" />
                  </a>

                  <Section title="AI summary">
                    <p>{selected.abstract}</p>
                  </Section>

                  <Section title="Limitations">
                    <p>
                      {selected.year <= 2021
                        ? "Findings predate the current market cycle; venue mechanics (fee tiers, isolated markets, intent-based routing) have evolved since publication."
                        : "Empirical windows are short relative to full market cycles; results may not generalize across volatility regimes."}{" "}
                      Data availability constrains cross-chain coverage.
                    </p>
                  </Section>

                  <Section title="Future work">
                    <p>
                      Natural extensions: replicating on {selected.topics.includes("lending") ? "isolated-market designs (Morpho Blue, Euler v2)" : "current on-chain venues"}, and testing whether the documented effects persist under today&apos;s deeper liquidity.
                    </p>
                  </Section>

                  <Section title="Citation graph">
                    <div className="space-y-2">
                      {selected.related.map((rid) => {
                        const rp = PAPERS.find((x) => x.id === rid);
                        return rp ? (
                          <button
                            key={rid}
                            onClick={() => setSelected(rp)}
                            className="ring-focus block w-full cursor-pointer rounded-lg border border-line p-2.5 text-left text-xs text-ink-2 transition-colors hover:border-line-strong hover:text-ink"
                          >
                            ↳ {rp.title}
                            <span className="tabular ml-2 text-ink-3">({fmtNum(rp.citations)} cites)</span>
                          </button>
                        ) : null;
                      })}
                      {selected.related.length === 0 && (
                        <p className="text-xs text-ink-3">No linked papers in the library.</p>
                      )}
                    </div>
                  </Section>
                </Card>
              </motion.div>
            ) : (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <Card className="grid h-64 place-items-center text-center">
                  <p className="max-w-48 text-sm text-ink-3">
                    Select a paper to read its digest, limitations and citation graph.
                  </p>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-4 border-t border-line pt-3">
      <p className="mb-1.5 text-[11px] font-medium tracking-widest text-ink-3 uppercase">{title}</p>
      <div className="text-xs leading-relaxed text-ink-2">{children}</div>
    </div>
  );
}
