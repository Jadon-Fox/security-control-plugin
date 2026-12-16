import { allFindings, AVENUE_CODES, SEVERITY_ORDER } from "./model.ts";
import type { Finding, Report, Severity } from "./model.ts";

const WEIGHT: Record<Severity, number> = { critical: 25, high: 10, medium: 4, low: 1, info: 0 };

export interface Summary {
  counts: Record<Severity, number>;
  checks: { ran: number; skipped: number; error: number; total: number };
  /** 0-100, computed from findings that are not suppressed. */
  score: number;
  grade: "A" | "B" | "C" | "D" | "F";
  /** Share of checks that ran. A high score with low coverage is not reassuring. */
  coverage: number;
}

export function summarize(report: Report, suppressed: (f: Finding) => boolean = () => false): Summary {
  const live = allFindings(report).filter((f) => !suppressed(f));
  const counts = Object.fromEntries(SEVERITY_ORDER.map((s) => [s, 0])) as Record<Severity, number>;
  for (const f of live) counts[f.severity]++;
  const penalty = SEVERITY_ORDER.reduce((n, s) => n + counts[s] * WEIGHT[s], 0);
  const score = Math.max(0, 100 - penalty);
  const checks = { ran: 0, skipped: 0, error: 0, total: 0 };
  for (const code of AVENUE_CODES) {
    for (const c of report.avenues[code].checks) {
      checks.total++;
      checks[c.status === "ran" ? "ran" : c.status === "skipped" ? "skipped" : "error"]++;
    }
  }
  const grade = score >= 90 ? "A" : score >= 75 ? "B" : score >= 60 ? "C" : score >= 40 ? "D" : "F";
  return { counts, checks, score, grade, coverage: checks.total ? checks.ran / checks.total : 0 };
}
