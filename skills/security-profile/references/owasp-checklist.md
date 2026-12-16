# OWASP Top 10:2025 — depth checklist

Use after the avenue review (or while fusing) to confirm coverage. Mark each
row `pass` / `fail` / `n/a` and link finding fingerprints. Category ids and
names are from the official 2025 list (owasp.org/Top10/2025). Pair it with ASVS
5.0 for verification detail; this file references ASVS by chapter only.

`scc` tags findings with these ids in `refs` (for example `owasp:2025:A03`).
The mapping is by theme and approximate; judge each finding on its merits.

## A01 Broken Access Control  · ASVS V8
- [ ] Every server function / API route authenticates the caller (`scc`: AUTH, SURF)
- [ ] Per-user queries filter by a server-verified user id (`scc`: DATA)
- [ ] No client-supplied role or id is trusted
- [ ] Admin routes are protected server-side, not just hidden

## A02 Security Misconfiguration  · ASVS V13, V3
- [ ] Security headers baseline: CSP, nosniff, referrer, permissions (`scc`: NETW)
- [ ] CORS is least-privilege; no `*` with credentials
- [ ] Services listen only where intended (`scc`: ss / nmap on owned hosts)
- [ ] Host hardening: sysctl, AppArmor, sshd (`scc host`)
- [ ] Env files are not committed; no verbose production errors

## A03 Software Supply Chain Failures  · new scope in 2025
- [ ] Lockfile committed; every registry entry has an integrity hash (`scc`: SUPP)
- [ ] No plain-HTTP or unreviewed non-registry sources
- [ ] Install scripts reviewed; CI installs with `--ignore-scripts` where possible
- [ ] Known-vulnerable dependencies reviewed (`scc --online`: osv-scanner / npm audit)
- [ ] OS packages: automatic security updates on, reboot not pending (`scc host`)
- [ ] Build and distribution integrity considered (CI, signing, registry trust)

## A04 Cryptographic Failures
- [ ] No secrets or keys in source or client bundles (`scc`: SECR)
- [ ] TLS everywhere real traffic flows; Secure cookies on HTTPS
- [ ] Sensitive values are not logged

## A05 Injection  · ASVS V1
- [ ] SQL only through parameterized or tagged-template queries (`scc`: INJT)
- [ ] No shell strings built from input; use argument arrays
- [ ] No `eval`; no unsanitized HTML sinks

## A06 Insecure Design
- [ ] Threat model for high-value actions
- [ ] Rate limits on authentication and expensive operations
- [ ] Least-privilege data model

## A07 Authentication Failures  · ASVS V6, V7
- [ ] Supported sign-in methods only; sessions invalidated on sign-out
- [ ] Cookie flags: HttpOnly, Secure, SameSite (`scc`: CLNT)
- [ ] No credentials in localStorage
- [ ] SSH: no root password login, no empty passwords (`scc host`)

## A08 Software or Data Integrity Failures
- [ ] Untrusted deserialization avoided
- [ ] Third-party scripts pinned or integrity-checked
- [ ] `postMessage` uses explicit origins (`scc`: CLNT)

## A09 Security Logging and Alerting Failures  · ASVS V16
- [ ] Authentication failures and access denials are recorded
- [ ] Logs are free of secrets (`scc --log FILE`, journal tail)
- [ ] Someone is alerted, not just logged to

## A10 Mishandling of Exceptional Conditions  · new in 2025
- [ ] Errors fail closed on security decisions, not open (`scc`: SERV is a heuristic)
- [ ] No swallowed exceptions around auth, authorization or payment paths
- [ ] Stack traces and internals are not returned to clients
- [ ] Resource exhaustion and timeouts are handled deliberately

## Stack-specific extras
- [ ] Only public values use the `VITE_` prefix
- [ ] Server-only modules are never imported by client components
- [ ] Migrations ship no seed secrets
