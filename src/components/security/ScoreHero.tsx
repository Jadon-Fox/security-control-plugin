import { cn } from "@/lib/utils";
import { Shield } from "lucide-react";

type Props = {
  score: number;
  grade: string;
  openCritical: number;
  openHigh: number;
  agentsDone: number;
  agentsTotal: number;
  running: boolean;
};

export function ScoreHero({
  score,
  grade,
  openCritical,
  openHigh,
  agentsDone,
  agentsTotal,
  running,
}: Props) {
  return (
    <div className="relative overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 sm:p-6">
      <div className="pointer-events-none absolute inset-0 grid-scan opacity-40" />
      <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-[var(--color-subtle)]">
            <Shield className="h-3.5 w-3.5 text-[var(--color-accent)]" />
            Hyper-advanced security profile
          </div>
          <h1 className="max-w-xl text-2xl font-semibold tracking-tight text-[var(--color-fg)] sm:text-3xl">
            Breadth and depth across ten parallel agents
          </h1>
          <p className="max-w-lg text-sm leading-relaxed text-[var(--color-muted)]">
            Network self-recon, nmap-style port map, secret sweep, OWASP-mapped avenues, and live log
            tail — authorized for this app only. Agents implement the profile; you own the residual risk.
          </p>
        </div>
        <div className="flex items-stretch gap-3">
          <div className="min-w-[100px] rounded-[var(--radius-lg)] border border-[var(--color-border-strong)] bg-[var(--color-bg)] px-4 py-3 text-center">
            <div className="text-[10px] uppercase tracking-wider text-[var(--color-subtle)]">Grade</div>
            <div
              className={cn(
                "mt-1 font-mono text-4xl font-semibold tabular",
                grade === "A" || grade === "B"
                  ? "text-[var(--color-ok)]"
                  : grade === "C"
                    ? "text-[var(--color-medium)]"
                    : "text-[var(--color-high)]",
              )}
            >
              {running ? "—" : grade}
            </div>
          </div>
          <div className="min-w-[100px] rounded-[var(--radius-lg)] border border-[var(--color-border-strong)] bg-[var(--color-bg)] px-4 py-3 text-center">
            <div className="text-[10px] uppercase tracking-wider text-[var(--color-subtle)]">Score</div>
            <div className="mt-1 font-mono text-4xl font-semibold tabular text-[var(--color-fg)]">
              {running ? "…" : score}
            </div>
          </div>
          <div className="hidden min-w-[120px] flex-col justify-center gap-1 rounded-[var(--radius-lg)] border border-[var(--color-border-strong)] bg-[var(--color-bg)] px-4 py-3 sm:flex">
            <div className="font-mono text-[11px] text-[var(--color-muted)]">
              agents <span className="text-[var(--color-fg)] tabular">{agentsDone}/{agentsTotal}</span>
            </div>
            <div className="font-mono text-[11px] text-[var(--color-muted)]">
              crit <span className="text-[var(--color-critical)] tabular">{openCritical}</span>
            </div>
            <div className="font-mono text-[11px] text-[var(--color-muted)]">
              high <span className="text-[var(--color-high)] tabular">{openHigh}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
