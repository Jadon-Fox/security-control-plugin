export type Severity = "critical" | "high" | "medium" | "low" | "info";

export const AVENUE_CODES = [
  "SURF",
  "AUTH",
  "INJT",
  "SECR",
  "SUPP",
  "NETW",
  "DATA",
  "CLNT",
  "SERV",
  "TAIL",
] as const;
export type AvenueCode = (typeof AVENUE_CODES)[number];

export type Confidence = "verified" | "likely" | "heuristic";

export interface Evidence {
  tool: string;
  toolVersion?: string;
  argv?: readonly string[];
  /** Already redacted. Never put a raw secret here. */
  observed: string;
  file?: string;
  line?: number;
  capturedAt: string;
}

export interface Finding {
  /** Stable per rule, not per finding. */
  ruleId: string;
  avenue: AvenueCode;
  severity: Severity;
  confidence: Confidence;
  title: string;
  evidence: Evidence[];
  remediation: string;
  /** e.g. "owasp:2025:A03", "cwe:798". */
  refs: string[];
  /** Stable across runs for the same rule + subject. Triage keys on this. */
  fingerprint: string;
}

/**
 * A clean avenue means its checks RAN and found nothing. It never means
 * "no rows". A skipped or errored check is reported as such.
 */
export type CheckOutcome =
  | { status: "ran"; checkId: string; findings: Finding[] }
  | {
      status: "skipped";
      checkId: string;
      reason: "tool-missing" | "out-of-scope" | "not-applicable" | "not-requested";
      detail: string;
    }
  | { status: "error"; checkId: string; error: string };

export interface Target {
  kind: "app" | "host" | "both";
  /** Absolute directory to scan for app checks. */
  root: string;
  /** Origin whose headers/ports are probed. Must be an owned host. */
  origin?: URL;
  /** Hosts this run is authorized to probe. Default: loopback only. */
  owned: readonly string[];
}

export function reportTarget(t: Target): ReportTarget {
  return { kind: t.kind, root: t.root, origin: t.origin?.origin, owned: t.owned };
}

export interface HostFacts {
  prettyName: string;
  versionId: string;
  codename: string;
  kernel: string;
  arch: string;
  /** Selected host profile id, or "unknown". */
  profile: string;
  tools: Record<string, boolean>;
  /** What actually provides core commands, e.g. { sudo: "sudo-rs", coreutils: "gnu" }. */
  implementations: Record<string, string>;
}

export interface AvenueRun {
  checks: CheckOutcome[];
}

/** The target as recorded in a report: plain JSON, so it survives storage and the network. */
export interface ReportTarget {
  kind: Target["kind"];
  root: string;
  /** Origin that was probed, as a string (URL.origin). */
  origin?: string;
  owned: readonly string[];
}

export interface Report {
  schema: "scc.report/v2";
  target: ReportTarget;
  host?: HostFacts;
  avenues: Record<AvenueCode, AvenueRun>;
  startedAt: string;
  durationMs: number;
}

/** Progress event the runner appends as NDJSON; the app tails it. */
export interface RunEvent {
  ts: string;
  avenue: AvenueCode;
  state: "started" | "finished";
  findings?: number;
  skipped?: number;
  errored?: number;
}

export const SEVERITY_ORDER: readonly Severity[] = ["critical", "high", "medium", "low", "info"];

export function severityRank(s: Severity): number {
  return SEVERITY_ORDER.indexOf(s);
}

export function allFindings(report: Report): Finding[] {
  const out: Finding[] = [];
  for (const code of AVENUE_CODES) {
    for (const c of report.avenues[code].checks) {
      if (c.status === "ran") out.push(...c.findings);
    }
  }
  return out;
}
