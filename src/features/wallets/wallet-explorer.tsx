"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, Bot, Search, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { SAMPLE_WALLETS, PROTOCOLS } from "@/data/seed";
import { changeColor, fmtApy, fmtUsd } from "@/lib/format";
import { cn, truncateAddress } from "@/lib/utils";
import { analyzeWallet, isValidAddress, personalitySummary } from "./wallet-engine";
import type { WalletProfile } from "@/types/domain";
import { SERIES } from "@/components/charts/palette";

export function WalletExplorer() {
  const params = useSearchParams();
  const [input, setInput] = useState("");
  const [address, setAddress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const q = params.get("address");
    if (q && isValidAddress(q)) setAddress(q);
  }, [params]);

  const profile = useMemo<WalletProfile | null>(
    () => (address ? analyzeWallet(address) : null),
    [address],
  );

  const submit = (value: string) => {
    const addr = value.trim();
    if (!isValidAddress(addr)) {
      setError("That doesn't look like an EVM address (expected 0x + 40 hex chars).");
      return;
    }
    setError(null);
    setLoading(true);
    // Brief synthetic latency so the skeleton state is visible & the
    // transition reads as an analysis step.
    setTimeout(() => {
      setAddress(addr);
      setLoading(false);
    }, 450);
  };

  return (
    <div className="space-y-5">
      <Card className="p-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit(input);
          }}
          className="flex gap-2"
        >
          <div className="glass flex h-11 flex-1 items-center gap-2.5 rounded-xl px-3.5">
            <Search className="h-4 w-4 shrink-0 text-ink-3" />
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="0x… wallet address"
              spellCheck={false}
              className="w-full bg-transparent font-mono text-sm outline-none placeholder:font-sans placeholder:text-ink-3"
            />
          </div>
          <Button type="submit" variant="primary" size="lg" disabled={loading}>
            {loading ? "Analyzing…" : "Analyze"} <ArrowRight className="h-4 w-4" />
          </Button>
        </form>
        {error && <p className="mt-2 text-xs text-critical">{error}</p>}
        {!address && (
          <div className="mt-3 flex items-center gap-2 text-xs text-ink-3">
            <span>Try a sample:</span>
            {SAMPLE_WALLETS.map((w) => (
              <button
                key={w.address}
                onClick={() => {
                  setInput(w.address);
                  submit(w.address);
                }}
                className="cursor-pointer font-mono text-accent hover:underline"
              >
                {truncateAddress(w.address)}
              </button>
            ))}
          </div>
        )}
      </Card>

      <AnimatePresence mode="wait">
        {profile && !loading && (
          <motion.div
            key={profile.address}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-5"
          >
            {/* AI personality */}
            <Card className="border-accent/20 bg-accent-soft/30">
              <div className="flex gap-3">
                <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-accent-soft">
                  <Sparkles className="h-4 w-4 text-accent" />
                </span>
                <div>
                  <div className="mb-1 flex flex-wrap items-center gap-2">
                    <p className="font-mono text-xs text-ink-3">{profile.address}</p>
                    {profile.labels.map((l) => (
                      <Badge key={l} tone="accent">{l}</Badge>
                    ))}
                  </div>
                  <p className="text-sm leading-relaxed text-ink">{personalitySummary(profile)}</p>
                </div>
              </div>
            </Card>

            {/* Headline stats */}
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
              <Stat label="Net worth" value={fmtUsd(profile.netWorthUsd)} />
              <Stat
                label="Realized PnL 90d"
                value={fmtUsd(profile.realizedPnl90dUsd)}
                valueClass={changeColor(profile.realizedPnl90dUsd)}
              />
              <Stat label="Avg yield" value={fmtApy(profile.avgYieldApy)} />
              <Stat label="Stable exposure" value={`${(profile.stableExposurePct * 100).toFixed(0)}%`} />
              <Stat label="Tx count 90d" value={String(profile.txCount90d)} />
              <Stat label="NFTs" value={String(profile.nftCount)} />
            </div>

            <div className="grid gap-5 lg:grid-cols-2">
              {/* Assets */}
              <Card>
                <CardHeader title="Assets" subtitle={`First seen on-chain ${profile.firstSeen}`} />
                <div className="space-y-1">
                  {profile.assets.map((a) => {
                    const share = a.valueUsd / profile.netWorthUsd;
                    return (
                      <div key={a.symbol} className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-white/[0.03]">
                        <span className="w-16 text-sm font-medium">{a.symbol}</span>
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${Math.min(share * 100, 100)}%` }}
                            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                            className="h-full rounded-full bg-series-1"
                          />
                        </div>
                        <span className="tabular w-24 text-right text-sm">{fmtUsd(a.valueUsd)}</span>
                        <span className="tabular w-12 text-right text-xs text-ink-3">
                          {(share * 100).toFixed(0)}%
                        </span>
                      </div>
                    );
                  })}
                </div>
              </Card>

              {/* Chains + bridges */}
              <Card>
                <CardHeader title="Chain footprint" subtitle="Value distribution & bridge history (90d)" />
                <div className="mb-4 flex h-3 w-full gap-0.5 overflow-hidden rounded-full">
                  {profile.chains.map((c, i) => (
                    <div
                      key={c.chain}
                      className="h-full rounded-sm"
                      style={{
                        width: `${(c.shareUsd / profile.netWorthUsd) * 100}%`,
                        background: SERIES[i % SERIES.length],
                      }}
                      title={`${c.chain}: ${fmtUsd(c.shareUsd)}`}
                    />
                  ))}
                </div>
                <div className="space-y-1.5">
                  {profile.chains.map((c, i) => (
                    <div key={c.chain} className="flex items-center gap-2 text-sm">
                      <span className="h-2 w-2 rounded-full" style={{ background: SERIES[i % SERIES.length] }} />
                      <span className="flex-1 text-ink-2">{c.chain}</span>
                      <span className="tabular">{fmtUsd(c.shareUsd)}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-4 border-t border-line pt-3">
                  <p className="mb-2 text-[11px] font-medium tracking-widest text-ink-3 uppercase">Bridge routes</p>
                  {profile.bridgeEvents90d.length ? (
                    profile.bridgeEvents90d.map((b, i) => (
                      <div key={i} className="flex items-center gap-2 py-1 text-sm text-ink-2">
                        <span>{b.from}</span>
                        <ArrowRight className="h-3 w-3 text-ink-3" />
                        <span className="flex-1">{b.to}</span>
                        <span className="tabular text-xs text-ink-3">×{b.count}</span>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-ink-3">No bridge activity in the last 90 days.</p>
                  )}
                </div>
              </Card>
            </div>

            {/* Protocol usage */}
            <Card>
              <CardHeader title="Protocol usage" subtitle="Open positions detected across tracked protocols" />
              {profile.protocolUsage.length ? (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {profile.protocolUsage.map((u) => {
                    const p = PROTOCOLS.find((x) => x.slug === u.protocolSlug);
                    return (
                      <Link
                        key={u.protocolSlug + u.kind}
                        href={`/protocols/${u.protocolSlug}`}
                        className="glass glass-hover rounded-xl p-3.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium">{p?.name ?? u.protocolSlug}</span>
                          <span className="tabular text-sm">{fmtUsd(u.positionUsd)}</span>
                        </div>
                        <p className="mt-1 text-xs text-ink-3">{u.kind}</p>
                      </Link>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-ink-3">No DeFi positions detected — pure holder wallet.</p>
              )}
              <div className="mt-4 flex items-center gap-2 border-t border-line pt-3 text-xs text-ink-3">
                <Bot className="h-3.5 w-3.5" />
                <Link
                  href={`/ai?q=${encodeURIComponent(`What can you infer about wallet ${profile.address}? It holds ${profile.assets.map((a) => a.symbol).join(", ")} with labels ${profile.labels.join(", ")}.`)}`}
                  className="text-accent hover:underline"
                >
                  Ask Sentinel to interrogate this wallet →
                </Link>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {loading && (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="skeleton h-20 rounded-card" />
          ))}
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, valueClass }: { label: string; value: string; valueClass?: string }) {
  return (
    <Card className="p-4">
      <p className="text-[11px] font-medium tracking-wide text-ink-3 uppercase">{label}</p>
      <p className={cn("tabular mt-1 text-lg font-semibold", valueClass)}>{value}</p>
    </Card>
  );
}
