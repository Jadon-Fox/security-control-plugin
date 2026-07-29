import { AVENUES, type AgentStatus } from "@/lib/security/avenues";
import { StatusBadge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Activity, Bot } from "lucide-react";

export type AgentState = {
  code: string;
  status: AgentStatus;
  progress: number;
  findingCount: number;
  summary?: string;
};

type Props = {
  states: AgentState[];
  activeCode: string | null;
  onSelect: (code: string) => void;
};

export function AgentGrid({ states, activeCode, onSelect }: Props) {
  const byCode = Object.fromEntries(states.map((s) => [s.code, s]));

  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-5">
      {AVENUES.map((a) => {
        const st = byCode[a.code] ?? {
          code: a.code,
          status: "idle" as const,
          progress: 0,
          findingCount: 0,
        };
        const running = st.status === "running" || st.status === "queued";
        return (
          <button
            key={a.code}
            type="button"
            onClick={() => onSelect(a.code)}
            className={cn(
              "group relative flex flex-col gap-2 rounded-[var(--radius-lg)] border p-3 text-left transition-colors",
              "bg-[var(--color-surface)] hover:bg-[var(--color-elevated)]",
              activeCode === a.code
                ? "border-[var(--color-accent)]/50 ring-1 ring-[var(--color-accent)]/30"
                : "border-[var(--color-border)]",
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-elevated)] text-[var(--color-accent)]">
                  {running ? <Activity className="h-3.5 w-3.5 animate-pulse" /> : <Bot className="h-3.5 w-3.5" />}
                </span>
                <div>
                  <div className="font-mono text-[11px] text-[var(--color-accent)]">{a.code}</div>
                  <div className="text-sm font-medium leading-tight text-[var(--color-fg)]">{a.name}</div>
                </div>
              </div>
              <StatusBadge status={st.status} />
            </div>
            <p className="line-clamp-2 text-[11px] leading-snug text-[var(--color-muted)]">{a.depth}</p>
            <div className="mt-auto h-1 overflow-hidden rounded-full bg-[var(--color-elevated)]">
              <div
                className={cn(
                  "h-full rounded-full transition-[width] duration-300",
                  st.status === "done"
                    ? "bg-[var(--color-ok)]"
                    : st.status === "error"
                      ? "bg-[var(--color-critical)]"
                      : "bg-[var(--color-scan)]",
                )}
                style={{ width: `${Math.min(100, st.progress)}%` }}
              />
            </div>
            <div className="flex items-center justify-between font-mono text-[10px] text-[var(--color-subtle)]">
              <span>{a.layer}</span>
              <span className="tabular">{st.findingCount} findings</span>
            </div>
          </button>
        );
      })}
    </div>
  );
}
