import { allFindings, AVENUE_CODES, severityRank } from "./model.ts";
import type { Report } from "./model.ts";
import { summarize } from "./summary.ts";

export function toMarkdown(report: Report): string {
  const s = summarize(report);
  const out: string[] = [];
  out.push("# Security profile report", "");
  out.push(`- Target: \`${report.target.root}\`${report.target.origin ? ` · ${report.target.origin.origin}` : ""}`);
  if (report.host) out.push(`- Host: ${report.host.prettyName} · kernel ${report.host.kernel} · profile ${report.host.profile}`);
  out.push(`- Score: **${s.score}** (${s.grade}) · coverage ${Math.round(s.coverage * 100)}% (${s.checks.ran}/${s.checks.total} checks ran, ${s.checks.skipped} skipped, ${s.checks.error} errored)`);
  if (s.lowCoverage) out.push("", "> **Low coverage.** The score reflects only the checks that ran. Do not read it as a clean bill of health.");
  out.push("");
  const findings = allFindings(report).sort((a, b) => severityRank(a.severity) - severityRank(b.severity));
  out.push(`## Findings (${findings.length})`, "");
  if (findings.length === 0) out.push("No findings from the checks that ran.", "");
  for (const f of findings) {
    const ev = f.evidence[0];
    out.push(`### [${f.severity.toUpperCase()}] ${f.title}`, "");
    out.push(`- Rule: \`${f.ruleId}\` · avenue ${f.avenue} · confidence ${f.confidence}`);
    if (ev) out.push(`- Evidence: ${ev.file ? `\`${ev.file}${ev.line ? `:${ev.line}` : ""}\` — ` : ""}${ev.observed}`);
    out.push(`- Fix: ${f.remediation}`);
    if (f.refs.length) out.push(`- Refs: ${f.refs.join(", ")}`);
    out.push("");
  }
  out.push("## Checks that did not run", "");
  let any = false;
  for (const code of AVENUE_CODES) {
    for (const c of report.avenues[code].checks) {
      if (c.status === "skipped" && c.reason !== "not-requested") { any = true; out.push(`- \`${c.checkId}\` (${code}): skipped, ${c.reason} — ${c.detail}`); }
      if (c.status === "error") { any = true; out.push(`- \`${c.checkId}\` (${code}): ERROR — ${c.error}`); }
    }
  }
  if (!any) out.push("None.");
  return out.join("\n") + "\n";
}
