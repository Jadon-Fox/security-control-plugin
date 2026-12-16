import type { Check, ScanContext } from "./check.ts";
import { ALL_CHECKS } from "./checks.ts";
import { readHostFacts } from "./scanners/host.ts";
import { AVENUE_CODES, reportTarget } from "./model.ts";
import type { AvenueCode, AvenueRun, CheckOutcome, Report, RunEvent, Target } from "./model.ts";
import { redact } from "./redact.ts";

export interface RunOptions {
  online?: boolean;
  logFiles?: readonly string[];
  ports?: readonly number[];
  expectedPorts?: readonly number[];
  hostRoot?: string;
  checks?: readonly Check[];
  onEvent?: (e: RunEvent) => void;
  now?: () => string;
}

const DEFAULT_PORTS = [22, 80, 443, 3000, 5173, 8080, 8443];

async function runOne(check: Check, ctx: ScanContext): Promise<CheckOutcome> {
  const kind = ctx.target.kind;
  if (kind !== "both" && kind !== check.scope) {
    return { status: "skipped", checkId: check.id, reason: "not-requested", detail: `target kind is "${kind}"; this is ${check.scope === "app" ? "an app" : "a host"} check` };
  }
  try {
    const r = await check.run(ctx);
    if ("skipped" in r) return { status: "skipped", checkId: check.id, reason: r.skipped.reason, detail: r.skipped.detail };
    return { status: "ran", checkId: check.id, findings: r.findings };
  } catch (e) {
    return { status: "error", checkId: check.id, error: redact(e instanceof Error ? e.message : String(e)) };
  }
}

/**
 * Runs every avenue concurrently (and every check inside an avenue
 * concurrently). A check that throws becomes an "error" outcome; it never
 * aborts the run or counts as clean.
 */
export async function runProfile(target: Target, opts: RunOptions = {}): Promise<Report> {
  const now = opts.now ?? (() => new Date().toISOString());
  const startedAt = now();
  const t0 = performance.now();
  const ctx: ScanContext = {
    target,
    online: opts.online ?? false,
    now,
    logFiles: opts.logFiles ?? [],
    ports: opts.ports ?? DEFAULT_PORTS,
    expectedPorts: opts.expectedPorts ?? [],
    hostRoot: opts.hostRoot ?? "/",
  };
  const checks = opts.checks ?? ALL_CHECKS;
  const emit = opts.onEvent ?? (() => {});

  const entries = await Promise.all(
    AVENUE_CODES.map(async (avenue): Promise<[AvenueCode, AvenueRun]> => {
      emit({ ts: now(), avenue, state: "started" });
      const outcomes = await Promise.all(checks.filter((c) => c.avenue === avenue).map((c) => runOne(c, ctx)));
      emit({
        ts: now(), avenue, state: "finished",
        findings: outcomes.reduce((n, o) => n + (o.status === "ran" ? o.findings.length : 0), 0),
        skipped: outcomes.filter((o) => o.status === "skipped").length,
        errored: outcomes.filter((o) => o.status === "error").length,
      });
      return [avenue, { checks: outcomes }];
    }),
  );

  const report: Report = {
    schema: "scc.report/v2",
    target: reportTarget(target),
    avenues: Object.fromEntries(entries) as Record<AvenueCode, AvenueRun>,
    startedAt,
    durationMs: Math.round(performance.now() - t0),
  };
  if (target.kind !== "app") report.host = await readHostFacts(ctx);
  return report;
}
