// scc:allow-file (contains scanner fixtures or pattern definitions)
import { type Check, type CheckResult, mk, type ScanContext } from "../check.ts";
import { readScannable, readText, walk } from "../fswalk.ts";
import type { Finding } from "../model.ts";

const ALLOW = "scc:allow";
const isSource = (n: string) => /\.(?:[cm]?[jt]sx?)$/.test(n) && !/\.d\.ts$/.test(n);

function lineOf(text: string, index: number): number {
  return text.slice(0, index).split("\n").length;
}

/** scc:allow on the same line or the line above suppresses a finding. */
function allowed(lines: readonly string[], ln: number): boolean {
  return (lines[ln - 1] ?? "").includes(ALLOW) || (lines[ln - 2] ?? "").includes(ALLOW);
}

/** True when `col` sits after a // comment start (ignoring "://" in URLs). */
function inLineComment(line: string, col: number): boolean {
  const m = /(^|[^:])\/\//.exec(line);
  return m !== null && m.index + m[1]!.length <= col;
}

async function sources(ctx: ScanContext): Promise<{ rel: string; text: string }[]> {
  const out: { rel: string; text: string }[] = [];
  for (const rel of await walk(ctx.target.root, { match: isSource })) {
    const text = await readScannable(ctx.target.root, rel);
    if (text !== null) out.push({ rel, text });
  }
  return out;
}

