import { useState } from "react";
import type { Finding, Severity } from "@scc/model.ts";
import { SeverityBadge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { TriageMap } from "@/lib/security/view";
import type { TriageStatus } from "@/server/scan";

type Props = {
  findings: Finding[];
  triage: TriageMap;
  avenue: string | null;
  severity: Severity | "all";
  showTriaged: boolean;
  selected: string | null;
  canTriage: boolean;
  onSelect: (fingerprint: string | null) => void;
  onTriage: (fingerprint: string, status: TriageStatus, note: string) => Promise<void>;
};

export function FindingsTable({ findings, triage, avenue, severity, showTriaged, selected, canTriage, onSelect, onTriage }: Props) {
  const rows = findings
    .filter((f) => (avenue ? f.avenue === avenue : true))
    .filter((f) => (severity === "all" ? true : f.severity === severity))
    .filter((f) => showTriaged || (triage[f.fingerprint]?.status ?? "open") === "open");

  if (rows.length === 0) {
    return (
      <div className="rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-10 text-center text-sm text-[var(--color-muted)]">
        No findings match. A clean result only means the checks that ran found nothing; see "Not checked".
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)]">
      <div className="overflow-x-auto scrollbar-thin">
        <table className="w-full min-w-[780px] text-left text-sm">
          <thead className="border-b border-[var(--color-border)] bg-[var(--color-elevated)]/60 text-[11px] uppercase tracking-wider text-[var(--color-subtle)]">
            <tr>
              <th className="px-3 py-2.5 font-medium">Rule</th>
              <th className="px-3 py-2.5 font-medium">Sev</th>
              <th className="px-3 py-2.5 font-medium">Title</th>
              <th className="px-3 py-2.5 font-medium">Where</th>
              <th className="px-3 py-2.5 font-medium">Triage</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((f) => {
              const open = selected === f.fingerprint;
              const t = triage[f.fingerprint];
              const ev = f.evidence[0];
              return (
                <FragmentRows key={f.fingerprint} open={open}>
                  <tr
                    onClick={() => onSelect(open ? null : f.fingerprint)}
                    className={cn("cursor-pointer border-b border-[var(--color-border)]/80 align-top hover:bg-[var(--color-elevated)]/40", open && "bg-[var(--color-accent)]/8")}
                  >
                    <td className="px-3 py-2.5 font-mono text-[11px] text-[var(--color-accent)]">{f.ruleId}</td>
                    <td className="px-3 py-2.5"><SeverityBadge severity={f.severity} /></td>
                    <td className="px-3 py-2.5">
                      <div className="font-medium text-[var(--color-fg)]">{f.title}</div>
                      <div className="mt-0.5 text-[11px] text-[var(--color-subtle)]">{f.confidence}</div>
                    </td>
                    <td className="max-w-[280px] px-3 py-2.5 font-mono text-[11px] text-[var(--color-muted)]">
                      {ev?.file ? `${ev.file}${ev.line ? `:${ev.line}` : ""}` : ev?.tool}
                    </td>
                    <td className="px-3 py-2.5"><StatusBadge status={t?.status ?? "open"} /></td>
                  </tr>
                  {open ? (
                    <tr className="border-b border-[var(--color-border)]/80 bg-[var(--color-elevated)]/30">
                      <td colSpan={5} className="px-4 py-3">
                        <Detail f={f} current={t} canTriage={canTriage} onTriage={onTriage} />
                      </td>
                    </tr>
                  ) : null}
                </FragmentRows>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function FragmentRows({ children }: { children: React.ReactNode; open: boolean }) {
  return <>{children}</>;
}

function Detail({ f, current, canTriage, onTriage }: { f: Finding; current: TriageMap[string] | undefined; canTriage: boolean; onTriage: Props["onTriage"] }) {
  const [note, setNote] = useState(current?.note ?? "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const save = async (status: TriageStatus) => {
    setBusy(true);
    setErr(null);
    try {
      await onTriage(f.fingerprint, status, note);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not save");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="space-y-3 text-[12px]">
      <div>
        <div className="text-[10px] uppercase tracking-wider text-[var(--color-subtle)]">Evidence</div>
        {f.evidence.map((e, i) => (
          <div key={i} className="mt-1 font-mono text-[11px] leading-relaxed text-[var(--color-muted)]">
            <span className="text-[var(--color-fg)]">{e.tool}</span> {e.observed}
          </div>
        ))}
      </div>
      <div>
        <div className="text-[10px] uppercase tracking-wider text-[var(--color-subtle)]">Fix</div>
        <p className="mt-1 text-[var(--color-muted)]">{f.remediation}</p>
      </div>
      {f.refs.length ? <div className="font-mono text-[11px] text-[var(--color-subtle)]">{f.refs.join(" · ")}</div> : null}
      {canTriage ? (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <input
            value={note}
            maxLength={500}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Reason (required to accept or mark a false positive)"
            className="min-w-0 flex-1 rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-bg)] px-2 py-1.5 text-[12px]"
          />
          <Button size="sm" variant="secondary" disabled={busy} onClick={() => save("accepted")}>Accept risk</Button>
          <Button size="sm" variant="secondary" disabled={busy} onClick={() => save("false_positive")}>False positive</Button>
          <Button size="sm" variant="ghost" disabled={busy || !current || current.status === "open"} onClick={() => save("open")}>Reopen</Button>
        </div>
      ) : (
        <p className="text-[var(--color-subtle)]">Triage is not enabled for this account.</p>
      )}
      {err ? <p className="text-[var(--color-critical)]">{err}</p> : null}
    </div>
  );
}
