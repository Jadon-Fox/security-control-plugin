import type { NetworkScan } from "@/lib/security/scan-engine";
import { cn } from "@/lib/utils";
import { Network, Radar } from "lucide-react";

export function NetworkPanel({ scan, loading }: { scan: NetworkScan | null; loading?: boolean }) {
  return (
    <section className="flex h-full flex-col rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)]">
      <header className="flex items-center justify-between border-b border-[var(--color-border)] px-4 py-3">
        <div className="flex items-center gap-2">
          <Radar className="h-4 w-4 text-[var(--color-scan)]" />
          <h2 className="text-sm font-medium">Network · Nmap-style</h2>
        </div>
        <span className="font-mono text-[10px] text-[var(--color-subtle)]">self / loopback only</span>
      </header>
      <div className="flex-1 space-y-4 p-4">
        {loading && !scan ? (
          <p className="text-sm text-[var(--color-muted)]">Probing listeners and headers…</p>
        ) : !scan ? (
          <p className="text-sm text-[var(--color-muted)]">Run a profile to capture network posture.</p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {scan.ports.map((p) => (
                <div
                  key={p.port}
                  className={cn(
                    "rounded-[var(--radius-md)] border px-3 py-2",
                    p.open
                      ? "border-[var(--color-ok)]/30 bg-[var(--color-ok)]/5"
                      : "border-[var(--color-border)] bg-[var(--color-elevated)]/40",
                  )}
                >
                  <div className="font-mono text-xs text-[var(--color-fg)]">:{p.port}</div>
                  <div className="text-[10px] text-[var(--color-muted)]">{p.label}</div>
                  <div
                    className={cn(
                      "mt-1 font-mono text-[10px] uppercase tracking-wider",
                      p.open ? "text-[var(--color-ok)]" : "text-[var(--color-subtle)]",
                    )}
                  >
                    {p.open ? "open" : "closed"}
                  </div>
                </div>
              ))}
            </div>

            <div>
              <div className="mb-2 flex items-center gap-2 text-[11px] uppercase tracking-wider text-[var(--color-subtle)]">
                <Network className="h-3.5 w-3.5" />
                Security headers
              </div>
              <div className="space-y-1.5">
                {scan.presentHeaders.map((h) => (
                  <div key={h} className="flex items-center justify-between gap-2 font-mono text-[11px]">
                    <span className="text-[var(--color-muted)]">{h}</span>
                    <span className="text-[var(--color-ok)]">present</span>
                  </div>
                ))}
                {scan.missingHeaders.map((h) => (
                  <div key={h} className="flex items-center justify-between gap-2 font-mono text-[11px]">
                    <span className="text-[var(--color-muted)]">{h}</span>
                    <span className="text-[var(--color-medium)]">missing</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] p-3 font-mono text-[10px] leading-relaxed text-[var(--color-muted)]">
              <div>
                origin {scan.origin} · HTTP {scan.status ?? "—"}
              </div>
              {scan.notes.map((n) => (
                <div key={n}>{n}</div>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
