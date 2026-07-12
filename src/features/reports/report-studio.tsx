"use client";

import { useState, useTransition } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Download, FileText, Loader2, Printer, Save, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { PROTOCOLS } from "@/data/seed";
import { generateReport, type ReportKind } from "@/server/actions/reports";
import { usePreferences, type SavedReport } from "@/stores/preferences";
import { Markdown } from "@/features/ai/markdown";
import { cn } from "@/lib/utils";
import { fmtDate } from "@/lib/format";

const KINDS: { id: ReportKind; label: string; needsProtocol: boolean; blurb: string }[] = [
  { id: "investment", label: "Investment report", needsProtocol: true, blurb: "Thesis, valuation, catalysts and risks for one protocol/token." },
  { id: "due-diligence", label: "Due diligence", needsProtocol: true, blurb: "Security history, audits, governance and operational risk." },
  { id: "protocol", label: "Protocol report", needsProtocol: true, blurb: "Full metrics dossier: TVL, markets, revenue, footprint." },
  { id: "competitive", label: "Competitive analysis", needsProtocol: true, blurb: "Category landscape and market-structure dynamics." },
  { id: "market-outlook", label: "Market outlook", needsProtocol: false, blurb: "Macro state, narrative momentum and rates picture." },
  { id: "risk", label: "Risk assessment", needsProtocol: false, blurb: "Cross-protocol risk league table with methodology." },
];

export function ReportStudio() {
  const [kind, setKind] = useState<ReportKind>("investment");
  const [subject, setSubject] = useState(PROTOCOLS[0].slug);
  const [markdown, setMarkdown] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const savedReports = usePreferences((s) => s.savedReports);
  const saveReport = usePreferences((s) => s.saveReport);
  const deleteReport = usePreferences((s) => s.deleteReport);

  const selectedKind = KINDS.find((k) => k.id === kind)!;

  const run = () => {
    setError(null);
    startTransition(async () => {
      const res = await generateReport({ kind, subject: selectedKind.needsProtocol ? subject : "market" });
      if (res.ok) setMarkdown(res.markdown);
      else setError(res.error);
    });
  };

  const download = () => {
    if (!markdown) return;
    const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sentinel-${kind}-${selectedKind.needsProtocol ? subject : "market"}-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const persist = () => {
    if (!markdown) return;
    const title = markdown.split("\n")[0]?.replace(/^#\s*/, "") || "Untitled report";
    saveReport({
      id: crypto.randomUUID(),
      title,
      kind: selectedKind.label,
      createdAt: Date.now(),
      markdown,
    });
  };

  return (
    <div className="grid gap-5 lg:grid-cols-3">
      {/* Config column */}
      <div className="space-y-5">
        <Card>
          <CardHeader title="Report type" />
          <div className="space-y-1.5">
            {KINDS.map((k) => (
              <button
                key={k.id}
                onClick={() => setKind(k.id)}
                className={cn(
                  "ring-focus block w-full cursor-pointer rounded-lg border p-3 text-left transition-colors",
                  kind === k.id ? "border-accent/40 bg-accent-soft/40" : "border-line hover:border-line-strong",
                )}
              >
                <p className="text-sm font-medium">{k.label}</p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-ink-3">{k.blurb}</p>
              </button>
            ))}
          </div>

          {selectedKind.needsProtocol && (
            <div className="mt-4 border-t border-line pt-4">
              <p className="mb-2 text-[11px] font-medium tracking-widest text-ink-3 uppercase">Subject</p>
              <div className="flex flex-wrap gap-1.5">
                {PROTOCOLS.map((p) => (
                  <button
                    key={p.slug}
                    onClick={() => setSubject(p.slug)}
                    className={cn(
                      "ring-focus cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors",
                      subject === p.slug ? "border-accent/40 bg-accent-soft text-accent" : "border-line text-ink-3 hover:text-ink",
                    )}
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <Button onClick={run} disabled={pending} variant="primary" className="mt-4 w-full">
            {pending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Composing…
              </>
            ) : (
              <>
                <FileText className="h-4 w-4" /> Generate report
              </>
            )}
          </Button>
          {error && <p className="mt-2 text-xs text-critical">{error}</p>}
        </Card>

        {/* Saved */}
        <Card>
          <CardHeader title="Saved reports" subtitle={savedReports.length ? `${savedReports.length} in library` : "Nothing saved yet"} />
          <div className="space-y-2">
            {savedReports.map((r: SavedReport) => (
              <div key={r.id} className="group flex items-start gap-2 rounded-lg border border-line p-2.5">
                <button onClick={() => setMarkdown(r.markdown)} className="flex-1 cursor-pointer text-left">
                  <p className="line-clamp-1 text-xs font-medium">{r.title}</p>
                  <p className="mt-0.5 text-[10px] text-ink-3">
                    {r.kind} · {fmtDate(r.createdAt)}
                  </p>
                </button>
                <button
                  onClick={() => deleteReport(r.id)}
                  className="cursor-pointer opacity-0 transition-opacity group-hover:opacity-100"
                  aria-label="Delete report"
                >
                  <Trash2 className="h-3.5 w-3.5 text-ink-3 hover:text-critical" />
                </button>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Output column */}
      <div className="lg:col-span-2">
        <AnimatePresence mode="wait">
          {markdown ? (
            <motion.div
              key="report"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              <Card className="print-surface">
                <div className="no-print mb-4 flex items-center justify-between border-b border-line pb-3">
                  <Badge tone="accent">{selectedKind.label}</Badge>
                  <div className="flex gap-1.5">
                    <Button size="sm" variant="ghost" onClick={persist}>
                      <Save className="h-3.5 w-3.5" /> Save
                    </Button>
                    <Button size="sm" variant="ghost" onClick={download}>
                      <Download className="h-3.5 w-3.5" /> Markdown
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => window.print()}>
                      <Printer className="h-3.5 w-3.5" /> PDF
                    </Button>
                  </div>
                </div>
                <article className="text-sm leading-relaxed">
                  <Markdown content={markdown} />
                </article>
              </Card>
            </motion.div>
          ) : (
            <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <Card className="grid h-[420px] place-items-center text-center">
                {pending ? (
                  <div className="space-y-3">
                    <Loader2 className="mx-auto h-6 w-6 animate-spin text-accent" />
                    <p className="text-sm text-ink-2">Composing research note…</p>
                    <p className="text-xs text-ink-3">Pulling metrics, risk factors and governance state.</p>
                  </div>
                ) : (
                  <div className="max-w-64">
                    <FileText className="mx-auto mb-3 h-6 w-6 text-ink-3" />
                    <p className="text-sm text-ink-2">Configure a report on the left and generate.</p>
                    <p className="mt-1 text-xs text-ink-3">
                      Exports as Markdown, or print for a clean PDF via the browser dialog.
                    </p>
                  </div>
                )}
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
