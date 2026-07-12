"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, Bot, Search, User } from "lucide-react";
import { CommandPalette } from "./command-palette";
import { NAV_ITEMS } from "./nav-items";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";
import { PROPOSALS } from "@/data/seed";

/** Top navbar: universal search trigger, notifications, AI chat, profile. */
export function Topbar() {
  const router = useRouter();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  // Global keyboard shortcuts: ⌘K palette, ⌘1..9 navigation.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && /^[1-9]$/.test(e.key)) {
        const item = NAV_ITEMS.find((n) => n.shortcut === e.key);
        if (item) {
          e.preventDefault();
          router.push(item.href);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);

  const activeProposals = PROPOSALS.filter((p) => p.status === "active").length;

  return (
    <>
      <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-line bg-canvas/70 px-5 backdrop-blur-xl">
        <button
          onClick={() => setPaletteOpen(true)}
          className="ring-focus glass glass-hover flex h-9 w-full max-w-md cursor-pointer items-center gap-2.5 rounded-lg px-3 text-sm text-ink-3"
        >
          <Search className="h-4 w-4" />
          <span className="flex-1 text-left">Search wallets, tokens, protocols…</span>
          <kbd className="rounded border border-line px-1.5 py-0.5 text-[10px]">⌘K</kbd>
        </button>

        <div className="ml-auto flex items-center gap-1.5">
          <Button variant="ghost" size="icon" aria-label="AI chat" onClick={() => router.push("/ai")}>
            <Bot className="h-4.5 w-4.5" />
          </Button>

          <div className="relative">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Notifications"
              onClick={() => setNotifOpen((v) => !v)}
            >
              <Bell className="h-4.5 w-4.5" />
              {activeProposals > 0 && (
                <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-accent" />
              )}
            </Button>
            <AnimatePresence>
              {notifOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.98 }}
                  transition={{ duration: 0.15 }}
                  className="glass absolute right-0 mt-2 w-80 rounded-xl p-2 shadow-2xl shadow-black/60"
                >
                  <p className="px-2 py-1.5 text-[10px] font-medium tracking-widest text-ink-3 uppercase">
                    Alerts
                  </p>
                  {PROPOSALS.filter((p) => p.status === "active")
                    .slice(0, 4)
                    .map((p) => (
                      <button
                        key={p.id}
                        onClick={() => {
                          setNotifOpen(false);
                          router.push("/governance");
                        }}
                        className="block w-full cursor-pointer rounded-lg px-2 py-2 text-left hover:bg-white/[0.05]"
                      >
                        <p className="line-clamp-1 text-xs text-ink">{p.title}</p>
                        <p className="mt-0.5 text-[11px] text-ink-3">
                          Voting live · ends {new Date(p.endsAt).toLocaleDateString()}
                        </p>
                      </button>
                    ))}
                  <button
                    onClick={() => {
                      setNotifOpen(false);
                      router.push("/governance");
                    }}
                    className="mt-1 w-full cursor-pointer rounded-lg px-2 py-1.5 text-center text-xs text-accent hover:bg-white/[0.05]"
                  >
                    View all governance →
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <ProfileButton />
        </div>
      </header>
      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
    </>
  );
}

function ProfileButton() {
  // Profile affordance. In open (keyless) mode this routes to Settings;
  // when Clerk is configured, Settings hosts the full account controls.
  const router = useRouter();
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label="Profile & settings"
      onClick={() => router.push("/settings")}
    >
      <span className="grid h-6.5 w-6.5 place-items-center rounded-full border border-line bg-white/[0.06]">
        <User className="h-3.5 w-3.5 text-ink-2" />
      </span>
    </Button>
  );
}
