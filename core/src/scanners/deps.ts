import { promises as fs } from "node:fs";
import path from "node:path";
import { type Check, type CheckResult, mk, skip, type ScanContext } from "../check.ts";
import { run as exec } from "../exec.ts";
import { readText, walk } from "../fswalk.ts";
import type { Finding, Severity } from "../model.ts";

const REFS = ["owasp:2025:A03"];
const REGISTRY = /^https:\/\/registry\.(?:npmjs\.org|yarnpkg\.com)\//;

interface LockPackage {
  version?: string;
  resolved?: string;
  integrity?: string;
  hasInstallScript?: boolean;
  link?: boolean;
}

async function lockfile(ctx: ScanContext): Promise<CheckResult> {
  const root = ctx.target.root;
  const locks = await walk(root, { match: (n) => n === "package-lock.json", maxBytes: 50_000_000 });
  const manifests = await walk(root, { match: (n) => n === "package.json" });
  const findings: Finding[] = [];

  for (const m of manifests) {
    const dir = path.posix.dirname(m);
    const siblings = await fs.readdir(path.join(root, dir)).catch(() => [] as string[]);
    const anyLock = siblings.some((s) => ["package-lock.json", "pnpm-lock.yaml", "yarn.lock", "bun.lock"].includes(s));
    const pkg = JSON.parse((await readText(root, m)) ?? "{}") as { dependencies?: object; devDependencies?: object };
    const hasDeps = Object.keys(pkg.dependencies ?? {}).length + Object.keys(pkg.devDependencies ?? {}).length > 0;
    if (hasDeps && !anyLock) {
      findings.push(mk(ctx, {
        ruleId: "SUPP-no-lockfile", avenue: "SUPP", severity: "medium", confidence: "verified",
        title: `${m} declares dependencies but has no lockfile`, subject: m,
        evidence: [{ tool: "scc-deps", observed: `no lockfile next to ${m}`, file: m }],
        remediation: "Commit a lockfile so installs are reproducible and auditable.", refs: [...REFS, "cwe:1357"],
      }));
    }
  }

  for (const lock of locks) {
    const parsed = JSON.parse((await readText(root, lock)) ?? "{}") as { packages?: Record<string, LockPackage> };
    const scripts: string[] = [];
    for (const [p, meta] of Object.entries(parsed.packages ?? {})) {
      if (p === "" || meta.link) continue;
      const name = p.replace(/^.*node_modules\//, "");
      if (meta.resolved?.startsWith("http://")) {
        findings.push(mk(ctx, {
          ruleId: "SUPP-insecure-source", avenue: "SUPP", severity: "high", confidence: "verified",
          title: `${name} is fetched over plain HTTP`, subject: `${lock}|${name}`,
          evidence: [{ tool: "scc-deps", observed: `${name} resolved from an http:// URL`, file: lock }],
          remediation: "Install from an HTTPS registry only.", refs: [...REFS, "cwe:319"],
        }));
      } else if (meta.resolved && !REGISTRY.test(meta.resolved)) {
        findings.push(mk(ctx, {
          ruleId: "SUPP-non-registry-source", avenue: "SUPP", severity: "low", confidence: "verified",
          title: `${name} comes from outside the public registry`, subject: `${lock}|${name}`,
          evidence: [{ tool: "scc-deps", observed: `${name} resolved from ${new URL(meta.resolved, "https://x").host}`, file: lock }],
          remediation: "Prefer published, versioned packages; pin non-registry sources to a commit and review them.", refs: REFS,
        }));
      }
      if (meta.resolved && REGISTRY.test(meta.resolved) && !meta.integrity) {
        findings.push(mk(ctx, {
          ruleId: "SUPP-no-integrity", avenue: "SUPP", severity: "medium", confidence: "verified",
          title: `${name} has no integrity hash`, subject: `${lock}|${name}`,
          evidence: [{ tool: "scc-deps", observed: `${name} lock entry lacks integrity`, file: lock }],
          remediation: "Regenerate the lockfile so every registry package carries an integrity hash.", refs: [...REFS, "cwe:494"],
        }));
      }
      if (meta.hasInstallScript) scripts.push(name);
    }
    if (scripts.length) {
      findings.push(mk(ctx, {
        ruleId: "SUPP-install-scripts", avenue: "SUPP", severity: "info", confidence: "verified",
        title: `${scripts.length} packages run install scripts`, subject: lock,
        evidence: [{ tool: "scc-deps", observed: scripts.slice(0, 20).join(", ") + (scripts.length > 20 ? ", …" : ""), file: lock }],
        remediation: "Install with --ignore-scripts in CI and review packages that need scripts.", refs: REFS,
      }));
    }
  }
  return { findings };
}

function cvssToSeverity(score: number | null): Severity {
  if (score === null) return "medium";
  if (score >= 9) return "critical";
  if (score >= 7) return "high";
  if (score >= 4) return "medium";
  return "low";
}

interface OsvJson {
  results?: {
    source?: { path?: string };
    packages?: {
      package?: { name?: string; version?: string; ecosystem?: string };
      vulnerabilities?: { id?: string; aliases?: string[] }[];
      groups?: { ids?: string[]; max_severity?: string }[];
    }[];
  }[];
}

export interface OsvHit {
  name: string;
  version: string;
  ecosystem: string;
  ids: string[];
  aliases: string[];
  score: number | null;
  source: string;
}

export function parseOsv(json: string): OsvHit[] {
  const data = JSON.parse(json) as OsvJson;
  const hits: OsvHit[] = [];
  for (const res of data.results ?? []) {
    for (const pkg of res.packages ?? []) {
      for (const g of pkg.groups ?? []) {
        const ids = g.ids ?? [];
        const aliases = (pkg.vulnerabilities ?? []).filter((v) => v.id && ids.includes(v.id)).flatMap((v) => v.aliases ?? []);
        const score = g.max_severity && !Number.isNaN(Number(g.max_severity)) ? Number(g.max_severity) : null;
        hits.push({
          name: pkg.package?.name ?? "unknown", version: pkg.package?.version ?? "?", ecosystem: pkg.package?.ecosystem ?? "?",
          ids, aliases: [...new Set(aliases)], score, source: res.source?.path ?? "",
        });
      }
    }
  }
  return hits;
}

async function osv(ctx: ScanContext): Promise<CheckResult> {
  if (!ctx.online) return skip("out-of-scope", "network disabled: osv-scanner queries osv.dev with your dependency names and versions; pass --online");
  const args = ["scan", "source", "-r", ctx.target.root, "--format", "json"];
  const r = await exec("osv-scanner", args, { timeoutMs: 180_000, maxBufferBytes: 64 * 1024 * 1024 });
  if (r.missing) return skip("tool-missing", "osv-scanner not installed");
  // v2 exit codes: 0 clean, 1 vulnerabilities found, 128 no packages found.
  if (r.code === 128) return skip("not-applicable", "osv-scanner found no package sources");
  if (r.code !== 0 && r.code !== 1) throw new Error(`osv-scanner exited ${r.code}: ${r.stderr.trim().slice(0, 200)}`);
  const findings = parseOsv(r.stdout).map((h) =>
    mk(ctx, {
      ruleId: "SUPP-osv-vulnerability", avenue: "SUPP", severity: cvssToSeverity(h.score), confidence: "verified",
      title: `${h.name}@${h.version} has known vulnerability ${h.ids[0] ?? ""}`.trim(), subject: `${h.ecosystem}:${h.name}@${h.version}|${h.ids[0] ?? ""}`,
      evidence: [{ tool: "osv-scanner", argv: args, observed: `${h.ids.join(", ")}${h.score === null ? "" : ` (CVSS ${h.score.toFixed(1)})`}`, file: path.basename(h.source) }],
      remediation: "Upgrade to a fixed version (see the advisory) or replace the package.", refs: [...REFS, ...h.aliases.map((a) => `cve:${a}`)],
    }),
  );
  return { findings };
}

interface NpmAuditJson {
  vulnerabilities?: Record<string, { name?: string; severity?: string; range?: string; fixAvailable?: boolean | object; via?: unknown[] }>;
}

const NPM_SEV: Record<string, Severity> = { critical: "critical", high: "high", moderate: "medium", low: "low", info: "info" };

export function parseNpmAudit(json: string): { name: string; severity: Severity; range: string; fixable: boolean; direct: string[] }[] {
  const data = JSON.parse(json) as NpmAuditJson;
  return Object.entries(data.vulnerabilities ?? {}).map(([name, v]) => ({
    name,
    severity: NPM_SEV[v.severity ?? ""] ?? "medium",
    range: v.range ?? "",
    fixable: Boolean(v.fixAvailable),
    direct: (v.via ?? []).filter((x): x is { title: string } => typeof x === "object" && x !== null && "title" in x).map((x) => x.title).slice(0, 3),
  }));
}

async function npmAudit(ctx: ScanContext): Promise<CheckResult> {
  if (!ctx.online) return skip("out-of-scope", "network disabled: npm audit sends your dependency tree to the registry; pass --online");
  const locks = await walk(ctx.target.root, { match: (n) => n === "package-lock.json" });
  const top = locks.find((l) => !l.includes("/")) ?? locks[0];
  if (!top) return skip("not-applicable", "no package-lock.json");
  const cwd = path.join(ctx.target.root, path.posix.dirname(top));
  const args = ["audit", "--json"];
  const r = await exec("npm", args, { cwd, timeoutMs: 120_000, maxBufferBytes: 32 * 1024 * 1024 });
  if (r.missing) return skip("tool-missing", "npm not installed");
  if (r.code !== 0 && r.code !== 1) throw new Error(`npm audit exited ${r.code}: ${r.stderr.trim().slice(0, 200)}`);
  const findings = parseNpmAudit(r.stdout).map((v) =>
    mk(ctx, {
      ruleId: "SUPP-npm-audit", avenue: "SUPP", severity: v.severity, confidence: "verified",
      title: `${v.name} ${v.range} is vulnerable`, subject: `npm:${v.name}|${top}`,
      evidence: [{ tool: "npm", argv: args, observed: `${v.severity}${v.direct.length ? `: ${v.direct.join("; ")}` : ""}${v.fixable ? " (fix available)" : ""}`, file: top }],
      remediation: v.fixable ? "Run npm audit fix, or upgrade the named package." : "No automatic fix; upgrade manually or replace the package.", refs: REFS,
    }),
  );
  return { findings };
}

export const checks: Check[] = [
  { id: "deps.lockfile", avenue: "SUPP", scope: "app", run: lockfile },
  { id: "deps.osv", avenue: "SUPP", scope: "app", run: osv },
  { id: "deps.npm-audit", avenue: "SUPP", scope: "app", run: npmAudit },
];
