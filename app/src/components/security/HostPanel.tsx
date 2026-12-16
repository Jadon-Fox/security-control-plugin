import type { Report } from "@scc/model.ts";

export function HostPanel({ report }: { report: Report | null }) {
  const h = report?.host;
  return (
    <section className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
      <h2 className="text-sm font-medium">Host</h2>
      {!h ? (
        <p className="mt-2 text-[12px] text-[var(--color-muted)]">
          {report ? "Host checks were not requested for this scan." : "No scan yet."}
        </p>
      ) : (
        <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 font-mono text-[12px]">
          <dt className="text-[var(--color-subtle)]">os</dt>
          <dd>{h.prettyName}</dd>
          <dt className="text-[var(--color-subtle)]">profile</dt>
          <dd>{h.profile}</dd>
          <dt className="text-[var(--color-subtle)]">kernel</dt>
          <dd>{h.kernel}</dd>
          {Object.entries(h.implementations).map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-[var(--color-subtle)]">{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
          <dt className="text-[var(--color-subtle)]">tools</dt>
          <dd className="flex flex-wrap gap-x-3">
            {Object.entries(h.tools).map(([k, v]) => (
              <span key={k} className={v ? "text-[var(--color-ok)]" : "text-[var(--color-subtle)] line-through"}>
                {k}
              </span>
            ))}
          </dd>
        </dl>
      )}
    </section>
  );
}
