import { promises as fs } from "node:fs";
import { type Check, type CheckResult, mk, skip, type ScanContext } from "../check.ts";
import { run as exec } from "../exec.ts";
import type { Finding } from "../model.ts";
import { redact } from "../redact.ts";
import { SECRET_PATTERNS } from "../secret-patterns.ts";

export interface TailSource {
  source: string;
  /** Redacted. Raw log text never leaves this module. */
  lines: string[];
  note?: string;
}

/** Read recent lines from the configured log files and the journal, redacted. */
export async function readTail(ctx: Pick<ScanContext, "logFiles">, maxLines = 100): Promise<TailSource[]> {
  const out: TailSource[] = [];
  for (const file of ctx.logFiles) {
    try {
      const text = await fs.readFile(file, "utf8");
      out.push({ source: file, lines: text.split("\n").filter(Boolean).slice(-maxLines).map(redact) });
    } catch (e) {
      out.push({ source: file, lines: [], note: `unreadable: ${e instanceof Error ? e.message : String(e)}` });
    }
  }
  const j = await exec("journalctl", ["-n", String(Math.min(maxLines, 300)), "--no-pager", "-o", "cat"], { timeoutMs: 5000 });
  if (!j.missing) {
    if (j.code === 0 && j.stdout.trim()) out.push({ source: "journalctl", lines: j.stdout.split("\n").filter(Boolean).map(redact) });
    else out.push({ source: "journalctl", lines: [], note: j.stderr.trim().slice(0, 160) || "no readable journal entries (add the user to the systemd-journal group)" });
  }
  return out;
}

async function secretsInLogs(ctx: ScanContext): Promise<CheckResult> {
  const findings: Finding[] = [];
  let sources = 0;
  for (const file of ctx.logFiles) {
    let text: string;
    try {
      text = await fs.readFile(file, "utf8");
    } catch {
      continue;
    }
    sources++;
    const counts = new Map<string, number>();
    text.split("\n").forEach((line, i) => {
      for (const p of SECRET_PATTERNS) {
        if (!new RegExp(p.re.source, p.re.flags).test(line)) continue;
        const n = (counts.get(p.id) ?? 0) + 1;
        counts.set(p.id, n);
        findings.push(mk(ctx, {
          ruleId: `TAIL-secret-in-log`, avenue: "TAIL", severity: "high", confidence: "likely",
          title: `${p.name} written to ${file}`, subject: `${file}|${p.id}|${n}`,
          evidence: [{ tool: "scc-logs", observed: line.trim().slice(0, 160), file, line: i + 1 }],
          remediation: "Stop logging the value, redact at the logger, and rotate the credential.", refs: ["owasp:2025:A09", "cwe:532"],
        }));
      }
    });
  }
  if (sources === 0) return skip("not-applicable", ctx.logFiles.length ? "none of the configured log files were readable" : "no log files configured (pass --log <file>)");
  return { findings };
}

export const checks: Check[] = [{ id: "logs.secrets", avenue: "TAIL", scope: "app", run: secretsInLogs }];
