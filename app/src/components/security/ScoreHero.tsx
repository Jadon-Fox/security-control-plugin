import type { Summary } from "@scc/summary.ts";
import { cn } from "@/lib/utils";
import { AlertTriangle, Shield } from "lucide-react";

type Props = { summary: Summary | null; running: boolean; startedAt?: string };

export function ScoreHero({ summary, running, startedAt }: Props) {
  const grade = summary?.grade ?? "—";
  const good = grade === "A" || grade === "B";
  return (
    <div className="relative overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 sm:p-6">
      <div className="pointer-events-none absolute inset-0 grid-scan opacity-40" />
      <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-[var(--color-subtle)]">
            <Shield className="h-3.5 w-3.5 text-[var(--color-accent)]" />
            Security profile
          </div>
          <h1 className="max-w-xl text-2xl font-semibold tracking-tight text-[var(--color-fg)] sm:text-3xl">
            What the scanner found, and what it did not look at
          </h1>
          <p className="max-w-lg text-sm leading-relaxed text-[var(--color-muted)]">
            Results come from the <span className="font-mono">scc</span> scanner. A skipped check is shown as skipped, not as clean.
            {startedAt ? ` Scan from ${new Date(startedAt).toLocaleString()}.` : ""}
          </p>
          {summary?.lowCoverage ? (
            <div className="flex max-w-lg items-start gap-2 rounded-[var(--radius-md)] border border-[var(--color-medium)]/40 bg-[var(--color-medium)]/10 px-3 py-2 text-[12px] text-[var(--color-medium)]">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              Low coverage: the score reflects only the checks that ran. It is not a clean bill of health.
            </div>
          ) : null}
        </div>
        <div className="flex items-stretch gap-3">
          <Stat label="Grade" value={running ? "—" : grade} tone={good ? "ok" : grade === "C" ? "mid" : "bad"} />
          <Stat label="Score" value={running || !summary ? "…" : String(summary.score)} />
          <div className="hidden min-w-[130px] flex-col justify-center gap-1 rounded-[var(--radius-lg)] border border-[var(--color-border-strong)] bg-[var(--color-bg)] px-4 py-3 sm:flex">
            <Line k="coverage" v={summary ? `${Math.round(summary.coverage * 100)}%` : "—"} />
            <Line k="checks run" v={summary ? `${summary.checks.ran}/${summary.checks.total}` : "—"} />
            <Line k="skipped" v={summary ? String(summary.checks.skipped) : "—"} />
            <Line k="errored" v={summary ? String(summary.checks.error) : "—"} />
          </div>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: "ok" | "mid" | "bad" }) {
  return (
    <div className="min-w-[100px] rounded-[var(--radius-lg)] border border-[var(--color-border-strong)] bg-[var(--color-bg)] px-4 py-3 text-center">
      <div className="text-[10px] uppercase tracking-wider text-[var(--color-subtle)]">{label}</div>
      <div
        className={cn(
          "mt-1 font-mono text-4xl font-semibold tabular",
          tone === "ok" && "text-[var(--color-ok)]",
          tone === "mid" && "text-[var(--color-medium)]",
          tone === "bad" && "text-[var(--color-high)]",
          !tone && "text-[var(--color-fg)]",
        )}
      >
        {value}
      </div>
    </div>
  );
}

function Line({ k, v }: { k: string; v: string }) {
  return (
    <div className="font-mono text-[11px] text-[var(--color-muted)]">
      {k} <span className="tabular text-[var(--color-fg)]">{v}</span>
    </div>
  );
}
