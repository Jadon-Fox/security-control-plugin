# OWASP-mapped Depth Checklist

Use after the ten-agent swarm (or during fusion) to ensure coverage. Mark each
row with `pass` / `fail` / `n/a` and link finding ids.

## A01 Broken Access Control

- [ ] Per-user queries filter by server-verified `userId`
- [ ] No client-supplied role / isAdmin trusted
- [ ] Direct object references checked server-side
- [ ] Admin routes not merely hidden in UI

## A02 Cryptographic Failures

- [ ] No secrets in client bundles
- [ ] HTTPS assumptions for Secure cookies on deploy
- [ ] Sensitive fields not logged plaintext

## A03 Injection

- [ ] SQL via tagged templates / parameterized queries only
- [ ] No shell with user input
- [ ] React default escaping preserved; no unsafe HTML without sanitizer

## A04 Insecure Design

- [ ] Threat model notes for high-value actions
- [ ] Rate limits considered on auth & expensive ops
- [ ] Least privilege data model

## A05 Security Misconfiguration

- [ ] Security headers baseline
- [ ] No verbose prod errors
- [ ] Directory listing / source maps policy intentional
- [ ] CORS least privilege

## A06 Vulnerable Components

- [ ] `npm audit` reviewed for runtime deps
- [ ] Lockfile committed and consistent
- [ ] No abandoned critical packages without pins

## A07 Identification & Auth Failures

- [ ] Supported auth methods only (Google, X, email/password)
- [ ] Session invalidation on logout
- [ ] Brute-force / credential stuffing considerations
- [ ] Popup/broker flow not double-mounted as React page

## A08 Software & Data Integrity

- [ ] No untrusted postinstall
- [ ] CI/build integrity (Vercel build clean)
- [ ] Unsigned third-party script risk assessed

## A09 Security Logging & Monitoring Failures

- [ ] Auth failures observable
- [ ] Logs free of secrets ("catch the tail" clean)
- [ ] Error boundaries don't leak stacks to clients

## A10 SSRF

- [ ] No `fetch(userControlledUrl)` without allowlist
- [ ] Webhook / URL preview features constrained

## Extra ASVS-style items for this stack

- [ ] `VITE_*` only for truly public config
- [ ] Server-only modules never imported by client components
- [ ] PGLite/Neon queries typed and scoped
- [ ] Migrations don't ship seed secrets
- [ ] Multiplayer/P2P (if used) doesn't trust peer as server truth
