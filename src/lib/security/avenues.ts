export type Severity = "critical" | "high" | "medium" | "low" | "info";

export type AgentStatus = "idle" | "queued" | "running" | "done" | "error";

export type SecurityAvenue = {
  id: string;
  code: string;
  name: string;
  layer: string;
  depth: string;
  checks: string[];
};

export type Finding = {
  id: string;
  avenue: string;
  severity: Severity;
  title: string;
  evidence: string;
  remediation: string;
  status: "open" | "mitigated" | "accepted";
};

export const AVENUES: SecurityAvenue[] = [
  {
    id: "01",
    code: "SURF",
    name: "Attack Surface",
    layer: "L1 Surface",
    depth: "Routes, APIs, dead endpoints, admin paths",
    checks: ["Route inventory", "Public vs gated", "API matrix", "Asset map"],
  },
  {
    id: "02",
    code: "AUTH",
    name: "AuthN / AuthZ",
    layer: "L2 Identity",
    depth: "Sessions, IDOR, CSRF, broker misuse",
    checks: ["Session cookies", "authMiddleware scope", "IDOR probes", "Logout"],
  },
  {
    id: "03",
    code: "INJT",
    name: "Injection & XSS",
    layer: "L3 Input",
    depth: "DOM XSS, SQL, path, command sinks",
    checks: ["dangerouslySetInnerHTML", "SQL templates", "Path joins", "Open redirects"],
  },
  {
    id: "04",
    code: "SECR",
    name: "Secrets & Config",
    layer: "L4 Secrets",
    depth: "Client leaks, env, hardcoded keys",
    checks: ["Secret regex", "VITE_ overshare", "Source maps", "Committed keys"],
  },
  {
    id: "05",
    code: "SUPP",
    name: "Supply Chain",
    layer: "L5 Supply",
    depth: "CVEs, lockfile, install scripts",
    checks: ["npm audit", "Lockfile integrity", "Postinstall", "Dead deps"],
  },
  {
    id: "06",
    code: "NETW",
    name: "Network & Transport",
    layer: "L6 Network",
    depth: "Self-nmap, headers, CORS, cookies",
    checks: ["Listeners", "Port probe", "Security headers", "CORS"],
  },
  {
    id: "07",
    code: "DATA",
    name: "Data Protection",
    layer: "L7 Data",
    depth: "PII scope, retention, storage",
    checks: ["user_id scoping", "PII fields", "Client storage", "Exports"],
  },
  {
    id: "08",
    code: "CLNT",
    name: "Client Security",
    layer: "L8 Client",
    depth: "CSP, postMessage, tokens, SRI",
    checks: ["CSP", "Frame ancestors", "localStorage tokens", "Third-party scripts"],
  },
  {
    id: "09",
    code: "SERV",
    name: "Server & Runtime",
    layer: "L9 Server",
    depth: "SSR leaks, SSRF, FS, rate limits",
    checks: ["Server-only imports", "SSRF sinks", "Error stacks", "Rate limits"],
  },
  {
    id: "10",
    code: "TAIL",
    name: "Catch the Tail",
    layer: "L10 Observe",
    depth: "Log hygiene, live stream, redaction",
    checks: ["Log secret grep", "Error UX", "Auth audit events", "Live tail"],
  },
];

export const SEVERITY_ORDER: Severity[] = ["critical", "high", "medium", "low", "info"];

export function severityRank(s: Severity): number {
  return SEVERITY_ORDER.indexOf(s);
}
