import { type Check, type CheckResult, mk, skip, type ScanContext } from "../check.ts";
import { run as exec } from "../exec.ts";
import type { Finding } from "../model.ts";
import { assertOwned } from "../target.ts";

export interface Listener {
  address: string;
  port: number;
}

/** Parse `ss -lntH` local-address column: 0.0.0.0:22, *:80, [::]:22, 127.0.0.53%lo:53. */
export function parseSs(stdout: string): Listener[] {
  const out: Listener[] = [];
  for (const line of stdout.split("\n")) {
    const cols = line.trim().split(/\s+/);
    if (cols.length < 5) continue;
    const local = cols[3] ?? "";
    const i = local.lastIndexOf(":");
    if (i < 0) continue;
    const port = Number(local.slice(i + 1));
    if (!Number.isInteger(port)) continue;
    const address = local.slice(0, i).replace(/^\[|\]$/g, "").replace(/%.*$/, "");
    out.push({ address, port });
  }
  return out;
}

export function isWildcard(address: string): boolean {
  return address === "*" || address === "0.0.0.0" || address === "::";
}

/** Parse nmap greppable output (`-oG -`) into open ports. */
export function parseNmapGrepable(stdout: string): number[] {
  const open: number[] = [];
  for (const line of stdout.split("\n")) {
    const m = line.match(/Ports:\s*(.*)$/);
    if (!m?.[1]) continue;
    for (const entry of m[1].split(",")) {
      const f = entry.trim().split("/");
      if (f[1] === "open" && Number.isInteger(Number(f[0]))) open.push(Number(f[0]));
    }
  }
  return open;
}

async function listeners(ctx: ScanContext): Promise<CheckResult> {
  const r = await exec("ss", ["-lntH"]);
  if (r.missing) return skip("tool-missing", "ss not installed (iproute2)");
  if (r.code !== 0) return skip("not-applicable", `ss exited ${r.code}: ${r.stderr.trim().slice(0, 120)}`);
  const seen = new Set<string>();
  const findings: Finding[] = [];
  for (const l of parseSs(r.stdout)) {
    if (!isWildcard(l.address) || ctx.expectedPorts.includes(l.port)) continue;
    const key = String(l.port);
    if (seen.has(key)) continue; // v4 + v6 wildcard is one exposure
    seen.add(key);
    findings.push(mk(ctx, {
      ruleId: "NETW-listener-all-interfaces", avenue: "NETW", severity: "low", confidence: "verified",
      title: `TCP port ${l.port} listens on all interfaces`, subject: `tcp:${l.port}`,
      evidence: [{ tool: "ss", argv: ["-lntH"], observed: `listening on ${l.address}:${l.port}` }],
      remediation: "Bind to 127.0.0.1 or a private interface unless this port must be reachable; firewall the rest.",
      refs: ["owasp:2025:A02"],
    }));
  }
  return { findings };
}

async function nmapOwned(ctx: ScanContext): Promise<CheckResult> {
  const host = ctx.target.origin?.hostname ?? "127.0.0.1";
  assertOwned(ctx.target, host);
  const args = ["-sT", "-Pn", "-p", ctx.ports.join(","), "-oG", "-", host];
  const r = await exec("nmap", args, { timeoutMs: 30_000 });
  if (r.missing) return skip("tool-missing", "nmap not installed");
  if (r.code !== 0) return skip("not-applicable", `nmap exited ${r.code}: ${r.stderr.trim().slice(0, 120)}`);
  const findings = parseNmapGrepable(r.stdout)
    .filter((p) => !ctx.expectedPorts.includes(p))
    .map((p) =>
      mk(ctx, {
        ruleId: "NETW-nmap-open-port", avenue: "NETW", severity: "info", confidence: "verified",
        title: `Port ${p} is open on ${host}`, subject: `${host}|tcp:${p}`,
        evidence: [{ tool: "nmap", argv: args, observed: `${p}/tcp open on ${host}` }],
        remediation: "Confirm this service is intentional; close or firewall it otherwise.", refs: ["owasp:2025:A02"],
      }),
    );
  return { findings };
}

export const checks: Check[] = [
  { id: "ports.listeners", avenue: "NETW", scope: "host", run: listeners },
  { id: "ports.nmap", avenue: "NETW", scope: "host", run: nmapOwned },
];
