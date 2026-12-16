import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Finding, Severity } from "./avenues";
import type { ProfileSnapshot } from "./api";
import { scoreProfile } from "./scan-engine";

export type AppView = "security" | "one-product" | "plugin" | "github";

export type HistoryEntry = {
  id: string;
  ranAt: number;
  score: number;
  grade: string;
  openCritical: number;
  openHigh: number;
  findingIds: string[];
  findings: Finding[];
};

export type FindingDelta = {
  newIds: string[];
  fixedIds: string[];
  regressedIds: string[];
  unchangedIds: string[];
};

type SecurityStore = {
  view: AppView;
  setView: (v: AppView) => void;
  findings: Finding[];
  setFindings: (f: Finding[]) => void;
  updateFindingStatus: (id: string, status: Finding["status"]) => void;
  cycleFindingStatus: (id: string) => void;
  history: HistoryEntry[];
  pushHistory: (snapshot: ProfileSnapshot, findings: Finding[]) => void;
  clearHistory: () => void;
  compareToPrevious: () => FindingDelta | null;
  selectedFindingId: string | null;
  setSelectedFindingId: (id: string | null) => void;
  paletteOpen: boolean;
  setPaletteOpen: (open: boolean) => void;
};

const STATUS_CYCLE: Finding["status"][] = ["open", "mitigated", "accepted"];

export const useSecurityStore = create<SecurityStore>()(
  persist(
    (set, get) => ({
      view: "security",
      setView: (view) => set({ view }),
      findings: [],
      setFindings: (findings) => set({ findings }),
      updateFindingStatus: (id, status) =>
        set((s) => ({
          findings: s.findings.map((f) => (f.id === id ? { ...f, status } : f)),
        })),
      cycleFindingStatus: (id) =>
        set((s) => ({
          findings: s.findings.map((f) => {
            if (f.id !== id) return f;
            const i = STATUS_CYCLE.indexOf(f.status);
            return { ...f, status: STATUS_CYCLE[(i + 1) % STATUS_CYCLE.length] };
          }),
        })),
      history: [],
      pushHistory: (snapshot, findings) => {
        const scored = scoreProfile(findings);
        const entry: HistoryEntry = {
          id: `run-${snapshot.ranAt}`,
          ranAt: snapshot.ranAt,
          score: scored.score,
          grade: scored.grade,
          openCritical: scored.openCritical,
          openHigh: scored.openHigh,
          findingIds: findings.map((f) => f.id),
          findings: findings.map((f) => ({ ...f })),
        };
        set((s) => ({
          history: [entry, ...s.history].slice(0, 12),
        }));
      },
      clearHistory: () => set({ history: [] }),
      compareToPrevious: () => {
        const { history, findings } = get();
        if (history.length < 1) return null;
        // history[0] is latest after push; compare current open set to previous run
        const prev = history[1] ?? history[0];
        if (!prev) return null;
        const prevOpen = new Set(
          prev.findings.filter((f) => f.status === "open").map((f) => f.id),
        );
        const currOpen = new Set(
          findings.filter((f) => f.status === "open").map((f) => f.id),
        );
        const all = new Set([...prevOpen, ...currOpen]);
        const newIds: string[] = [];
        const fixedIds: string[] = [];
        const regressedIds: string[] = [];
        const unchangedIds: string[] = [];
        for (const id of all) {
          const was = prevOpen.has(id);
          const now = currOpen.has(id);
          if (!was && now) newIds.push(id);
          else if (was && !now) fixedIds.push(id);
          else if (was && now) unchangedIds.push(id);
          else regressedIds.push(id);
        }
        return { newIds, fixedIds, regressedIds, unchangedIds };
      },
      selectedFindingId: null,
      setSelectedFindingId: (selectedFindingId) => set({ selectedFindingId }),
      paletteOpen: false,
      setPaletteOpen: (paletteOpen) => set({ paletteOpen }),
    }),
    {
      name: "scc-advanced-v1",
      partialize: (s) => ({
        history: s.history,
        view: s.view,
      }),
    },
  ),
);

export function severityHistogram(findings: Finding[]): { severity: Severity; count: number }[] {
  const order: Severity[] = ["critical", "high", "medium", "low", "info"];
  return order.map((severity) => ({
    severity,
    count: findings.filter((f) => f.severity === severity && f.status === "open").length,
  }));
}
