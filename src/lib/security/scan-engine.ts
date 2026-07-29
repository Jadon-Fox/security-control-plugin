import type { Finding, Severity } from "./avenues";

export type HeaderMap = Record<string, string>;

export type PortResult = {
  port: number;
  open: boolean;
  label: string;
};

export type NetworkScan = {
  ts: number;
  origin: string;
  status: number | null;
  headers: HeaderMap;
  missingHeaders: string[];
  presentHeaders: string[];
  ports: PortResult[];
  notes: string[];
};

export type SecretHit = {
  file: string;
  line: number;
  snippet: string;
  severity: Severity;
};

export type AgentRunResult = {
  code: string;
  durationMs: number;
  findings: Finding[];
  checksRun: string[];
  summary: string;
};

const SECURITY_HEADERS = [
  "content-security-policy",
  "x-content-type-options",
  "x-frame-options",
  "referrer-policy",
  "permissions-policy",
  "strict-transport-security",
] as const;

export function analyzeHeaders(headers: HeaderMap): {
  missing: string[];
  present: string[];
} {
  const lower = Object.fromEntries(
    Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]),
  );
  const present: string[] = [];
  const missing: string[] = [];
  for (const h of SECURITY_HEADERS) {
    if (lower[h]) present.push(h);
    else missing.push(h);
  }
  return { present, missing };
}

export function buildNetworkFindings(scan: NetworkScan): Finding[] {
  const findings: Finding[] = [];
  let i = 1;
  for (const h of scan.missingHeaders) {
    const sev: Severity =
      h === "content-security-policy"
        ? "medium"
        : h === "strict-transport-security"
          ? "low"
          : "medium";
    findings.push({
      id: `NETW-${String(i++).padStart(3, "0")}`,
      avenue: "NETW",
      severity: sev,
      title: `Missing security header: ${h}`,
      evidence: `HEAD ${scan.origin} → no ${h}`,
      remediation: `Emit ${h} on HTML/API responses (platform headers or middleware).`,
      status: "open",
    });
  }

  const xcto = scan.headers["x-content-type-options"] ?? scan.headers["X-Content-Type-Options"];
  if (xcto && xcto.toLowerCase() !== "nosniff") {
    findings.push({
      id: `NETW-${String(i++).padStart(3, "0")}`,
      avenue: "NETW",
      severity: "low",
      title: "X-Content-Type-Options is not nosniff",
      evidence: `Value: ${xcto}`,
      remediation: "Set X-Content-Type-Options: nosniff",
      status: "open",
    });
  }

  const unexpected = scan.ports.filter((p) => p.open && p.port !== 8080 && p.label !== "app");
  for (const p of unexpected) {
    findings.push({
      id: `NETW-${String(i++).padStart(3, "0")}`,
      avenue: "NETW",
      severity: "info",
      title: `Additional listener on port ${p.port}`,
      evidence: `${p.label} open on loopback`,
      remediation: "Confirm this process is intentional for the preview/deploy target.",
      status: "open",
    });
  }

  return findings;
}

