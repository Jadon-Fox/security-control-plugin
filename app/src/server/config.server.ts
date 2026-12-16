import path from "node:path";

/**
 * Server-side scan configuration. Nothing here is client-supplied: the browser
 * only ever picks one of the labels below.
 *
 *   SCC_ROOTS          comma-separated absolute project directories this console may scan
 *   SCC_ALLOWED_USERS  comma-separated user ids allowed to start scans and triage
 *   SCC_ORIGIN         loopback or owned origin to probe, e.g. http://127.0.0.1:8080
 *   SCC_OWNED          extra owned hosts, comma-separated (default: loopback only)
 *   SCC_LOGS           comma-separated log files to scan for secrets
 *   SCC_CLI            path to core/src/cli.ts (default: ../core/src/cli.ts)
 *   SCC_ALLOW_ONLINE   "1" lets a scan use osv.dev / the npm registry
 *
 * With SCC_ROOTS or SCC_ALLOWED_USERS unset, scanning is off and the console
 * only shows stored reports. A deployment gets that by default.
 */
export interface ScanConfig {
  roots: { label: string; path: string }[];
  allowedUsers: readonly string[];
  origin?: string;
  owned: string[];
  logs: string[];
  cli: string;
  allowOnline: boolean;
}

function list(v: string | undefined): string[] {
  return (v ?? "").split(",").map((s) => s.trim()).filter(Boolean);
}

export function readConfig(env: NodeJS.ProcessEnv = process.env): ScanConfig {
  const roots = list(env.SCC_ROOTS)
    .filter((p) => path.isAbsolute(p))
    .map((p) => ({ label: path.basename(p) || p, path: path.normalize(p) }));
  const labels = new Set<string>();
  for (const r of roots) {
    // Disambiguate equal basenames so a label always maps to exactly one path.
    let l = r.label;
    for (let i = 2; labels.has(l); i++) l = `${r.label}-${i}`;
    r.label = l;
    labels.add(l);
  }
  return {
    roots,
    allowedUsers: list(env.SCC_ALLOWED_USERS),
    origin: env.SCC_ORIGIN?.trim() || undefined,
    owned: list(env.SCC_OWNED),
    logs: list(env.SCC_LOGS).filter((p) => path.isAbsolute(p)),
    cli: env.SCC_CLI?.trim() || path.resolve(process.cwd(), "../core/src/cli.ts"),
    allowOnline: env.SCC_ALLOW_ONLINE === "1",
  };
}

export function canScan(cfg: ScanConfig, userId: string): boolean {
  return cfg.roots.length > 0 && cfg.allowedUsers.includes(userId);
}
