"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Command } from "cmdk";
import { AnimatePresence, motion } from "framer-motion";
import { Bot, Boxes, Coins, FileText, Library, Search, ShieldCheck, Wallet } from "lucide-react";
import { PAPERS, PROPOSALS, PROTOCOLS, TOKENS } from "@/data/seed";
import { NAV_ITEMS } from "./nav-items";
import { fmtUsdFull } from "@/lib/format";

/**
 * Universal search / command palette (⌘K).
 * Searches pages, protocols, tokens, proposals, papers, and detects raw
 * wallet addresses for direct lookup.
 */
export function CommandPalette({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  const isAddress = useMemo(() => /^0x[a-fA-F0-9]{6,}$/.test(query.trim()), [query]);

  const go = (href: string) => {
    onOpenChange(false);
    router.push(href);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 pt-[14vh] backdrop-blur-sm"
          onClick={() => onOpenChange(false)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <Command
              label="Universal search"
              shouldFilter={!isAddress}
              className="glass overflow-hidden rounded-2xl shadow-2xl shadow-black/60"
            >
              <div className="flex items-center gap-2.5 border-b border-line px-4">
                <Search className="h-4 w-4 shrink-0 text-ink-3" />
                <Command.Input
                  value={query}
                  onValueChange={setQuery}
                  placeholder="Search protocols, tokens, wallets, proposals, papers…"
                  className="h-12 w-full bg-transparent text-sm text-ink outline-none placeholder:text-ink-3"
                  autoFocus
                />
                <kbd className="rounded border border-line px-1.5 py-0.5 text-[10px] text-ink-3">esc</kbd>
              </div>

              <Command.List className="max-h-[46vh] overflow-y-auto p-2">
                <Command.Empty className="px-3 py-8 text-center text-sm text-ink-3">
                  No results. Try a protocol, ticker, or 0x address.
                </Command.Empty>

                {isAddress && (
                  <Command.Group heading="Wallet" className="cmdk-group">
                    <Item onSelect={() => go(`/wallets?address=${query.trim()}`)}>
                      <Wallet className="h-4 w-4 text-accent" />
                      <span>
                        Analyze wallet <span className="font-mono text-xs">{query.trim()}</span>
                      </span>
                    </Item>
                  </Command.Group>
                )}

                <Group heading="Navigate">
                  {NAV_ITEMS.map((n) => (
                    <Item key={n.href} value={`goto ${n.label}`} onSelect={() => go(n.href)}>
                      <n.icon className="h-4 w-4 text-ink-3" />
                      <span>{n.label}</span>
                    </Item>
                  ))}
                </Group>

                <Group heading="Protocols">
                  {PROTOCOLS.map((p) => (
                    <Item
                      key={p.slug}
                      value={`${p.name} ${p.slug} protocol ${p.category}`}
                      onSelect={() => go(`/protocols/${p.slug}`)}
                    >
                      <Boxes className="h-4 w-4 text-series-1" />
                      <span className="flex-1">{p.name}</span>
                      <span className="text-xs text-ink-3">{p.category}</span>
                    </Item>
                  ))}
                </Group>

                <Group heading="Tokens">
                  {TOKENS.map((t) => (
                    <Item
                      key={t.slug}
                      value={`${t.symbol} ${t.name} token`}
                      onSelect={() => go(`/tokens/${t.slug}`)}
                    >
                      <Coins className="h-4 w-4 text-series-3" />
                      <span className="flex-1">
                        {t.symbol} <span className="text-ink-3">· {t.name}</span>
                      </span>
                      <span className="tabular text-xs text-ink-2">{fmtUsdFull(t.priceUsd)}</span>
                    </Item>
                  ))}
                </Group>

                <Group heading="Governance">
                  {PROPOSALS.slice(0, 5).map((g) => (
                    <Item
                      key={g.id}
                      value={`${g.title} governance proposal`}
                      onSelect={() => go(`/governance`)}
                    >
                      <ShieldCheck className="h-4 w-4 text-series-2" />
                      <span className="truncate">{g.title}</span>
                    </Item>
                  ))}
                </Group>

                <Group heading="Papers">
                  {PAPERS.slice(0, 5).map((p) => (
                    <Item
                      key={p.id}
                      value={`${p.title} paper research`}
                      onSelect={() => go(`/papers`)}
                    >
                      <Library className="h-4 w-4 text-series-4" />
                      <span className="truncate">{p.title}</span>
                    </Item>
                  ))}
                </Group>

                <Group heading="AI">
                  <Item
                    value={`ask ai ${query}`}
                    onSelect={() => go(`/ai?q=${encodeURIComponent(query || "")}`)}
                  >
                    <Bot className="h-4 w-4 text-accent" />
                    <span>Ask Sentinel AI{query ? `: “${query}”` : ""}</span>
                  </Item>
                  <Item value="generate report" onSelect={() => go("/reports?new=1")}>
                    <FileText className="h-4 w-4 text-ink-3" />
                    <span>Generate a report…</span>
                  </Item>
                </Group>
              </Command.List>
            </Command>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Group({ heading, children }: { heading: string; children: React.ReactNode }) {
  return (
    <Command.Group
      heading={heading}
      className="mb-1 [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:tracking-widest [&_[cmdk-group-heading]]:text-ink-3 [&_[cmdk-group-heading]]:uppercase"
    >
      {children}
    </Command.Group>
  );
}

function Item({
  children,
  onSelect,
  value,
}: {
  children: React.ReactNode;
  onSelect: () => void;
  value?: string;
}) {
  return (
    <Command.Item
      value={value}
      onSelect={onSelect}
      className="flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink-2 data-[selected=true]:bg-white/[0.06] data-[selected=true]:text-ink"
    >
      {children}
    </Command.Item>
  );
}
