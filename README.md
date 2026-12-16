# security-control

Authorized security profile for **Ubuntu 24.04 and 26.04 LTS** hosts and the
applications that run on them, for Grok Build and similar agent harnesses.

One scanner, `scc`, produces real, redacted evidence. The skill then uses ten
review avenues for judgment and remediation. A small console (`app/`) shows
reports and records triage decisions.

## What it checks

| Avenue | Real checks |
| --- | --- |
| SURF | API route files with no auth handling |
| AUTH | server functions without auth middleware; sshd root / password / empty-password settings |
| INJT | eval, unsafe HTML sinks, shell and SQL built by interpolation |
| SECR | key and token patterns, env files, secrets exposed through `VITE_` |
| SUPP | lockfile integrity and sources, install scripts, osv-scanner / npm audit (`--online`), unattended upgrades |
| NETW | security headers, CORS, cookies, version disclosure, listeners, nmap on owned hosts |
| DATA | queries on user-owned tables without a `user_id` predicate |
| CLNT | clickjacking protection, cookie flags, tokens in localStorage, wildcard `postMessage` |
| SERV | sysctl hardening, AppArmor, swallowed errors, stack traces sent to clients |
| TAIL | secrets written to logs |

Findings are tagged with OWASP Top 10:2025 ids, ASVS 5.0 chapters and CWEs, and
exported as JSON, Markdown or **SARIF 2.1.0** (stable fingerprints, one rule per
rule id). A check that did not run is reported as skipped, never as clean.

## Use

Requires Node.js 22.18 or newer. No build step.

```bash
scripts/scc.sh scan --root . --origin http://127.0.0.1:8080 --format md
scripts/scc.sh host --format text
scripts/scc.sh scan --root . --format sarif --out scc.sarif --fail-on high
scripts/scc.sh doctor
```

Install as a plugin:

```bash
grok plugin install security-control --trust
# or from a checkout
grok plugin install /absolute/path/to/security-control-plugin --trust
```

## Authorization boundary

`scc` probes only the project directory, loopback, and hosts you list with
`--owned`. A non-owned origin is refused in code (exit 4). Do not use this
against systems you do not own.

## Network use (declared)

Nothing leaves the machine by default. Only with `--online`:

| Endpoint | Tool | Sent |
| --- | --- | --- |
| osv.dev API | `osv-scanner` (if installed) | dependency names and versions |
| the npm registry | `npm audit` | your dependency tree |

Secrets found in files or logs are redacted inside the scanner, so they never
appear in reports, SARIF or console output. The scanner does not use TruffleHog
because its credential verification sends found credentials to third parties.

## Console (`app/`)

A viewer and triage tool for `scc` reports. It runs no scanner code itself: a
scan starts the `scc` CLI as a child process (argv only, no shell) and the
console reads its report and its real per-avenue progress events. All server
functions require sign-in.

Scanning is **off unless the server opts in**:

| Variable | Meaning |
| --- | --- |
| `SCC_ROOTS` | comma-separated absolute project directories that may be scanned; the browser can only pick one of these |
| `SCC_ALLOWED_USERS` | user ids allowed to scan and triage (the console shows your id when you are not listed) |
| `SCC_ORIGIN`, `SCC_OWNED` | origin to probe and any extra owned hosts |
| `SCC_LOGS` | log files to scan for secrets |
| `SCC_ALLOW_ONLINE=1` | lets a scan use osv.dev and the npm registry |
| `SCC_CLI` | path to `core/src/cli.ts` (default `../core/src/cli.ts`) |

Triage (accepted, false positive, with a required note) is stored per user in
Postgres, keyed by the finding fingerprint, and exported to SARIF as
suppressions. "Fixed" is never claimed by a person: a finding that disappears
from the next scan is shown as gone.

## Layout

```
plugin.json, marketplace.entry.json
skills/security-profile/   skill and references (24.04, 26.04, OWASP 2025, ...)
commands/                  /security-profile
core/                      scanner library and the scc CLI (TypeScript, tested)
app/                       viewer + triage console (TanStack Start)
scripts/                   scc.sh, host-profile wrapper
docs/design/               architecture sketch and accepted deviations
```

## Develop

```bash
cd core && npm install && npm test && npm run typecheck
cd app  && npm ci && npm run typecheck && npm run build
```

The marketplace entry pins a commit SHA, as the marketplace requires; update it
after each release commit.

## License

MIT, see [LICENSE](./LICENSE).
