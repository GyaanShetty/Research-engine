"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

/** User workspace state: watchlists, bookmarks, saved prompts, settings. */

export interface SavedReport {
  id: string;
  title: string;
  kind: string;
  createdAt: number;
  markdown: string;
}

interface PreferencesState {
  watchlist: string[]; // token slugs
  protocolWatchlist: string[]; // protocol slugs
  bookmarkedPapers: string[];
  savedPrompts: string[];
  savedReports: SavedReport[];
  sidebarCollapsed: boolean;
  notificationsEnabled: boolean;

  toggleWatch: (slug: string) => void;
  toggleProtocolWatch: (slug: string) => void;
  togglePaperBookmark: (id: string) => void;
  addSavedPrompt: (prompt: string) => void;
  removeSavedPrompt: (prompt: string) => void;
  saveReport: (report: SavedReport) => void;
  deleteReport: (id: string) => void;
  setSidebarCollapsed: (v: boolean) => void;
  setNotificationsEnabled: (v: boolean) => void;
}

const toggle = (list: string[], item: string) =>
  list.includes(item) ? list.filter((x) => x !== item) : [...list, item];

export const usePreferences = create<PreferencesState>()(
  persist(
    (set) => ({
      watchlist: ["hype", "pendle", "aave"],
      protocolWatchlist: ["aave", "morpho", "hyperliquid"],
      bookmarkedPapers: [],
      savedPrompts: [],
      savedReports: [],
      sidebarCollapsed: false,
      notificationsEnabled: true,

      toggleWatch: (slug) => set((s) => ({ watchlist: toggle(s.watchlist, slug) })),
      toggleProtocolWatch: (slug) =>
        set((s) => ({ protocolWatchlist: toggle(s.protocolWatchlist, slug) })),
      togglePaperBookmark: (id) =>
        set((s) => ({ bookmarkedPapers: toggle(s.bookmarkedPapers, id) })),
      addSavedPrompt: (prompt) =>
        set((s) => ({
          savedPrompts: s.savedPrompts.includes(prompt)
            ? s.savedPrompts
            : [...s.savedPrompts, prompt],
        })),
      removeSavedPrompt: (prompt) =>
        set((s) => ({ savedPrompts: s.savedPrompts.filter((p) => p !== prompt) })),
      saveReport: (report) => set((s) => ({ savedReports: [report, ...s.savedReports] })),
      deleteReport: (id) =>
        set((s) => ({ savedReports: s.savedReports.filter((r) => r.id !== id) })),
      setSidebarCollapsed: (v) => set({ sidebarCollapsed: v }),
      setNotificationsEnabled: (v) => set({ notificationsEnabled: v }),
    }),
    { name: "sentinel-preferences" },
  ),
);
