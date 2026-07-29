import type { Finding, Severity } from "@/lib/security/avenues";
import { severityRank } from "@/lib/security/avenues";
import { SeverityBadge, StatusBadge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type Props = {
  findings: Finding[];
  filterAvenue: string | null;
  filterSev: Severity | "all";
};

export function FindingsTable({ findings, filterAvenue, filterSev }: Props) {
  const rows = findings
    .filter((f) => (filterAvenue ? f.avenue === filterAvenue : true))
    .filter((f) => (filterSev === "all" ? true : f.severity === filterSev))
    .sort((a, b) => severityRank(a.severity) - severityRank(b.severity) || a.id.localeCompare(b.id));

  if (rows.length === 0) {
    return (
      <div className="rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-10 text-center text-sm text-[var(--color-muted)]">
        No findings in this filter. Run the ten-agent profile or clear filters.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)]">
      <div className="overflow-x-auto scrollbar-thin">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b border-[var(--color-border)] bg-[var(--color-elevated)]/60 text-[11px] uppercase tracking-wider text-[var(--color-subtle)]">
            <tr>
              <th className="px-3 py-2.5 font-medium">ID</th>
              <th className="px-3 py-2.5 font-medium">Sev</th>
              <th className="px-3 py-2.5 font-medium">Title</th>
              <th className="px-3 py-2.5 font-medium">Evidence</th>
              <th className="px-3 py-2.5 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((f, i) => (
              <tr
                key={f.id}
                className={cn(
                  "border-b border-[var(--color-border)]/80 align-top",
                  i % 2 === 0 ? "bg-transparent" : "bg-[var(--color-elevated)]/25",
                )}
              >
                <td className="px-3 py-2.5 font-mono text-[11px] text-[var(--color-accent)]">{f.id}</td>
                <td className="px-3 py-2.5">
                  <SeverityBadge severity={f.severity} />
                </td>
                <td className="px-3 py-2.5">
                  <div className="font-medium text-[var(--color-fg)]">{f.title}</div>
                  <div className="mt-1 text-[11px] text-[var(--color-muted)]">{f.remediation}</div>
                </td>
                <td className="max-w-[280px] px-3 py-2.5 font-mono text-[11px] leading-relaxed text-[var(--color-muted)]">
                  {f.evidence}
                </td>
                <td className="px-3 py-2.5">
                  <StatusBadge status={f.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
