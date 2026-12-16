import type { HistoryEntry } from "@/lib/security/store";
import { Button } from "@/components/ui/button";
import { Trash2 } from "lucide-react";

type Props = {
  history: HistoryEntry[];
  onClear: () => void;
  delta?: {
    newIds: string[];
    fixedIds: string[];
    regressedIds: string[];
    unchangedIds: string[];
  } | null;
};

export function ScanHistory({ history, onClear, delta }: Props) {
  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-medium">Scan history</h2>
        {history.length > 0 ? (
          <Button type="button" variant="ghost" size="sm" onClick={onClear}>
            <Trash2 className="h-3.5 w-3.5" />
            Clear
          </Button>
        ) : null}
      </div>

      {delta ? (
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <DeltaChip label="new open" n={delta.newIds.length} tone="high" />
          <DeltaChip label="fixed" n={delta.fixedIds.length} tone="ok" />
          <DeltaChip label="still open" n={delta.unchangedIds.length} tone="muted" />
          <DeltaChip label="regressed" n={delta.regressedIds.length} tone="crit" />
        </div>
      ) : null}

      {history.length === 0 ? (
        <p className="mt-3 text-sm text-[var(--color-muted)]">
          Completed runs land here (persisted in this browser). Diff compares open findings.
        </p>
      ) : (
        <ul className="mt-3 max-h-48 space-y-1.5 overflow-y-auto scrollbar-thin">
          {history.map((h, i) => (
            <li
              key={h.id}
              className="flex items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-[var(--color-border)]/80 bg-[var(--color-bg)] px-2.5 py-2 font-mono text-[11px]"
            >
              <span className="text-[var(--color-muted)]">
                {i === 0 ? "latest · " : ""}
                {new Date(h.ranAt).toLocaleString()}
              </span>
              <span className="tabular text-[var(--color-fg)]">
                {h.grade} {h.score}
                <span className="ml-2 text-[var(--color-critical)]">C{h.openCritical}</span>
                <span className="ml-1 text-[var(--color-high)]">H{h.openHigh}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function DeltaChip({
  label,
  n,
  tone,
}: {
  label: string;
  n: number;
  tone: "high" | "ok" | "muted" | "crit";
}) {
  const toneClass =
    tone === "ok"
      ? "text-[var(--color-ok)]"
      : tone === "high"
        ? "text-[var(--color-high)]"
        : tone === "crit"
          ? "text-[var(--color-critical)]"
          : "text-[var(--color-muted)]";
  return (
    <div className="rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-bg)] px-2 py-1.5 text-center">
      <div className={`font-mono text-lg tabular ${toneClass}`}>{n}</div>
      <div className="text-[10px] uppercase tracking-wider text-[var(--color-subtle)]">{label}</div>
    </div>
  );
}
