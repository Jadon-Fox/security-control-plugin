// scc:allow-file (contains scanner fixtures or pattern definitions)
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { type Check, type CheckResult, mk, skip, type ScanContext } from "../check.ts";
import { run as exec } from "../exec.ts";
import { readScannable, readText, walk } from "../fswalk.ts";
import type { Finding } from "../model.ts";
import { SECRET_PATTERNS } from "../secret-patterns.ts";

const ALLOW_MARKER = "scc:allow";
const SKIP_FILES = new Set(["package-lock.json", "pnpm-lock.yaml", "yarn.lock", "bun.lock"]);
const TEXT_EXT = /\.(?:[cm]?[jt]sx?|json|ya?ml|toml|env|sh|bash|zsh|py|go|rs|rb|java|kt|php|sql|md|txt|conf|ini|properties|html|css)$/i;

function isCandidate(name: string): boolean {
  if (SKIP_FILES.has(name)) return false;
  return TEXT_EXT.test(name) || name.startsWith(".env") || name === "Dockerfile";
}

async function builtin(ctx: ScanContext): Promise<CheckResult> {
  const files = await walk(ctx.target.root, { match: isCandidate });
  const findings: Finding[] = [];
  for (const rel of files) {
    const text = await readScannable(ctx.target.root, rel);
    if (text === null) continue;
    const counts = new Map<string, number>();
    const lines = text.split("\n");
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]!;
      if (line.includes(ALLOW_MARKER)) continue;
      for (const p of SECRET_PATTERNS) {
        if (!new RegExp(p.re.source, p.re.flags).test(line)) continue;
        // Index within (file, rule) keeps the fingerprint independent of line
        // numbers and of the secret's own value.
        const n = (counts.get(p.id) ?? 0) + 1;
        counts.set(p.id, n);
        findings.push(mk(ctx, {
          ruleId: `SECR-${p.id}`, avenue: "SECR", severity: p.severity, confidence: "likely",
          title: `${p.name} in ${rel}`, subject: `${rel}|${p.id}|${n}`,
          evidence: [{ tool: "scc-secrets", observed: line.trim().slice(0, 160), file: rel, line: i + 1 }],
          remediation: "Remove it from source, rotate the credential, and load it from server-only config.",
          refs: ["owasp:2025:A04", "cwe:798"],
        }));
      }
    }
  }
  return { findings };
}

async function envFiles(ctx: ScanContext): Promise<CheckResult> {
  const names = (await fs.readdir(ctx.target.root).catch(() => [] as string[])).filter(
    (n) => /^\.env(?:\..+)?$/.test(n) && !/\.(?:example|sample|template)$/.test(n),
  );
  if (names.length === 0) return { findings: [] };
  const ignore = ((await readText(ctx.target.root, ".gitignore")) ?? "").split("\n").map((l) => l.trim());
  const covered = (n: string) => ignore.some((g) => g === n || g === ".env*" || g === ".env.*" || g === ".env");
  const findings = names.map((n) =>
    mk(ctx, {
      ruleId: "SECR-env-file", avenue: "SECR", severity: covered(n) ? "low" : "medium", confidence: "heuristic",
      title: covered(n) ? `${n} exists (git-ignored)` : `${n} exists and is not git-ignored`, subject: n,
      evidence: [{ tool: "scc-secrets", observed: `${n} present in scan root`, file: n }],
      remediation: "Keep real secrets out of the repository; ignore env files and inject config at deploy time.",
      refs: ["owasp:2025:A02", "cwe:540"],
    }),
  );
  return { findings };
}

async function clientEnv(ctx: ScanContext): Promise<CheckResult> {
  const files = await walk(ctx.target.root, { match: (n) => /\.(?:[cm]?[jt]sx?|env.*)$/.test(n) || n.startsWith(".env") });
  const re = /\bVITE_[A-Z0-9_]*(?:SECRET|TOKEN|PASSWORD|PRIVATE|API_KEY)[A-Z0-9_]*\b/g;
  const findings: Finding[] = [];
  for (const rel of files) {
    const text = await readScannable(ctx.target.root, rel);
    if (text === null) continue;
    const seen = new Set<string>();
    text.split("\n").forEach((line, i) => {
      if (line.includes(ALLOW_MARKER)) return;
      for (const m of line.matchAll(re)) {
        if (seen.has(m[0])) continue;
        seen.add(m[0]);
        findings.push(mk(ctx, {
          ruleId: "SECR-client-env", avenue: "SECR", severity: "high", confidence: "likely",
          title: `${m[0]} is exposed to the browser bundle`, subject: `${rel}|${m[0]}`,
          evidence: [{ tool: "scc-secrets", observed: `variable name ${m[0]} (VITE_ prefix ships to clients)`, file: rel, line: i + 1 }],
          remediation: "Only VITE_-prefix values that are safe to publish; move secrets to server-only env.",
          refs: ["owasp:2025:A04", "cwe:200"],
        }));
      }
    });
  }
  return { findings };
}

interface GitleaksRecord {
  RuleID?: string;
  Description?: string;
  File?: string;
  StartLine?: number;
}

/** Only structural fields are read; the Secret/Match fields are never touched. */
export function parseGitleaks(json: string): { ruleId: string; description: string; file: string; line: number }[] {
  const data = JSON.parse(json) as GitleaksRecord[] | null;
  return (data ?? []).map((r) => ({
    ruleId: r.RuleID ?? "unknown",
    description: r.Description ?? "secret detected",
    file: r.File ?? "",
    line: r.StartLine ?? 0,
  }));
}

async function gitleaks(ctx: ScanContext): Promise<CheckResult> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "scc-gitleaks-"));
  const report = path.join(dir, "report.json");
  try {
    const args = ["detect", "--no-git", "--source", ctx.target.root, "--report-format", "json", "--report-path", report, "--redact", "--exit-code", "0", "--no-banner"];
    const r = await exec("gitleaks", args, { timeoutMs: 120_000 });
    if (r.missing) return skip("tool-missing", "gitleaks not installed (built-in scanner still ran)");
    if (r.code !== 0) throw new Error(`gitleaks exited ${r.code}: ${r.stderr.trim().slice(0, 200)}`);
    const json = await fs.readFile(report, "utf8").catch(() => "[]");
    const counts = new Map<string, number>();
    const findings = parseGitleaks(json).map((g) => {
      const key = `${g.file}|${g.ruleId}`;
      const n = (counts.get(key) ?? 0) + 1;
      counts.set(key, n);
      return mk(ctx, {
        ruleId: `SECR-gitleaks-${g.ruleId}`, avenue: "SECR", severity: "high", confidence: "likely",
        title: `${g.description} in ${g.file}`, subject: `${key}|${n}`,
        evidence: [{ tool: "gitleaks", argv: args, observed: `${g.description} (${g.ruleId})`, file: g.file, line: g.line }],
        remediation: "Remove it from source, rotate the credential, and load it from server-only config.",
        refs: ["owasp:2025:A04", "cwe:798"],
      });
    });
    return { findings };
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
}

export const checks: Check[] = [
  { id: "secrets.builtin", avenue: "SECR", scope: "app", run: builtin },
  { id: "secrets.env-files", avenue: "SECR", scope: "app", run: envFiles },
  { id: "secrets.client-env", avenue: "SECR", scope: "app", run: clientEnv },
  { id: "secrets.gitleaks", avenue: "SECR", scope: "app", run: gitleaks },
];
