---
name: security-profile
description: >
  Authorized security profile for an app under review and the Ubuntu hosts it
  runs on (24.04 and 26.04 LTS). Runs the shared `scc` scanner for real
  evidence (headers, ports, secrets, dependencies, host hardening, logs, static
  code checks), then uses ten parallel avenues for judgment, fusion and
  remediation. Triggers: security audit, security profile, harden, nmap, recon,
  AppSec, OWASP, Ubuntu 24.04, Ubuntu 26.04, ufw, sshd, supply chain, secrets,
  catch the tail, host hardening.
metadata:
  short-description: "scc scanner + ten avenues · Ubuntu 24.04/26.04 · OWASP Top 10 2025"
---

# Security Profile

Defensive, **authorized** self-recon for:

1. an **application** in a directory you own, and its loopback origin, and
2. an **Ubuntu 24.04 or 26.04 LTS** host you own.

**Not** a license to scan anything else.

| In scope | Out of scope |
| --- | --- |
| The project directory you are working in | Hosts or networks you do not own |
| Loopback, or hosts you list with `--owned` | External nmap, credential stuffing, exploit weaponization |
| The machine you are on | Bypassing legal or ToS boundaries |

The boundary is enforced in code: `scc` refuses to probe a host that is not in
the owned list (exit code 4). Do not work around it.

## 1. Run the scanner first

Evidence comes from `scc`, not from memory or guesses. From the plugin root
(`${CLAUDE_PLUGIN_ROOT}` when set, else the folder containing `plugin.json`):

```bash
scripts/scc.sh scan --root <project> --origin http://127.0.0.1:8080 --format md
scripts/scc.sh host --format text          # host hardening only
scripts/scc.sh scan --root <project> --format sarif --out scc.sarif
```

Needs Node.js 22.18 or newer. No build step, no installs.

Useful flags: `--online` (dependency audit; see network note), `--log FILE`
(scan a log for secrets), `--fail-on high` (exit 1 for CI), `--expected-port N`
(a port that is supposed to listen on all interfaces), `--owned a,b` (extra
hosts you own).

**Network:** the scanner sends nothing off the machine unless `--online` is
given. With it, `osv-scanner` queries osv.dev and `npm audit` queries the npm
registry, both with your dependency names and versions. Say so before using it.

## 2. Read the result honestly

- A clean avenue means its checks **ran** and found nothing. A **skipped** check
  (tool missing, network off, no origin) found nothing because it did not look.
  Report skipped checks and how to enable them. Never present a skip as a pass.
- Read the **coverage** line. A high score with low coverage is not good news.
- `confidence` matters: `verified` is observed fact, `likely` and `heuristic`
  need a human look. Static findings are heuristics; confirm before patching.
- Findings carry `refs` (OWASP Top 10 2025 ids, ASVS 5.0 chapters, CWEs). Use them.
- Do not invent findings. If you think a check is missing, say so and propose it.

## 3. The ten avenues

Each avenue is backed by real checks. Use `references/parallel-agents.md` to
fan out one reviewing agent per avenue; each agent starts from the `scc` rows
for its avenue and adds reasoning the scanner cannot (design flaws, business
logic, whether an "accepted" risk is really acceptable).

| Code | Avenue | What `scc` actually checks |
| --- | --- | --- |
| SURF | Attack surface | API route files with no auth handling |
| AUTH | AuthN / AuthZ | server functions without auth middleware; sshd root/password/empty-password settings |
| INJT | Injection / XSS | eval, `dangerouslySetInnerHTML`, `innerHTML =`, shell and SQL built by interpolation |
| SECR | Secrets | key/token/credential patterns, env files, secrets exposed via `VITE_` |
| SUPP | Supply chain | lockfile presence and integrity, insecure sources, install scripts, osv/npm audit (`--online`), unattended upgrades |
| NETW | Network | security headers, CORS, cookies, version disclosure, listeners on all interfaces, nmap on owned hosts |
| DATA | Data protection | queries on user-owned tables without a `user_id` predicate |
| CLNT | Client | clickjacking protection, cookie flags, tokens in localStorage, wildcard postMessage |
| SERV | Server / host | sysctl hardening, AppArmor, swallowed errors, stack traces sent to clients |
| TAIL | Observability | secrets written to logs (`--log`, journal tail) |

## 4. Host profile

`scc host` reads `/etc/os-release` and selects the profile; it never assumes a
release.

- **Ubuntu 24.04:** `references/ubuntu-24-noble.md`
- **Ubuntu 26.04:** `references/ubuntu-26-04.md` (sudo-rs and rust-coreutils are
  the defaults there; the scanner records which implementation is installed)

## 5. Standards

- **OWASP Top 10 2025:** `references/owasp-checklist.md` (new in 2025: A03
  Software Supply Chain Failures, A10 Mishandling of Exceptional Conditions).
- **ASVS 5.0:** referenced by chapter (V3 frontend, V8 authorization, ...). No
  requirement-level ids are claimed.

## 6. After the scan

1. Fuse and de-duplicate findings across avenues; rank by severity then confidence.
2. Patch Critical and High that live in the repository. Patterns:
   `references/remediation-patterns.md`.
3. Re-run `scc` and show the delta. Findings keep a stable `fingerprint`, so
   "fixed", "new" and "still open" are exact.
4. Decisions to accept a risk belong to a human. The scanner never marks a
   finding as mitigated or accepted; the console records those with a note.
5. Report in product language: what is safe to ship, what is not, what was not
   checked, and the residual risk.

## 7. Console

The `app/` directory is a viewer and triage console for `scc` reports. It runs
no scanners itself and every server function requires sign-in.

## 8. Finish checklist

- [ ] Authorization boundary held; owned hosts listed explicitly if not loopback
- [ ] `scc` run; skipped checks and coverage reported, not hidden
- [ ] Critical/High fixed or explicitly accepted by a human
- [ ] Re-scan shows the delta
- [ ] Residual risk and unchecked areas stated plainly
