# Ten Parallel Security Agents — Spawn Protocol

This is the **breadth-and-depth swarm**. The orchestrator (main Grok Build agent)
launches **exactly ten** scoped subagents in **one turn** (true parallel), waits
for all, then fuses findings.

When the target includes an Ubuntu host, attach the profile `scc host` selected
(from `/etc/os-release`):

```text
HOST_PROFILE=ubuntu-24.04     # or ubuntu-26.04
HOST_REF=references/ubuntu-24-noble.md   # or references/ubuntu-26-04.md
```

and expand each avenue with the host depth column from `SKILL.md`.

**Run `scc` first.** Give each agent the scanner rows for its avenue (rule id,
evidence, fingerprint, confidence) and the list of checks that were skipped.
Agents add reasoning the scanner cannot; they do not replace its evidence.

## Prerequisites

1. **Target brief** (≤40 lines): app purpose, routes, auth mode, data stores,
   deps, open ports; plus the OS profile if host-scoped.
2. **Scanner output** for the avenue: `scc scan ... --format json`, filtered to
   the avenue.
3. Scoping agents default **read-only / explore**. Orchestrator patches after fusion.
4. Shared output contract (every agent returns JSON-shaped markdown).

## Output contract (every agent)

```md
## Agent <CODE> — <Avenue name>
### Scope covered
- ...
### Findings
| id | sev | title | evidence | remediation |
|----|-----|-------|----------|-------------|
| <CODE>-001 | High | ... | path:line or request | concrete fix |

### Residual / out of scope
- ...
### Confidence
high | medium | low — why
```

Empty findings: zero rows + checklist of checks performed. Never invent vulns.

---

## Launch pattern (platform task tool)

Issue **ten** `task` calls in a **single assistant message**:

```text
task × 10, each:
  subagent_type: "explore"   # or general-purpose read-only
  description: "Sec agent SURF|AUTH|..."
  prompt: <template + TARGET_BRIEF>
  run_in_background: true
```

Then wait on all ten task ids. If concurrency < 10, batch 5+5; never skip
`AUTH`, `SECR`, or `INJT` on user-data apps.

---

## Shared preamble (prepend to every agent prompt)

```text
You are a defensive AppSec agent inside Grok Build. Scope: ONLY the application
under the project directory (and its loopback preview) plus an Ubuntu host if
HOST_PROFILE is set and the user authorized host checks.
Do not scan external networks. Do not invent findings. Evidence required.
Read-only unless the orchestrator explicitly asked you to patch.

TARGET BRIEF:
<<<PASTE>>>

Return the Output Contract markdown only (no preamble fluff).
```

---

## Agent 01 — SURF (Attack surface)

```text
CODE: SURF
Map every HTTP/route/server-fn/entry; on Noble also ss listeners + systemd units.
Deliver: route matrix + unauthenticated surface + high-value targets.
```

## Agent 02 — AUTH (Identity)

```text
CODE: AUTH
Better Auth / sessions / IDOR / CSRF; on Noble SSH, sudoers, PAM pwquality.
```

## Agent 03 — INJT (Injection)

```text
CODE: INJT
XSS/SQL/path/command sinks; on Noble cron/systemd ExecStart + world-writable PATH.
```

## Agent 04 — SECR (Secrets)

```text
CODE: SECR
Client VITE_ leaks, key material in src; on Noble key file modes, cloud-init, histories.
```

## Agent 05 — SUPP (Supply chain)

```text
CODE: SUPP
npm audit / lockfile; on Noble apt list --upgradable and third-party PPAs.
```

## Agent 06 — NETW (Network)

```text
CODE: NETW
Self-nmap, headers, CORS; on Noble UFW/nft, tcpdump lo, nmap 127.0.0.1 only.
```

## Agent 07 — DATA (Data protection)

```text
CODE: DATA
PII tables, user_id scoping; on Noble home/backup permissions.
```

## Agent 08 — CLNT (Client)

```text
CODE: CLNT
CSP, postMessage, token storage, clickjacking.
```

## Agent 09 — SERV (Server/runtime)

```text
CODE: SERV
SSR leaks, SSRF, FS; on Noble AppArmor, SUID, capabilities.
```

## Agent 10 — TAIL (Catch the tail)

```text
CODE: TAIL
App log secret grep + live tail; on Noble journalctl, auth.log, ufw.log.
```

---

## Fusion algorithm (orchestrator)

1. Concatenate all ten reports.
2. Dedupe by (root cause file + sink class); keep highest severity.
3. Promote if two avenues hit the same issue.
4. Master table Critical → Info.
5. Patch Critical/High in-repo (or emit Noble host commands).
6. Retest only affected avenues (≤3 parallel).
7. Publish residual risk.

## Minimal subset (time-boxed)

**SURF, AUTH, INJT, SECR, NETW, TAIL** — six agents. Full profile = all ten.
