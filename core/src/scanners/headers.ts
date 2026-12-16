import { type Check, type CheckResult, mk, skip, type ScanContext } from "../check.ts";
import type { Finding } from "../model.ts";
import { assertOwned } from "../target.ts";

interface HeaderRule {
  header: string;
  severity: Finding["severity"];
  title: string;
  remediation: string;
  httpsOnly?: boolean;
}

const RULES: readonly HeaderRule[] = [
  { header: "content-security-policy", severity: "medium", title: "Missing Content-Security-Policy", remediation: "Send a CSP with a restrictive default-src; avoid 'unsafe-eval' in production." },
  { header: "x-content-type-options", severity: "low", title: "Missing X-Content-Type-Options", remediation: "Send X-Content-Type-Options: nosniff." },
  { header: "referrer-policy", severity: "low", title: "Missing Referrer-Policy", remediation: "Send Referrer-Policy: strict-origin-when-cross-origin or tighter." },
  { header: "permissions-policy", severity: "low", title: "Missing Permissions-Policy", remediation: "Disable powerful browser APIs the app does not use." },
  { header: "strict-transport-security", severity: "low", title: "Missing Strict-Transport-Security", remediation: "Send HSTS on HTTPS deployments.", httpsOnly: true },
];

function hasFrameProtection(h: Headers): boolean {
  const csp = h.get("content-security-policy") ?? "";
  return /frame-ancestors/i.test(csp) || h.has("x-frame-options");
}

async function fetchHeaders(url: URL): Promise<{ status: number; headers: Headers }> {
  const opts = { redirect: "manual" as const, signal: AbortSignal.timeout(5000) };
  try {
    const r = await fetch(url, { ...opts, method: "HEAD" });
    return { status: r.status, headers: r.headers };
  } catch {
    const r = await fetch(url, { ...opts, method: "GET" });
    return { status: r.status, headers: r.headers };
  }
}

async function run(ctx: ScanContext): Promise<CheckResult> {
  const origin = ctx.target.origin;
  if (!origin) return skip("out-of-scope", "no origin configured for this target");
  assertOwned(ctx.target, origin.hostname);

  let res;
  try {
    res = await fetchHeaders(origin);
  } catch (e) {
    return skip("out-of-scope", `origin not reachable: ${e instanceof Error ? e.message : String(e)}`);
  }
  const { headers } = res;
  const https = origin.protocol === "https:";
  const where = `${origin.origin}/`;
  const findings: Finding[] = [];
  const base = { tool: "http", argv: ["HEAD", where] };

  for (const rule of RULES) {
    if (rule.httpsOnly && !https) continue;
    if (!headers.has(rule.header)) {
      findings.push(mk(ctx, {
        ruleId: `NETW-header-${rule.header}`, avenue: "NETW", severity: rule.severity, confidence: "verified",
        title: rule.title, subject: `${origin.origin}|${rule.header}`,
        evidence: [{ ...base, observed: `${res.status} response had no ${rule.header}` }],
        remediation: rule.remediation, refs: ["owasp:2025:A02", "asvs:5.0.0:V3"],
      }));
    }
  }
  if (!hasFrameProtection(headers)) {
    findings.push(mk(ctx, {
      ruleId: "CLNT-frame-protection", avenue: "CLNT", severity: "medium", confidence: "verified",
      title: "No clickjacking protection (frame-ancestors / X-Frame-Options)", subject: `${origin.origin}|frame`,
      evidence: [{ ...base, observed: "neither CSP frame-ancestors nor X-Frame-Options present" }],
      remediation: "Send CSP frame-ancestors 'self' (or 'none') or X-Frame-Options.", refs: ["owasp:2025:A02", "cwe:1021"],
    }));
  }

  for (const cookie of headers.getSetCookie()) {
    const name = cookie.split("=")[0]?.trim() ?? "cookie";
    const lower = cookie.toLowerCase();
    const flags: string[] = [];
    if (!lower.includes("httponly")) flags.push("HttpOnly");
    if (https && !lower.includes("secure")) flags.push("Secure");
    if (!lower.includes("samesite")) flags.push("SameSite");
    if (flags.length) {
      findings.push(mk(ctx, {
        ruleId: "CLNT-cookie-flags", avenue: "CLNT", severity: flags.includes("HttpOnly") || flags.includes("Secure") ? "medium" : "low",
        confidence: "verified", title: `Cookie "${name}" missing ${flags.join(", ")}`, subject: `${origin.origin}|cookie|${name}`,
        evidence: [{ ...base, observed: `set-cookie ${name}=… without ${flags.join(", ")}` }],
        remediation: "Set HttpOnly, Secure (on HTTPS) and SameSite on session cookies.", refs: ["owasp:2025:A07", "cwe:1004"],
      }));
    }
  }

  const acao = headers.get("access-control-allow-origin");
  if (acao === "*") {
    const creds = headers.get("access-control-allow-credentials")?.toLowerCase() === "true";
    findings.push(mk(ctx, {
      ruleId: "NETW-cors-wildcard", avenue: "NETW", severity: creds ? "high" : "low", confidence: "verified",
      title: creds ? "CORS wildcard origin with credentials" : "CORS allows any origin", subject: `${origin.origin}|cors`,
      evidence: [{ ...base, observed: `access-control-allow-origin: *${creds ? ", allow-credentials: true" : ""}` }],
      remediation: "Allow only the specific origins that need access; never combine * with credentials.", refs: ["owasp:2025:A02", "cwe:942"],
    }));
  }

  for (const h of ["x-powered-by", "server"]) {
    const v = headers.get(h);
    if (v && /\d/.test(v)) {
      findings.push(mk(ctx, {
        ruleId: `NETW-disclosure-${h}`, avenue: "NETW", severity: "low", confidence: "verified",
        title: `Response discloses software version via ${h}`, subject: `${origin.origin}|${h}`,
        evidence: [{ ...base, observed: `${h}: ${v}` }],
        remediation: `Remove or genericize the ${h} header.`, refs: ["cwe:200"],
      }));
    }
  }
  return { findings };
}

export const checks: Check[] = [{ id: "headers.response", avenue: "NETW", scope: "app", run }];
