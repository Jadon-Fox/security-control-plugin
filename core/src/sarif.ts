import { allFindings, AVENUE_CODES } from "./model.ts";
import type { Finding, Report, Severity } from "./model.ts";

/** GitHub maps security-severity to its own levels: >9 critical, 7-8.9 high, 4-6.9 medium, <4 low. */
const SECURITY_SEVERITY: Record<Severity, string> = { critical: "9.5", high: "8.0", medium: "5.5", low: "2.0", info: "0.5" };
const LEVEL: Record<Severity, "error" | "warning" | "note"> = { critical: "error", high: "error", medium: "warning", low: "note", info: "note" };

export interface SarifOptions {
  toolVersion?: string;
  /** Triage decisions keyed by fingerprint, emitted as SARIF suppressions. */
  suppression?: (f: Finding) => { justification: string } | null;
}

/** file:// URI for a directory, without node:url so this module also runs in the browser. */
function fileUri(dir: string): string {
  const withSlash = dir.endsWith("/") ? dir : dir + "/";
  return "file://" + encodeURI(withSlash.startsWith("/") ? withSlash : "/" + withSlash);
}

export function toSarif(report: Report, opts: SarifOptions = {}) {
  const findings = allFindings(report);
  const ruleIndex = new Map<string, number>();
  const rules: object[] = [];
  for (const f of findings) {
    if (ruleIndex.has(f.ruleId)) continue;
    ruleIndex.set(f.ruleId, rules.length);
    rules.push({
      id: f.ruleId,
      name: f.ruleId,
      shortDescription: { text: f.ruleId },
      fullDescription: { text: f.remediation },
      help: { text: f.remediation },
      defaultConfiguration: { level: LEVEL[f.severity] },
      properties: { tags: ["security", ...f.refs], "security-severity": SECURITY_SEVERITY[f.severity] },
    });
  }

  const results = findings.map((f) => {
    const ev = f.evidence[0];
    const location = ev?.file
      ? {
          physicalLocation: {
            artifactLocation: { uri: ev.file, uriBaseId: "%SRCROOT%" },
            ...(ev.line ? { region: { startLine: ev.line } } : {}),
          },
        }
      : { logicalLocations: [{ name: f.ruleId, fullyQualifiedName: f.title, kind: "resource" }] };
    const sup = opts.suppression?.(f);
    return {
      ruleId: f.ruleId,
      ruleIndex: ruleIndex.get(f.ruleId),
      level: LEVEL[f.severity],
      message: { text: ev ? `${f.title}: ${ev.observed}` : f.title },
      locations: [location],
      partialFingerprints: { "scc/v1": f.fingerprint },
      properties: { avenue: f.avenue, confidence: f.confidence, severity: f.severity, refs: f.refs },
      ...(sup ? { suppressions: [{ kind: "external", status: "accepted", justification: sup.justification }] } : {}),
    };
  });

  const notifications: object[] = [];
  let failed = false;
  for (const code of AVENUE_CODES) {
    for (const c of report.avenues[code].checks) {
      if (c.status === "skipped") {
        notifications.push({ level: "note", descriptor: { id: "scc/check-skipped" }, message: { text: `${c.checkId} skipped (${c.reason}): ${c.detail}` } });
      } else if (c.status === "error") {
        failed = true;
        notifications.push({ level: "error", descriptor: { id: "scc/check-error" }, message: { text: `${c.checkId} failed: ${c.error}` } });
      }
    }
  }

  return {
    $schema: "https://json.schemastore.org/sarif-2.1.0.json",
    version: "2.1.0",
    runs: [
      {
        tool: {
          driver: {
            name: "security-control",
            ...(opts.toolVersion ? { version: opts.toolVersion } : {}),
            informationUri: "https://github.com/Jadon-Fox/security-control-plugin",
            rules,
          },
        },
        originalUriBaseIds: { "%SRCROOT%": { uri: fileUri(report.target.root) } },
        invocations: [{ executionSuccessful: !failed, startTimeUtc: report.startedAt, toolExecutionNotifications: notifications }],
        results,
      },
    ],
  };
}