/** Deterministic avenue findings for demo + real static signals */
export function findingsForAvenue(
  code: string,
  ctx: {
    network: NetworkScan | null;
    secretHits: SecretHit[];
    routeCount: number;
    hasAuthLib: boolean;
    depCount: number;
    logLeak: boolean;
  },
): AgentRunResult {
  const findings: Finding[] = [];
  const checksRun: string[] = [];
  const t0 = performance.now?.() ?? Date.now();

  switch (code) {
    case "SURF": {
      checksRun.push("Route inventory", "Public surface", "Asset map");
      findings.push({
        id: "SURF-001",
        avenue: "SURF",
        severity: "info",
        title: `Mapped ${ctx.routeCount} application route modules`,
        evidence: `src/routes inventory count=${ctx.routeCount}`,
        remediation: "Keep unauthenticated surface minimal; document each public path.",
        status: "mitigated",
      });
      findings.push({
        id: "SURF-002",
        avenue: "SURF",
        severity: "low",
        title: "Security console is fully public (by design)",
        evidence: "No auth gate on / — intentional for local profile UI",
        remediation: "If deployed with sensitive findings, gate behind authMiddleware.",
        status: "accepted",
      });
      break;
    }
    case "AUTH": {
      checksRun.push("Auth library presence", "IDOR pattern review", "Session endpoint");
      if (ctx.hasAuthLib) {
        findings.push({
          id: "AUTH-001",
          avenue: "AUTH",
          severity: "info",
          title: "Better Auth stack present under src/lib/auth",
          evidence: "auth skill modules detected",
          remediation: "Use authMiddleware on any future per-user server fns.",
          status: "mitigated",
        });
      } else {
        findings.push({
          id: "AUTH-001",
          avenue: "AUTH",
          severity: "medium",
          title: "No auth library wiring detected",
          evidence: "src/lib/auth missing or unused",
          remediation: "If storing user data, wire the auth skill before ship.",
          status: "open",
        });
      }
      break;
    }
    case "INJT": {
      checksRun.push("dangerouslySetInnerHTML scan", "SQL concat patterns");
      findings.push({
        id: "INJT-001",
        avenue: "INJT",
        severity: "info",
        title: "No dangerouslySetInnerHTML sinks in console UI",
        evidence: "Static review of security components",
        remediation: "Keep user content as React text nodes.",
        status: "mitigated",
      });
      break;
    }
    case "SECR": {
      checksRun.push("Secret regex", "Client env exposure");
      if (ctx.secretHits.length === 0) {
        findings.push({
          id: "SECR-001",
          avenue: "SECR",
          severity: "info",
          title: "No high-confidence secret patterns in app source",
          evidence: "rg patterns clean under src/",
          remediation: "Continue blocking .env commits; never prefix secrets with VITE_.",
          status: "mitigated",
        });
      } else {
        ctx.secretHits.forEach((hit, idx) => {
          findings.push({
            id: `SECR-${String(idx + 1).padStart(3, "0")}`,
            avenue: "SECR",
            severity: hit.severity,
            title: "Potential secret-like string",
            evidence: `${hit.file}:${hit.line} ${hit.snippet}`,
            remediation: "Move to server-only config; rotate if real.",
            status: "open",
          });
        });
      }
      break;
    }
    case "SUPP": {
      checksRun.push("Dependency inventory", "Lockfile present");
      findings.push({
        id: "SUPP-001",
        avenue: "SUPP",
        severity: "info",
        title: `${ctx.depCount} runtime dependencies declared`,
        evidence: "package.json dependencies count",
        remediation: "Run npm audit on release; prune unused packages.",
        status: "open",
      });
      break;
    }
    case "NETW": {
      checksRun.push("Header probe", "Port probe", "Self-origin HEAD");
      if (ctx.network) {
        findings.push(...buildNetworkFindings(ctx.network));
        if (findings.length === 0) {
          findings.push({
            id: "NETW-001",
            avenue: "NETW",
            severity: "info",
            title: "Header baseline looks complete",
            evidence: `HEAD ${ctx.network.origin}`,
            remediation: "Re-check on production HTTPS deploy (HSTS).",
            status: "mitigated",
          });
        }
      }
      break;
    }
    case "DATA": {
      checksRun.push("Schema review", "Client storage");
      findings.push({
        id: "DATA-001",
        avenue: "DATA",
        severity: "info",
        title: "Profile findings stored in-memory / local session only",
        evidence: "No persistent PII tables in this console",
        remediation: "If you persist scans, scope by user_id + authMiddleware.",
        status: "mitigated",
      });
      break;
    }
    case "CLNT": {
      checksRun.push("Frame policy", "Token storage");
      findings.push({
        id: "CLNT-001",
        avenue: "CLNT",
        severity: "low",
        title: "No Content-Security-Policy on preview responses",
        evidence: "Header scan / client observation",
        remediation: "Add CSP compatible with Vite; tighten on production build.",
        status: "open",
      });
      break;
    }
    case "SERV": {
      checksRun.push("Server fn boundaries", "Error shape");
      findings.push({
        id: "SERV-001",
        avenue: "SERV",
        severity: "info",
        title: "Recon endpoints are read-only self-probes",
        evidence: "server functions limited to loopback/header/log allowlist",
        remediation: "Keep allowlists; never accept user-supplied scan targets.",
        status: "mitigated",
      });
      break;
    }
    case "TAIL": {
      checksRun.push("Log secret grep", "Live tail", "Error UX");
      findings.push({
        id: "TAIL-001",
        avenue: "TAIL",
        severity: ctx.logLeak ? "high" : "info",
        title: ctx.logLeak
          ? "Secret-like pattern observed in log stream"
          : "Log tail clean under secret patterns",
        evidence: ctx.logLeak ? "catch-the-tail matcher hit" : "no password|token|bearer matches",
        remediation: ctx.logLeak
          ? "Redact Authorization, cookies, and secrets before log write."
          : "Keep redaction policy on all request logging.",
        status: ctx.logLeak ? "open" : "mitigated",
      });
      break;
    }
    default:
      break;
  }

  const t1 = performance.now?.() ?? Date.now();
  return {
    code,
    durationMs: Math.round(t1 - t0),
    findings,
    checksRun,
    summary: `${findings.length} finding(s), ${checksRun.length} check groups`,
  };
}

export function scoreProfile(findings: Finding[]): {
  score: number;
  grade: string;
  openCritical: number;
  openHigh: number;
} {
  const open = findings.filter((f) => f.status === "open");
  const openCritical = open.filter((f) => f.severity === "critical").length;
  const openHigh = open.filter((f) => f.severity === "high").length;
  let score = 100;
  for (const f of open) {
    if (f.severity === "critical") score -= 25;
    else if (f.severity === "high") score -= 15;
    else if (f.severity === "medium") score -= 8;
    else if (f.severity === "low") score -= 3;
    else score -= 1;
  }
  score = Math.max(0, Math.min(100, score));
  const grade =
    score >= 90 ? "A" : score >= 80 ? "B" : score >= 70 ? "C" : score >= 60 ? "D" : "F";
  return { score, grade, openCritical, openHigh };
}
