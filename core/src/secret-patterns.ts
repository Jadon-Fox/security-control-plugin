// scc:allow-file (contains scanner fixtures or pattern definitions)
export interface SecretPattern {
  id: string;
  name: string;
  re: RegExp;
  severity: "critical" | "high";
}

/** Shared by the secrets scanner and by redaction so they never disagree. */
export const SECRET_PATTERNS: readonly SecretPattern[] = [
  { id: "private-key", name: "Private key block", re: /-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP )?PRIVATE KEY-----/g, severity: "critical" },
  { id: "aws-access-key", name: "AWS access key id", re: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g, severity: "critical" },
  { id: "github-token", name: "GitHub token", re: /\bgh[pousr]_[A-Za-z0-9]{36,}\b/g, severity: "critical" },
  { id: "slack-token", name: "Slack token", re: /\bxox[abprs]-[A-Za-z0-9-]{10,}\b/g, severity: "high" },
  { id: "stripe-live-key", name: "Stripe live key", re: /\bsk_live_[0-9A-Za-z]{16,}\b/g, severity: "critical" },
  { id: "google-api-key", name: "Google API key", re: /\bAIza[0-9A-Za-z_-]{35}\b/g, severity: "high" },
  { id: "jwt", name: "JSON Web Token", re: /\beyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g, severity: "high" },
  { id: "url-credentials", name: "Credentials embedded in a URL", re: /\b[a-z][a-z0-9+.-]*:\/\/[^\s:@/'"]+:[^\s@/'"]+@[^\s'"]+/gi, severity: "high" },
  { id: "assigned-secret", name: "Hard-coded secret assignment", re: /\b(?:api[_-]?key|secret(?:[_-]?key)?|passw(?:or)?d|token)\b["']?\s*[:=]\s*["'][^"'\s]{8,}["']/gi, severity: "high" },
];
