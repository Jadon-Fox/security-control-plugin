#!/usr/bin/env node
import { promises as fs } from "node:fs";
import { parseArgs } from "node:util";
import { ALL_CHECKS } from "./checks.ts";
import { run as exec } from "./exec.ts";
import { allFindings, AVENUE_CODES, severityRank } from "./model.ts";
import type { Report, RunEvent, Severity } from "./model.ts";
import { toMarkdown } from "./report-md.ts";
import { redact } from "./redact.ts";
import { runProfile } from "./runner.ts";
import { toSarif } from "./sarif.ts";
import { readTail } from "./scanners/logs.ts";
import { readHostFacts } from "./scanners/host.ts";
import { summarize } from "./summary.ts";
import { AuthorizationError, makeTarget } from "./target.ts";

const USAGE = `scc: authorized self-recon

  scc scan   [--root DIR] [--origin URL] [--kind app|host|both] [--owned H,H]
             [--online] [--log FILE]... [--port N]... [--expected-port N]...
             [--format text|json|sarif|md] [--out FILE] [--events FILE] [--fail-on SEVERITY]
  scc host   [same flags; shorthand for --kind host]
  scc tail   [--log FILE]... [--lines N]       recent redacted log lines (JSON)
  scc doctor                                    host facts and which tools are installed

Probes only owned hosts (default: loopback). --online enables checks that send
dependency names to osv.dev / the npm registry. Exit: 0 ok, 1 findings at or
above --fail-on, 2 usage error, 3 a check errored, 4 target not authorized.
`;

const SEVERITIES = ["critical", "high", "medium", "low", "info"] as const;

function usage(msg?: string): never {
  if (msg) console.error(`scc: ${msg}\n`);
  console.error(USAGE);
  process.exit(2);
}

function text(report: Report): string {
  const s = summarize(report);
  const lines = [`score ${s.score} (${s.grade}) · coverage ${Math.round(s.coverage * 100)}% · ${s.checks.ran} ran, ${s.checks.skipped} skipped, ${s.checks.error} errored`];
  const findings = allFindings(report).sort((a, b) => severityRank(a.severity) - severityRank(b.severity));
  for (const f of findings) {
    const ev = f.evidence[0];
    lines.push(`[${f.severity.padEnd(8)}] ${f.ruleId}  ${f.title}${ev?.file ? `  (${ev.file}${ev.line ? `:${ev.line}` : ""})` : ""}`);
  }
  for (const code of AVENUE_CODES) {
    for (const c of report.avenues[code].checks) {
      if (c.status === "skipped") lines.push(`  skipped ${c.checkId}: ${c.detail}`);
      if (c.status === "error") lines.push(`  ERROR   ${c.checkId}: ${c.error}`);
    }
  }
  return lines.join("\n") + "\n";
}

async function main(): Promise<number> {
  const [cmd, ...rest] = process.argv.slice(2);
  if (!cmd || cmd === "-h" || cmd === "--help") usage();

  const { values } = parseArgs({
    args: rest,
    allowPositionals: false,
    options: {
      root: { type: "string" }, origin: { type: "string" }, kind: { type: "string" }, owned: { type: "string" },
      online: { type: "boolean" }, log: { type: "string", multiple: true }, port: { type: "string", multiple: true },
      "expected-port": { type: "string", multiple: true }, format: { type: "string" }, out: { type: "string" },
      events: { type: "string" }, "fail-on": { type: "string" }, lines: { type: "string" },
    },
  });

  if (cmd === "doctor") {
    const facts = await readHostFacts({ hostRoot: "/" });
    const v = await exec("npm", ["--version"]);
    console.log(JSON.stringify({ host: facts, node: process.version, npm: v.missing ? null : v.stdout.trim(), checks: ALL_CHECKS.map((c) => `${c.avenue}:${c.id}`) }, null, 2));
    return 0;
  }
  if (cmd === "tail") {
    console.log(JSON.stringify(await readTail({ logFiles: values.log ?? [] }, Number(values.lines ?? 100)), null, 2));
    return 0;
  }
  if (cmd !== "scan" && cmd !== "host") usage(`unknown command "${cmd}"`);

  const kind = (cmd === "host" ? "host" : values.kind ?? "both") as "app" | "host" | "both";
  if (!["app", "host", "both"].includes(kind)) usage(`--kind must be app, host or both`);
  const format = values.format ?? "text";
  if (!["text", "json", "sarif", "md"].includes(format)) usage(`--format must be text, json, sarif or md`);
  const failOn = values["fail-on"] as Severity | undefined;
  if (failOn && !(SEVERITIES as readonly string[]).includes(failOn)) usage(`--fail-on must be one of ${SEVERITIES.join(", ")}`);
  const nums = (xs: string[] | undefined) => (xs ?? []).map((x) => { const n = Number(x); if (!Number.isInteger(n) || n < 1 || n > 65535) usage(`bad port "${x}"`); return n; });

  let target;
  try {
    target = makeTarget({ kind, root: values.root ?? process.cwd(), origin: values.origin, owned: values.owned?.split(",").map((s) => s.trim()).filter(Boolean) });
  } catch (e) {
    if (e instanceof AuthorizationError) { console.error(`scc: ${e.message}`); return 4; }
    throw e;
  }

  const eventsFile = values.events;
  if (eventsFile) await fs.writeFile(eventsFile, "");
  const pending: Promise<void>[] = [];
  const onEvent = (e: RunEvent) => { if (eventsFile) pending.push(fs.appendFile(eventsFile, JSON.stringify(e) + "\n")); };

  const report = await runProfile(target, {
    online: values.online ?? false,
    logFiles: values.log ?? [],
    ports: values.port ? nums(values.port) : undefined,
    expectedPorts: nums(values["expected-port"]),
    onEvent,
  });
  await Promise.all(pending);

  const out = format === "json" ? JSON.stringify(report, null, 2) + "\n"
    : format === "sarif" ? JSON.stringify(toSarif(report), null, 2) + "\n"
    : format === "md" ? toMarkdown(report)
    : text(report);
  if (values.out) await fs.writeFile(values.out, out); else process.stdout.write(out);

  if (AVENUE_CODES.some((c) => report.avenues[c].checks.some((k) => k.status === "error"))) return 3;
  if (failOn && allFindings(report).some((f) => severityRank(f.severity) <= severityRank(failOn))) return 1;
  return 0;
}

main().then((code) => process.exit(code), (e) => { console.error(`scc: ${redact(e instanceof Error ? e.message : String(e))}`); process.exit(3); });
