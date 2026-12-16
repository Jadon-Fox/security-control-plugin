import type { Delta } from "@/lib/security/view";
import type { ReportView } from "@/server/scan";

type Props = { history: ReportView["history"]; shownId: string | null; delta: Delta | null; onPick: (id: string) => void };

export function History({ history, shownId, delta, onPick }: Props) {
  return (
    <section className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
      <h2 className="text-sm font-medium">Scan history</h2>
      {delta ? (
        <p className="mt-1 font-mono text-[11px] text-[var(--color-muted)]">
          vs previous: <span className="text-[var(--color-high)]">{delta.newCount} new</span> ·{" "}
          <span className="text-[var(--color-ok)]">{delta.fixedCount} gone</span> · {delta.stillOpen} still present
        </p>
      ) : (
        <p className="mt-1 text-[12px] text-[var(--color-muted)]">A comparison appears once there are two completed scans.</p>
      )}
      <ul className="mt-3 space-y-1">
        {history.map((h) => (
          <li key={h.id}>
            <button
              type="button"
              onClick={() => onPick(h.id)}
              className={
                h.id === shownId
                  ? "w-full rounded-[var(--radius-sm)] bg-[var(--color-accent)]/10 px-2 py-1.5 text-left font-mono text-[11px]"
                  : "w-full rounded-[var(--radius-sm)] px-2 py-1.5 text-left font-mono text-[11px] text-[var(--color-muted)] hover:bg-[var(--color-elevated)]"
              }
            >
              {new Date(h.startedAt).toLocaleString()} · {h.rootLabel} · {h.kind}
              {h.online ? " · online" : ""} · {h.fingerprints.length} findings
            </button>
          </li>
        ))}
        {history.length === 0 ? <li className="text-[12px] text-[var(--color-muted)]">No completed scans.</li> : null}
      </ul>
    </section>
  );
}
