import { allFindings, AVENUE_CODES, severityRank } from "./model.ts";
import type { Report } from "./model.ts";
import { summarize } from "./summary.ts";

export function toText(report: Report): string {
  const s = summarize(report);
  const lines = [`score ${s.score} (${s.grade}) · coverage ${Math.round(s.coverage * 100)}% · ${s.checks.ran} ran, ${s.checks.skipped} skipped, ${s.checks.error} errored`];
  if (s.lowCoverage) lines.push("  ! LOW COVERAGE: the score reflects only the checks that ran; do not read it as a clean bill of health.");
  const findings = allFindings(report).sort((a, b) => severityRank(a.severity) - severityRank(b.severity));
  for (const f of findings) {
    const ev = f.evidence[0];
    lines.push(`[${f.severity.padEnd(8)}] ${f.ruleId}  ${f.title}${ev?.file ? `  (${ev.file}${ev.line ? `:${ev.line}` : ""})` : ""}`);
  }
  for (const code of AVENUE_CODES) {
    for (const c of report.avenues[code].checks) {
      if (c.status === "skipped" && c.reason !== "not-requested") lines.push(`  skipped ${c.checkId}: ${c.detail}`);
      if (c.status === "error") lines.push(`  ERROR   ${c.checkId}: ${c.error}`);
    }
  }
  return lines.join("\n") + "\n";
}
