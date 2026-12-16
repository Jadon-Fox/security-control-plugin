# Remediation Patterns (TanStack Start template)

Concrete fixes agents should prefer. Keep patches minimal.

## Per-user data (IDOR)

```ts
// BAD
.handler(async ({ data }) => {
  return sql`select * from notes where user_id = ${data.userId}`;
});

// GOOD
.middleware([authMiddleware])
.handler(async ({ context }) => {
  return sql`select * from notes where user_id = ${context.userId}`;
});
```

## XSS

```tsx
// BAD
<div dangerouslySetInnerHTML={{ __html: userBio }} />

// GOOD — text only
<p>{userBio}</p>

// If HTML required: sanitize with a maintained library + strict CSP
```

## Secrets

- Move secret reads to server-only modules.
- Strip `VITE_` prefix from anything confidential.
- Never write `.env` into the workspace for platform-injected secrets.

## Security headers (Vite middleware or Nitro/Vercel headers)

Prefer a small middleware in dev and platform headers on deploy:

```ts
// conceptual — set on HTML responses
res.setHeader("X-Content-Type-Options", "nosniff");
res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
res.setHeader("X-Frame-Options", "SAMEORIGIN");
// CSP: start report-only if app needs inline for Vite HMR in dev
```

## CORS

```ts
// BAD
Access-Control-Allow-Origin: *
Access-Control-Allow-Credentials: true

// GOOD — explicit origin allowlist matching trustedOrigins
```

## Error leakage

```tsx
// Client
} catch {
  toast.error("Something went wrong"); // no err.stack
}

// Server: log full error server-side only
```

## SSRF

```ts
const ALLOWED = new Set(["api.example.com"]);
const u = new URL(input);
if (u.protocol !== "https:" || !ALLOWED.has(u.hostname)) throw new Error("Blocked");
```

## Dependency CVEs

1. Upgrade within same major when possible.
2. If blocked, document residual risk + monitor.
3. Remove unused packages rather than leaving vulnerable dead weight.

## Log redaction

Before logging request bodies / headers:

```ts
const REDACT = /authorization|cookie|password|token|secret/i;
// strip matching keys from objects; replace with [REDACTED]
```
