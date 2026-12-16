import { create } from "zustand";
import type { Severity } from "@scc/model.ts";

export type AppView = "security" | "install";

/** UI-only state. Findings, scans and triage live on the server. */
type UiStore = {
  view: AppView;
  setView: (v: AppView) => void;
  selected: string | null;
  setSelected: (fingerprint: string | null) => void;
  avenue: string | null;
  setAvenue: (code: string | null) => void;
  severity: Severity | "all";
  setSeverity: (s: Severity | "all") => void;
  showTriaged: boolean;
  setShowTriaged: (v: boolean) => void;
  paletteOpen: boolean;
  setPaletteOpen: (open: boolean) => void;
};

export const useUiStore = create<UiStore>()((set) => ({
  view: "security",
  setView: (view) => set({ view }),
  selected: null,
  setSelected: (selected) => set({ selected }),
  avenue: null,
  setAvenue: (avenue) => set({ avenue }),
  severity: "all",
  setSeverity: (severity) => set({ severity }),
  showTriaged: false,
  setShowTriaged: (showTriaged) => set({ showTriaged }),
  paletteOpen: false,
  setPaletteOpen: (paletteOpen) => set({ paletteOpen }),
}));
