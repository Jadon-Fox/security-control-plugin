import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { severityHistogram } from "@/lib/security/store";
import type { Finding } from "@/lib/security/avenues";

const COLORS: Record<string, string> = {
  critical: "var(--color-critical)",
  high: "var(--color-high)",
  medium: "var(--color-medium)",
  low: "var(--color-low)",
  info: "var(--color-info)",
};

type Props = { findings: Finding[] };

export function SeverityChart({ findings }: Props) {
  const data = severityHistogram(findings);
  const total = data.reduce((n, d) => n + d.count, 0);

  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-sm font-medium">Open severity distribution</h2>
        <span className="font-mono text-[10px] text-[var(--color-subtle)]">{total} open</span>
      </div>
      <div className="mt-3 h-44 w-full">
        {total === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-[var(--color-muted)]">
            Run a profile to populate severity bars
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 4, right: 4, left: -18, bottom: 0 }}>
              <CartesianGrid stroke="var(--color-border)" strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="severity"
                tick={{ fill: "var(--color-subtle)", fontSize: 10 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: "var(--color-subtle)", fontSize: 10 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: "var(--color-elevated)" }}
                contentStyle={{
                  background: "var(--color-panel)",
                  border: "1px solid var(--color-border-strong)",
                  borderRadius: 8,
                  fontSize: 12,
                }}
              />
              <Bar dataKey="count" radius={[4, 4, 0, 0]} maxBarSize={36}>
                {data.map((d) => (
                  <Cell key={d.severity} fill={COLORS[d.severity]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
