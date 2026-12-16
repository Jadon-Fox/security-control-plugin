import type { Report } from "@scc/model.ts";
import { AVENUE_CODES } from "@scc/model.ts";

/** Checks that did not produce a verdict. These are the honest "not looked at" list. */
interface Row {
  code: string;
  id: string;
  kind: "skipped" | "error";
  text: string;
}

export function ChecksPanel({ report }: { report: Report | null }) {
  const rows: Row[] = [];
  if (report) {
    for (const code of AVENUE_CODES) {
      for (const c of report.avenues[code].checks) {
        if (c.status === "skipped" && c.reason !== "not-requested") rows.push({ code, id: c.checkId, kind: "skipped", text: c.detail });
        else if (c.status === "error") rows.push({ code, id: c.checkId, kind: "error", text: c.error });
      }
    }
  }
  return (
    <section className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
      <h2 className="text-sm font-medium">Not checked</h2>
      <p className="mt-1 text-[12px] text-[var(--color-muted)]">Skipped and errored checks found nothing because they did not look.</p>
      {rows.length === 0 ? (
        <p className="mt-3 text-[12px] text-[var(--color-muted)]">{report ? "Every requested check ran." : "No scan yet."}</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {rows.map((r) => (
            <li key={`${r.code}-${r.id}`} className="text-[12px] leading-snug">
              <span className="font-mono text-[11px] text-[var(--color-accent)]">{r.code}</span>{" "}
              <span className="font-mono text-[11px] text-[var(--color-fg)]">{r.id}</span>{" "}
              <span className={r.kind === "error" ? "text-[var(--color-critical)]" : "text-[var(--color-muted)]"}>
                {r.kind === "error" ? "errored: " : ""}
                {r.text}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
