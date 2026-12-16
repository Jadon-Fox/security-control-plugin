import { cn } from "@/lib/utils";
import type { Severity } from "@scc/model.ts";

const sevClass: Record<Severity, string> = {
  critical: "bg-[var(--color-critical)]/15 text-[var(--color-critical)] border-[var(--color-critical)]/30",
  high: "bg-[var(--color-high)]/15 text-[var(--color-high)] border-[var(--color-high)]/30",
  medium: "bg-[var(--color-medium)]/15 text-[var(--color-medium)] border-[var(--color-medium)]/30",
  low: "bg-[var(--color-low)]/15 text-[var(--color-low)] border-[var(--color-low)]/30",
  info: "bg-[var(--color-info)]/10 text-[var(--color-muted)] border-[var(--color-border-strong)]",
};

export function SeverityBadge({ severity }: { severity: Severity }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider",
        sevClass[severity],
      )}
    >
      {severity}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    open: "text-[var(--color-high)] border-[var(--color-high)]/30 bg-[var(--color-high)]/10",
    false_positive: "text-[var(--color-ok)] border-[var(--color-ok)]/30 bg-[var(--color-ok)]/10",
    skipped: "text-[var(--color-medium)] border-[var(--color-medium)]/30 bg-[var(--color-medium)]/10",
    accepted: "text-[var(--color-muted)] border-[var(--color-border-strong)] bg-[var(--color-elevated)]",
    running: "text-[var(--color-scan)] border-[var(--color-scan)]/30 bg-[var(--color-scan)]/10",
    done: "text-[var(--color-ok)] border-[var(--color-ok)]/30 bg-[var(--color-ok)]/10",
    idle: "text-[var(--color-subtle)] border-[var(--color-border)] bg-transparent",
    queued: "text-[var(--color-medium)] border-[var(--color-medium)]/30 bg-[var(--color-medium)]/10",
    error: "text-[var(--color-critical)] border-[var(--color-critical)]/30 bg-[var(--color-critical)]/10",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider",
        map[status] ?? map.idle,
      )}
    >
      {status}
    </span>
  );
}
