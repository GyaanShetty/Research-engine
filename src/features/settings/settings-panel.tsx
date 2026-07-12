"use client";

import { useState } from "react";
import { Bookmark, Check, KeyRound, Minus, Star, Terminal, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { PAPERS, PROTOCOLS, TOKENS } from "@/data/seed";
import { usePreferences } from "@/stores/preferences";
import { cn } from "@/lib/utils";

interface Integrations {
  anthropic: boolean;
  openai: boolean;
  clerk: boolean;
  supabase: boolean;
  coingecko: boolean;
  github: boolean;
}

export function SettingsPanel({ integrations }: { integrations: Integrations }) {
  const prefs = usePreferences();
  const [prompt, setPrompt] = useState("");

  const rows: { key: keyof Integrations; label: string; detail: string }[] = [
    { key: "anthropic", label: "Anthropic (Claude)", detail: "Primary AI analyst — streaming answers & report refinement" },
    { key: "openai", label: "OpenAI", detail: "Fallback AI provider" },
    { key: "clerk", label: "Clerk", detail: "Authentication & role-based access" },
    { key: "supabase", label: "Supabase", detail: "Cross-device persistence for reports & watchlists" },
    { key: "coingecko", label: "CoinGecko", detail: "Price enrichment (optional)" },
    { key: "github", label: "GitHub token", detail: "Higher rate limits for live repo stats" },
  ];

  return (
    <div className="space-y-5">
      {/* Theme */}
      <Card>
        <CardHeader title="Appearance" subtitle="Sentinel ships a single obsessively-tuned theme" />
        <div className="flex items-center gap-3">
          <div className="glass flex items-center gap-2.5 rounded-xl border-accent/30 px-4 py-3">
            <Terminal className="h-4 w-4 text-accent" />
            <div>
              <p className="text-sm font-medium">Terminal Dark</p>
              <p className="text-[11px] text-ink-3">Pure black · glass surfaces · validated chart palette</p>
            </div>
            <Check className="ml-3 h-4 w-4 text-accent" />
          </div>
        </div>
      </Card>

      {/* API keys / integrations */}
      <Card>
        <CardHeader
          title="Integrations"
          subtitle="Configured via environment variables (.env.local) — never stored in the browser"
        />
        <div className="space-y-2">
          {rows.map((r) => (
            <div key={r.key} className="flex items-center gap-3 rounded-lg border border-line p-3">
              <KeyRound className={cn("h-4 w-4 shrink-0", integrations[r.key] ? "text-good" : "text-ink-3")} />
              <div className="flex-1">
                <p className="text-sm font-medium">{r.label}</p>
                <p className="text-[11px] text-ink-3">{r.detail}</p>
              </div>
              <Badge tone={integrations[r.key] ? "good" : "neutral"}>
                {integrations[r.key] ? "connected" : "not configured"}
              </Badge>
            </div>
          ))}
        </div>
        <p className="mt-3 text-[11px] leading-relaxed text-ink-3">
          Without any AI key, the analyst runs in deterministic offline mode. Without Supabase,
          watchlists and reports persist locally. Copy <code className="rounded bg-white/[0.06] px-1 font-mono">.env.example</code>{" "}
          to <code className="rounded bg-white/[0.06] px-1 font-mono">.env.local</code> to enable providers.
        </p>
      </Card>

      {/* Notifications */}
      <Card>
        <CardHeader title="Notifications" />
        <label className="flex cursor-pointer items-center gap-3">
          <button
            role="switch"
            aria-checked={prefs.notificationsEnabled}
            onClick={() => prefs.setNotificationsEnabled(!prefs.notificationsEnabled)}
            className={cn(
              "ring-focus relative h-5.5 w-10 cursor-pointer rounded-full transition-colors",
              prefs.notificationsEnabled ? "bg-accent" : "bg-white/[0.1]",
            )}
          >
            <span
              className={cn(
                "absolute top-0.5 h-4.5 w-4.5 rounded-full bg-white transition-all",
                prefs.notificationsEnabled ? "left-5" : "left-0.5",
              )}
            />
          </button>
          <span className="text-sm">Governance & whale alerts in the top bar</span>
        </label>
      </Card>

      {/* Watchlists */}
      <Card>
        <CardHeader title="Watchlists" subtitle="Starred assets & protocols (synced to Portfolio)" />
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <p className="mb-2 text-[11px] font-medium tracking-widest text-ink-3 uppercase">Tokens</p>
            <div className="flex flex-wrap gap-1.5">
              {TOKENS.map((t) => {
                const active = prefs.watchlist.includes(t.slug);
                return (
                  <button
                    key={t.slug}
                    onClick={() => prefs.toggleWatch(t.slug)}
                    className={cn(
                      "ring-focus flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors",
                      active ? "border-warning/40 bg-warning/10 text-warning" : "border-line text-ink-3 hover:text-ink",
                    )}
                  >
                    <Star className={cn("h-3 w-3", active && "fill-warning")} /> {t.symbol}
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <p className="mb-2 text-[11px] font-medium tracking-widest text-ink-3 uppercase">Protocols</p>
            <div className="flex flex-wrap gap-1.5">
              {PROTOCOLS.map((p) => {
                const active = prefs.protocolWatchlist.includes(p.slug);
                return (
                  <button
                    key={p.slug}
                    onClick={() => prefs.toggleProtocolWatch(p.slug)}
                    className={cn(
                      "ring-focus flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors",
                      active ? "border-warning/40 bg-warning/10 text-warning" : "border-line text-ink-3 hover:text-ink",
                    )}
                  >
                    <Star className={cn("h-3 w-3", active && "fill-warning")} /> {p.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </Card>

      {/* Saved prompts & bookmarks */}
      <div className="grid gap-5 md:grid-cols-2">
        <Card>
          <CardHeader title="Saved prompts" subtitle="Pinned to the AI chat launcher" />
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (prompt.trim()) {
                prefs.addSavedPrompt(prompt.trim());
                setPrompt("");
              }
            }}
            className="mb-3 flex gap-2"
          >
            <input
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g. Weekly Morpho vault review…"
              className="glass h-9 flex-1 rounded-lg px-3 text-sm outline-none placeholder:text-ink-3"
            />
            <Button type="submit" size="md" variant="secondary">
              Add
            </Button>
          </form>
          <div className="space-y-1.5">
            {prefs.savedPrompts.length === 0 && (
              <p className="text-xs text-ink-3">No saved prompts yet — bookmark one from any chat message.</p>
            )}
            {prefs.savedPrompts.map((p) => (
              <div key={p} className="group flex items-center gap-2 rounded-lg border border-line px-3 py-2">
                <span className="flex-1 truncate text-xs">{p}</span>
                <button
                  onClick={() => prefs.removeSavedPrompt(p)}
                  className="cursor-pointer opacity-0 transition-opacity group-hover:opacity-100"
                  aria-label="Remove prompt"
                >
                  <Minus className="h-3.5 w-3.5 text-ink-3 hover:text-critical" />
                </button>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader title="Bookmarked papers" />
          <div className="space-y-1.5">
            {prefs.bookmarkedPapers.length === 0 && (
              <p className="text-xs text-ink-3">Bookmark papers from the library to pin them here.</p>
            )}
            {prefs.bookmarkedPapers.map((id) => {
              const paper = PAPERS.find((x) => x.id === id);
              return paper ? (
                <div key={id} className="group flex items-center gap-2 rounded-lg border border-line px-3 py-2">
                  <Bookmark className="h-3.5 w-3.5 shrink-0 fill-accent text-accent" />
                  <span className="flex-1 truncate text-xs">{paper.title}</span>
                  <button
                    onClick={() => prefs.togglePaperBookmark(id)}
                    className="cursor-pointer opacity-0 transition-opacity group-hover:opacity-100"
                    aria-label="Remove bookmark"
                  >
                    <Trash2 className="h-3.5 w-3.5 text-ink-3 hover:text-critical" />
                  </button>
                </div>
              ) : null;
            })}
          </div>
        </Card>
      </div>
    </div>
  );
}
