"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { PanelLeftClose, PanelLeftOpen, Radar } from "lucide-react";
import { NAV_ITEMS } from "./nav-items";
import { cn } from "@/lib/utils";
import { usePreferences } from "@/stores/preferences";

export function Sidebar() {
  const pathname = usePathname();
  const collapsed = usePreferences((s) => s.sidebarCollapsed);
  const setCollapsed = usePreferences((s) => s.setSidebarCollapsed);

  return (
    <motion.aside
      animate={{ width: collapsed ? 64 : 232 }}
      transition={{ type: "spring", stiffness: 320, damping: 34 }}
      className="sticky top-0 z-30 flex h-screen shrink-0 flex-col border-r border-line bg-canvas/80 backdrop-blur-xl"
    >
      <div className={cn("flex h-14 items-center gap-2.5 border-b border-line px-4", collapsed && "justify-center px-0")}>
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-accent-soft">
          <Radar className="h-4 w-4 text-accent" />
        </span>
        {!collapsed && (
          <span className="text-sm font-semibold tracking-tight">
            Sentinel
            <span className="ml-2 rounded border border-line px-1 py-px text-[9px] font-medium text-ink-3 uppercase">
              Terminal
            </span>
          </span>
        )}
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto p-2">
        {NAV_ITEMS.map((item) => {
          const active =
            item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              title={collapsed ? item.label : undefined}
              className={cn(
                "group relative flex h-9 items-center gap-3 rounded-lg px-2.5 text-[13px] transition-colors",
                active ? "text-ink" : "text-ink-2 hover:bg-white/[0.04] hover:text-ink",
                collapsed && "justify-center px-0",
              )}
            >
              {active && (
                <motion.span
                  layoutId="nav-active"
                  className="absolute inset-0 rounded-lg border border-line-strong bg-white/[0.06]"
                  transition={{ type: "spring", stiffness: 420, damping: 36 }}
                />
              )}
              <item.icon className={cn("relative h-4 w-4 shrink-0", active && "text-accent")} />
              {!collapsed && <span className="relative flex-1 truncate">{item.label}</span>}
              {!collapsed && item.shortcut && (
                <kbd className="relative hidden rounded border border-line px-1 text-[10px] text-ink-3 group-hover:inline">
                  {item.shortcut}
                </kbd>
              )}
            </Link>
          );
        })}
      </nav>

      <button
        onClick={() => setCollapsed(!collapsed)}
        className="ring-focus m-2 flex h-9 cursor-pointer items-center justify-center gap-2 rounded-lg text-ink-3 transition-colors hover:bg-white/[0.04] hover:text-ink"
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
      >
        {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
      </button>
    </motion.aside>
  );
}
