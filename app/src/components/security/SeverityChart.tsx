import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { Severity } from "@scc/model.ts";

const COLORS: Record<Severity, string> = {
  critical: "var(--color-critical)",
  high: "var(--color-high)",
  medium: "var(--color-medium)",
  low: "var(--color-low)",
  info: "var(--color-info)",
};

type Props = { counts: { severity: Severity; count: number }[] };

export function SeverityChart({ counts }: Props) {
  const total = counts.reduce((n, d) => n + d.count, 0);
  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-sm font-medium">Open by severity</h2>
        <span className="font-mono text-[11px] text-[var(--color-subtle)]">{total} open</span>
      </div>
      <p className="mt-1 text-[12px] text-[var(--color-muted)]">Accepted and false-positive findings are excluded.</p>
      <div className="mt-3 h-40">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={counts} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
            <CartesianGrid stroke="var(--color-border)" vertical={false} />
            <XAxis dataKey="severity" tick={{ fill: "var(--color-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis allowDecimals={false} tick={{ fill: "var(--color-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={{ background: "var(--color-elevated)", border: "1px solid var(--color-border)", fontSize: 12 }} />
            <Bar dataKey="count" radius={[4, 4, 0, 0]}>
              {counts.map((d) => (
                <Cell key={d.severity} fill={COLORS[d.severity]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
