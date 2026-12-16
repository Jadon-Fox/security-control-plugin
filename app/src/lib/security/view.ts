import { allFindings, AVENUE_CODES, severityRank, SEVERITY_ORDER } from "@scc/model.ts";
import type { AvenueCode, Finding, Report, RunEvent, Severity } from "@scc/model.ts";
import { toMarkdown } from "@scc/report-md.ts";
import { toSarif } from "@scc/sarif.ts";
import { summarize } from "@scc/summary.ts";
import type { ReportView } from "@/server/scan";

export const AVENUE_NAMES: Record<AvenueCode, { name: string; depth: string }> = {
  SURF: { name: "Attack surface", depth: "API routes without auth handling" },
  AUTH: { name: "AuthN / AuthZ", depth: "Server functions, sshd login settings" },
  INJT: { name: "Injection & XSS", depth: "eval, HTML sinks, shell and SQL built by interpolation" },
  SECR: { name: "Secrets", depth: "Keys and tokens in source, env files, VITE_ exposure" },
  SUPP: { name: "Supply chain", depth: "Lockfile, sources, install scripts, advisories, updates" },
  NETW: { name: "Network", depth: "Headers, CORS, cookies, listeners, nmap on owned hosts" },
  DATA: { name: "Data protection", depth: "Queries missing a user_id predicate" },
  CLNT: { name: "Client", depth: "Clickjacking, tokens in storage, postMessage" },
  SERV: { name: "Server & host", depth: "sysctl, AppArmor, swallowed errors, stack traces" },
  TAIL: { name: "Observability", depth: "Secrets written to logs" },
};

export type TriageMap = ReportView["triage"];

export const isTriaged = (triage: TriageMap, f: Finding) => (triage[f.fingerprint]?.status ?? "open") !== "open";

export interface AvenueState {
  code: AvenueCode;
  state: "idle" | "running" | "done" | "error";
  findings: number;
  ran: number;
  skipped: number;
  errored: number;
}

/** Per-avenue state from the report, or from real run events while a scan is live. Never invented. */
export function avenueStates(report: Report | null, events: RunEvent[], running: boolean): AvenueState[] {
  return AVENUE_CODES.map((code) => {
    const checks = report?.avenues[code]?.checks ?? [];
    const ran = checks.filter((c) => c.status === "ran").length;
    const skipped = checks.filter((c) => c.status === "skipped" && c.reason !== "not-requested").length;
    const errored = checks.filter((c) => c.status === "error").length;
    const findings = checks.reduce((n, c) => n + (c.status === "ran" ? c.findings.length : 0), 0);
    if (running) {
      const mine = events.filter((e) => e.avenue === code);
      const finished = mine.find((e) => e.state === "finished");
      if (finished) return { code, state: "done", findings: finished.findings ?? 0, ran, skipped: finished.skipped ?? 0, errored: finished.errored ?? 0 };
      return { code, state: mine.length ? "running" : "idle", findings: 0, ran: 0, skipped: 0, errored: 0 };
    }
    if (!report) return { code, state: "idle", findings: 0, ran: 0, skipped: 0, errored: 0 };
    return { code, state: errored > 0 ? "error" : "done", findings, ran, skipped, errored };
  });
}

export function scored(view: ReportView) {
  const report = view.scan?.report ?? null;
  if (!report) return null;
  return summarize(report, (f) => isTriaged(view.triage, f));
}

export function openCounts(report: Report | null, triage: TriageMap): { severity: Severity; count: number }[] {
  const open = report ? allFindings(report).filter((f) => !isTriaged(triage, f)) : [];
  return SEVERITY_ORDER.map((severity) => ({ severity, count: open.filter((f) => f.severity === severity).length }));
}

export function sortedFindings(report: Report | null): Finding[] {
  if (!report) return [];
  return allFindings(report).sort((a, b) => severityRank(a.severity) - severityRank(b.severity) || a.ruleId.localeCompare(b.ruleId));
}

export interface Delta {
  newCount: number;
  fixedCount: number;
  stillOpen: number;
  against: string;
}

/** Compare the shown scan with the scan before it, by fingerprint. Null when there is nothing earlier. */
export function deltaAgainstPrevious(view: ReportView): Delta | null {
  const cur = view.scan;
  if (!cur || cur.status !== "done" || !cur.report) return null;
  const i = view.history.findIndex((h) => h.id === cur.id);
  const prev = i >= 0 ? view.history[i + 1] : undefined;
  if (!prev) return null;
  const now = new Set(allFindings(cur.report).map((f) => f.fingerprint));
  const before = new Set(prev.fingerprints);
  return {
    newCount: [...now].filter((f) => !before.has(f)).length,
    fixedCount: [...before].filter((f) => !now.has(f)).length,
    stillOpen: [...now].filter((f) => before.has(f)).length,
    against: prev.startedAt,
  };
}

export function exportJson(view: ReportView): string {
  return JSON.stringify({ report: view.scan?.report, triage: view.triage }, null, 2) + "\n";
}

export function exportSarif(view: ReportView): string {
  const report = view.scan!.report!;
  return (
    JSON.stringify(
      toSarif(report, {
        toolVersion: "console",
        suppression: (f) => {
          const t = view.triage[f.fingerprint];
          return t && t.status !== "open" ? { justification: `${t.status}: ${t.note}` } : null;
        },
      }),
      null,
      2,
    ) + "\n"
  );
}

export const exportMarkdown = (view: ReportView) => toMarkdown(view.scan!.report!);

export function downloadText(filename: string, text: string, mime = "application/json") {
  const url = URL.createObjectURL(new Blob([text], { type: mime }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