/** createServerFn chains with no middleware at all, or none that looks like auth. */
async function serverFnAuth(ctx: ScanContext): Promise<CheckResult> {
  const findings: Finding[] = [];
  for (const { rel, text } of await sources(ctx)) {
    let n = 0;
    for (const m of text.matchAll(/\bcreateServerFn\s*\(/g)) {
      n++;
      const start = m.index ?? 0;
      const end = text.indexOf(".handler(", start);
      if (end === -1) continue;
      const chain = text.slice(start, end);
      if (chain.includes(ALLOW) || allowed(text.split("\n"), lineOf(text, start))) continue;
      const hasMw = /\.middleware\s*\(/.test(chain);
      const hasAuth = /\.middleware\s*\(\s*\[[^\]]*auth/i.test(chain);
      if (hasAuth) continue;
      findings.push(mk(ctx, {
        ruleId: hasMw ? "AUTH-server-fn-unrecognized-middleware" : "AUTH-server-fn-no-middleware", avenue: "AUTH",
        severity: hasMw ? "medium" : "high", confidence: hasMw ? "heuristic" : "likely",
        title: hasMw ? `Server function in ${rel} uses middleware that does not look like auth` : `Server function in ${rel} has no auth middleware`,
        subject: `${rel}|${n}`,
        evidence: [{ tool: "scc-static", observed: chain.replace(/\s+/g, " ").trim().slice(0, 140), file: rel, line: lineOf(text, start) }],
        remediation: "Add an auth middleware and scope data access by the verified user id; mark intentional public endpoints with scc:allow.",
        refs: ["owasp:2025:A01", "asvs:5.0.0:V8", "cwe:306"],
      }));
    }
  }
  return { findings };
}

interface Pattern {
  id: string;
  re: RegExp;
  severity: Finding["severity"];
  confidence: Finding["confidence"];
  title: string;
  remediation: string;
  refs: string[];
  avenue: "INJT" | "CLNT" | "SERV";
}

const PATTERNS: readonly Pattern[] = [
  { id: "INJT-eval", avenue: "INJT", re: /\beval\s*\(|\bnew Function\s*\(/g, severity: "high", confidence: "likely", title: "Dynamic code execution (eval / new Function)", remediation: "Remove dynamic evaluation; use a parser or a lookup table.", refs: ["owasp:2025:A05", "cwe:95"] },
  { id: "INJT-dangerously-set-inner-html", avenue: "INJT", re: /dangerouslySetInnerHTML/g, severity: "medium", confidence: "heuristic", title: "dangerouslySetInnerHTML sink", remediation: "Render as text, or sanitize with a vetted HTML sanitizer first.", refs: ["owasp:2025:A05", "cwe:79"] },
  { id: "INJT-inner-html", avenue: "INJT", re: /\.innerHTML\s*=(?!=)/g, severity: "medium", confidence: "heuristic", title: "Assignment to innerHTML", remediation: "Use textContent or a sanitizer.", refs: ["owasp:2025:A05", "cwe:79"] },
  { id: "INJT-command-injection", avenue: "INJT", re: /\bexec(?:Sync)?\s*\(\s*(?:`[^`]*\$\{|[^)\n]*["'`]\s*\+)/g, severity: "high", confidence: "likely", title: "Shell command built from a template or concatenation", remediation: "Use execFile with an argument array; never interpolate into a shell string.", refs: ["owasp:2025:A05", "cwe:78"] },
  { id: "INJT-sql-interpolation", avenue: "INJT", re: /\.(?:query|unsafe|raw)\s*\(\s*`[^`]*\$\{/g, severity: "high", confidence: "likely", title: "SQL string built with interpolation", remediation: "Use parameterized queries or the tagged-template client.", refs: ["owasp:2025:A05", "cwe:89"] },
  { id: "CLNT-token-in-localstorage", avenue: "CLNT", re: /localStorage\.setItem\s*\(\s*["'`][^"'`]*(?:token|secret|password|jwt)[^"'`]*["'`]/gi, severity: "medium", confidence: "likely", title: "Credential stored in localStorage", remediation: "Prefer HttpOnly cookies; sessionStorage narrows but does not remove the XSS risk.", refs: ["owasp:2025:A07", "cwe:922"] },
  { id: "CLNT-postmessage-wildcard", avenue: "CLNT", re: /\.postMessage\s*\([^;]*,\s*["']\*["']\s*\)/g, severity: "medium", confidence: "likely", title: "postMessage to any origin", remediation: "Pass an explicit target origin.", refs: ["owasp:2025:A01", "cwe:345"] },
  { id: "SERV-empty-catch", avenue: "SERV", re: /\bcatch\s*(?:\([^)]*\))?\s*\{\s*\}/g, severity: "low", confidence: "heuristic", title: "Exception swallowed by an empty catch block", remediation: "Handle or log the error; fail closed when it guards a security decision.", refs: ["owasp:2025:A10", "cwe:390"] },
  { id: "SERV-stack-to-client", avenue: "SERV", re: /(?:json|Response)\s*\([^)]*\.stack\b/g, severity: "medium", confidence: "likely", title: "Stack trace returned to the client", remediation: "Log the stack server-side and return a generic error.", refs: ["owasp:2025:A10", "cwe:209"] },
];

async function patterns(ctx: ScanContext, avenue: Pattern["avenue"]): Promise<CheckResult> {
  const findings: Finding[] = [];
  for (const { rel, text } of await sources(ctx)) {
    const lines = text.split("\n");
    for (const p of PATTERNS.filter((x) => x.avenue === avenue)) {
      let n = 0;
      for (const m of text.matchAll(new RegExp(p.re.source, p.re.flags))) {
        const ln = lineOf(text, m.index ?? 0);
        const col = (m.index ?? 0) - text.lastIndexOf("\n", (m.index ?? 0) - 1) - 1;
        if (allowed(lines, ln) || inLineComment(lines[ln - 1] ?? "", col)) continue;
        n++;
        findings.push(mk(ctx, {
          ruleId: p.id, avenue: p.avenue, severity: p.severity, confidence: p.confidence,
          title: `${p.title} in ${rel}`, subject: `${rel}|${p.id}|${n}`,
          evidence: [{ tool: "scc-static", observed: (lines[ln - 1] ?? "").trim().slice(0, 140), file: rel, line: ln }],
          remediation: p.remediation, refs: p.refs,
        }));
      }
    }
  }
  return { findings };
}

/** API route files that never mention a session, user or auth. */
async function apiRoutes(ctx: ScanContext): Promise<CheckResult> {
  const findings: Finding[] = [];
  for (const rel of await walk(ctx.target.root, { match: isSource })) {
    if (!/(?:^|\/)routes\/api\//.test(rel)) continue;
    const text = (await readScannable(ctx.target.root, rel)) ?? "scc:allow";
    if (text.includes(ALLOW) || /auth|session|requireUser|getUser|verify/i.test(text)) continue;
    findings.push(mk(ctx, {
      ruleId: "SURF-api-route-no-auth", avenue: "SURF", severity: "medium", confidence: "heuristic",
      title: `API route ${rel} shows no authentication or session handling`, subject: rel,
      evidence: [{ tool: "scc-static", observed: "no reference to auth, session, user or verification in the file", file: rel }],
      remediation: "Authenticate the caller, or mark an intentionally public endpoint with scc:allow.", refs: ["owasp:2025:A01", "cwe:306"],
    }));
  }
  return { findings };
}

/** Tables that have a user_id column, queried without user_id in the same SQL template. */
async function sqlScope(ctx: ScanContext): Promise<CheckResult> {
  const tables = new Set<string>();
  for (const rel of await walk(ctx.target.root, { match: (n) => n.endsWith(".sql") })) {
    const sql = (await readText(ctx.target.root, rel)) ?? "";
    for (const m of sql.matchAll(/create\s+table\s+(?:if\s+not\s+exists\s+)?(?:"?public"?\.)?"?(\w+)"?\s*\(([\s\S]*?)\)\s*;/gi)) {
      if (/\buser_id\b/i.test(m[2] ?? "")) tables.add((m[1] ?? "").toLowerCase());
    }
  }
  const findings: Finding[] = [];
  if (tables.size === 0) return { findings };
  for (const { rel, text } of await sources(ctx)) {
    let n = 0;
    for (const m of text.matchAll(/\bsql\s*`([^`]*)`/g)) {
      const q = m[1] ?? "";
      const hit = [...tables].find((t) => new RegExp(`\\b(?:from|join|update|into|delete\\s+from)\\s+"?(?:public\\.)?"?${t}\\b`, "i").test(q));
      if (!hit || /\buser_id\b/i.test(q)) continue;
      n++;
      const ln = lineOf(text, m.index ?? 0);
      findings.push(mk(ctx, {
        ruleId: "DATA-query-not-user-scoped", avenue: "DATA", severity: "high", confidence: "heuristic",
        title: `Query on "${hit}" in ${rel} is not scoped by user_id`, subject: `${rel}|${hit}|${n}`,
        evidence: [{ tool: "scc-static", observed: q.replace(/\s+/g, " ").trim().slice(0, 140), file: rel, line: ln }],
        remediation: "Add a user_id predicate from the verified session; never trust a client-sent id.", refs: ["owasp:2025:A01", "asvs:5.0.0:V8", "cwe:639"],
      }));
    }
  }
  return { findings };
}

export const checks: Check[] = [
  { id: "static.server-fn-auth", avenue: "AUTH", scope: "app", run: serverFnAuth },
  { id: "static.api-routes", avenue: "SURF", scope: "app", run: apiRoutes },
  { id: "static.injection", avenue: "INJT", scope: "app", run: (c) => patterns(c, "INJT") },
  { id: "static.client", avenue: "CLNT", scope: "app", run: (c) => patterns(c, "CLNT") },
  { id: "static.errors", avenue: "SERV", scope: "app", run: (c) => patterns(c, "SERV") },
  { id: "static.sql-scope", avenue: "DATA", scope: "app", run: sqlScope },
];
