import { AVENUE_NAMES, type AvenueState } from "@/lib/security/view";
import { StatusBadge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Activity, ShieldCheck } from "lucide-react";

type Props = { states: AvenueState[]; active: string | null; onSelect: (code: string | null) => void };

export function AvenueGrid({ states, active, onSelect }: Props) {
  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-5">
      {states.map((s) => {
        const meta = AVENUE_NAMES[s.code];
        const live = s.state === "running";
        return (
          <button
            key={s.code}
            type="button"
            onClick={() => onSelect(active === s.code ? null : s.code)}
            className={cn(
              "flex flex-col gap-2 rounded-[var(--radius-lg)] border bg-[var(--color-surface)] p-3 text-left transition-colors hover:bg-[var(--color-elevated)]",
              active === s.code ? "border-[var(--color-accent)]/50 ring-1 ring-[var(--color-accent)]/30" : "border-[var(--color-border)]",
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-elevated)] text-[var(--color-accent)]">
                  {live ? <Activity className="h-3.5 w-3.5 animate-pulse" /> : <ShieldCheck className="h-3.5 w-3.5" />}
                </span>
                <div>
                  <div className="font-mono text-[11px] text-[var(--color-accent)]">{s.code}</div>
                  <div className="text-sm font-medium leading-tight text-[var(--color-fg)]">{meta.name}</div>
                </div>
              </div>
              <StatusBadge status={s.state} />
            </div>
            <p className="line-clamp-2 text-[11px] leading-snug text-[var(--color-muted)]">{meta.depth}</p>
            <div className="mt-auto flex items-center justify-between font-mono text-[10px] text-[var(--color-subtle)]">
              <span className="tabular">{s.findings} findings</span>
              <span className="tabular">
                {s.ran} ran
                {s.skipped ? ` · ${s.skipped} skipped` : ""}
                {s.errored ? ` · ${s.errored} errored` : ""}
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
}
