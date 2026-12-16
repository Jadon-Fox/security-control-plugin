import { cn } from "@/lib/utils";
import { ScrollText } from "lucide-react";
import { useEffect, useRef } from "react";

export function LogTail({
  lines,
  logLeak,
  live,
}: {
  lines: string[];
  logLeak: boolean;
  live?: boolean;
}) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [lines]);

  return (
    <section className="flex h-full min-h-[220px] flex-col rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)]">
      <header className="flex items-center justify-between border-b border-[var(--color-border)] px-4 py-3">
        <div className="flex items-center gap-2">
          <ScrollText className="h-4 w-4 text-[var(--color-accent)]" />
          <h2 className="text-sm font-medium">Catch the Tail</h2>
        </div>
        <div className="flex items-center gap-2">
          {logLeak && (
            <span className="rounded-full border border-[var(--color-critical)]/40 bg-[var(--color-critical)]/10 px-2 py-0.5 text-[10px] uppercase tracking-wider text-[var(--color-critical)]">
              leak pattern
            </span>
          )}
          <span
            className={cn(
              "flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider",
              live ? "text-[var(--color-ok)]" : "text-[var(--color-subtle)]",
            )}
          >
            <span className={cn("h-1.5 w-1.5 rounded-full", live ? "bg-[var(--color-ok)] animate-pulse" : "bg-[var(--color-subtle)]")} />
            {live ? "live" : "idle"}
          </span>
        </div>
      </header>
      <div className="scrollbar-thin flex-1 overflow-auto bg-[var(--color-bg)] p-3 font-mono text-[11px] leading-5 text-[var(--color-muted)]">
        {lines.length === 0 ? (
          <div className="text-[var(--color-subtle)]">No log lines yet.</div>
        ) : (
          lines.map((line, i) => {
            const hot = /password|secret|token|bearer|api[_-]?key/i.test(line);
            return (
              <div
                key={`${i}-${line.slice(0, 24)}`}
                className={cn(hot && "text-[var(--color-critical)]")}
              >
                <span className="mr-2 select-none text-[var(--color-subtle)]">{String(i + 1).padStart(3, "0")}</span>
                {line || " "}
              </div>
            );
          })
        )}
        <div ref={endRef} />
      </div>
    </section>
  );
}
