import { fingerprint } from "./fingerprint.ts";
import type { AvenueCode, Confidence, Evidence, Finding, Severity, Target } from "./model.ts";
import { redact } from "./redact.ts";

export interface ScanContext {
  target: Target;
  /** When false, no check may send data off this machine. */
  online: boolean;
  now: () => string;
  /** Extra log files for the TAIL avenue. Default: none. */
  logFiles: readonly string[];
  /** Ports probed on the owned origin host. */
  ports: readonly number[];
  /** Ports the operator expects to listen on all interfaces. */
  expectedPorts: readonly number[];
  /** Filesystem root for host checks. "/" in production; a fixture dir in tests. */
  hostRoot: string;
}

/** "not-requested": the target kind excludes this check. Excluded from coverage. */
export type SkipReason = "tool-missing" | "out-of-scope" | "not-applicable" | "not-requested";

export type CheckResult =
  | { findings: Finding[] }
  | { skipped: { reason: SkipReason; detail: string } };

export interface Check {
  id: string;
  avenue: AvenueCode;
  /** "app" checks read the project tree; "host" checks read the machine. */
  scope: "app" | "host";
  run(ctx: ScanContext): Promise<CheckResult>;
}

export interface FindingSpec {
  ruleId: string;
  avenue: AvenueCode;
  severity: Severity;
  confidence: Confidence;
  title: string;
  /** Stable, volatile-free identity of what was found (path, port, header...). */
  subject: string;
  evidence: Omit<Evidence, "capturedAt">[];
  remediation: string;
  refs?: string[];
}

export function skip(reason: SkipReason, detail: string): CheckResult {
  return { skipped: { reason, detail } };
}

/** The only way findings are built, so redaction and fingerprints are uniform. */
export function mk(ctx: Pick<ScanContext, "now">, spec: FindingSpec): Finding {
  return {
    ruleId: spec.ruleId,
    avenue: spec.avenue,
    severity: spec.severity,
    confidence: spec.confidence,
    title: spec.title,
    evidence: spec.evidence.map((e) => ({
      ...e,
      observed: redact(e.observed),
      capturedAt: ctx.now(),
    })),
    remediation: spec.remediation,
    refs: spec.refs ?? [],
    fingerprint: fingerprint(spec.ruleId, spec.subject),
  };
}
