# security-control: merged architecture (design sketch)

Status: PROPOSED. Written before implementation; deviations must be recorded
here with who accepted them (see "Accepted deviations" at the end).

## Problem

`security-control-plugin` (skills, Markdown) and `security-control-console`
(a TanStack Start app, now `app/`) described the same product twice, and the
copy had drifted:

- `app/src/lib/security/plugin-pack.ts` rebuilt the plugin's files as template
  strings and pinned a stale commit.
- The console still shipped ONE_PRODUCT and GitHub-control panels the plugin
  had deliberately removed.
- Every server function was unauthenticated; `runFullProfile` returned
  secret-hit source snippets to any caller.
- Several "findings" were constants (e.g. "No dangerouslySetInnerHTML sinks",
  status `mitigated`) rather than results of a check. `SUPP` only counted
  dependencies. Log tail fabricated lines when no log existed. Progress bars
  used `Math.random()`. A toggle simulated a fix.
- All paths were hard-coded to `/workspace`.
- SARIF used one rule per finding, had no `partialFingerprints`, and no
  locations.

## Shape chosen: one scanner (CLI), app is viewer + triage

Rejected shape A: a shared TS core imported by both the CLI and app server
functions. It leaves a web process that spawns `nmap` and reads the source
tree, so the app keeps a command-execution surface.

Chosen shape B: scanning has exactly one owner, the `scc` CLI. The app
never scans in-process. It starts `scc` through one guarded server function and
reads its report. State owners:

| State | Owner |
| --- | --- |
| Report schema, fingerprints, redaction | `core/` |
| Running scanners | `scc` CLI (`core/src/cli.ts`) |
| Skill/reference text | `skills/` (Markdown only; the app imports it with `?raw`) |
| Triage (open / accepted / fixed + note) | app Postgres, scoped by `user_id` |
| Authorization boundary (owned targets) | `core/src/target.ts`, enforced in code |

## Layout

```
plugin.json  marketplace.entry.json  README.md
commands/security-profile.md          # invokes `scc`
skills/security-profile/{SKILL.md, references/*}
core/                                 # no framework imports
  src/model.ts  avenues.ts  fingerprint.ts  redact.ts  target.ts  exec.ts
  src/runner.ts  sarif.ts  cli.ts
  src/scanners/{headers,ports,secrets,deps,host,logs,static}.ts
  src/hosts/{ubuntu-24.04,ubuntu-26.04}.ts   # data-driven host profiles
  test/
app/                                  # viewer + triage only
  src/server/{scan.ts,report.ts}      # the only two server fns, authMiddleware + guard
scripts/ubuntu-noble-security-profile.sh   # thin wrapper over `scc host`
```

## Types (sketch)

```ts
type Severity = "critical" | "high" | "medium" | "low" | "info";
type AvenueCode = "SURF"|"AUTH"|"INJT"|"SECR"|"SUPP"|"NETW"|"DATA"|"CLNT"|"SERV"|"TAIL";

interface Evidence {
  tool: string; toolVersion?: string; argv?: readonly string[];
  observed: string;          // already redacted
  file?: string; line?: number; capturedAt: string;
}
interface Finding {
  ruleId: string;            // stable per rule (NOT per finding)
  avenue: AvenueCode; severity: Severity;
  confidence: "verified" | "likely" | "heuristic";
  title: string; evidence: Evidence[]; remediation: string;
  refs: string[];            // "owasp:2025:A03", "asvs:5.0.0:...", "cwe:798"
  fingerprint: string;       // stable across runs: hash(ruleId, location|subject)
}
// A clean avenue is a statement that checks RAN, not an absence of rows.
type CheckOutcome =
  | { status: "ran"; checkId: string; findings: Finding[] }
  | { status: "skipped"; checkId: string; reason: "tool-missing" | "out-of-scope" | "not-applicable"; detail: string }
  | { status: "error"; checkId: string; error: string };
interface Report {
  schema: "scc.report/v2"; target: Target; host?: HostFacts;
  avenues: Record<AvenueCode, { checks: CheckOutcome[] }>;
  startedAt: string; durationMs: number;
}
```

Scanners never emit `mitigated` or `accepted`. Those are human triage states
keyed by `fingerprint`.

## Boundaries enforced in code (not prose)

```ts
interface Target { kind: "app" | "host"; root: string; origin?: URL; owned: readonly string[] }
function assertOwned(t: Target, hostOrCidr: string): void;   // throws unless allow-listed (default loopback)
type AllowedBin = "nmap"|"ss"|"osv-scanner"|"gitleaks"|"lynis"|"journalctl"|"ufw"|"aa-status";
function run(bin: AllowedBin, args: readonly string[], o?: RunOpts): Promise<RunResult>; // argv only, no shell
function redact(s: string): string;  // secrets never leave core unmasked (CLI, JSON, SARIF, app)
```

## App rules

- Exactly two server functions (`startScan`, `getReport`), both behind
  `authMiddleware` plus a loopback / allow-list guard.
- `scan root` is chosen from a server-side allow-list (`SCC_ROOTS`), never a
  client-supplied path.
- Progress comes from real per-avenue events the CLI appends to an NDJSON file;
  the app polls it. No simulated progress.
- Triage table `migrations/0002_triage.sql`, scoped by `user_id`.
- Delete: `one-product.ts`, `OneProductPanel`, `GithubControlPanel`,
  `plugin-pack.ts`/`PluginPackPanel` (replaced by an install-command panel
  that reads `plugin.json`), `artifacts/*.tar.gz`, `artifacts/export`.

## Knowledge upgrades (verify each before it becomes a check)

- Ubuntu 26.04 LTS: `sudo-rs` default, `rust-coreutils`, kernel 7.0 baseline.
  Host profile is selected from `/etc/os-release` at runtime. The codename is
  NOT hard-coded (not verified). Facts below come from a third-party summary
  and must be confirmed on `dl380-gen10` (26.04.1) before checks encode them.
- OWASP Top 10 2025: A03 Software Supply Chain Failures -> `SUPP`;
  A10 Mishandling of Exceptional Conditions -> `SERV`/`TAIL`. The final text
  status was disputed across sources; confirm against owasp.org.
- ASVS 5.0: referenced, not yet verified by the research pass.
- Deps: `osv-scanner` (v2). Secrets: `gitleaks`, with a built-in regex
  fallback. TruffleHog is not used because its live-credential verification
  sends found credentials to third parties.
- SARIF 2.1.0: one rule per `ruleId`, `partialFingerprints`, real locations.
  Host findings may not be accepted by GitHub code scanning (needs a file
  location); test before relying on it.

## Migration order (each stage independently verifiable)

1. Fold history under `app/` (done: `git subtree add`, 28 commits).
2. Subtract: delete the dead/unsafe items above; app still passes `tsc`/build.
3. `core/` model, `exec`, `redact`, `target`, `fingerprint` + tests.
4. Scanners one at a time, each replacing a canned avenue, each with a real run.
5. CLI + plugin command/skill/reference updates; wrapper script; version bump;
   drop the self-referential SHA pin in `marketplace.entry.json`.
6. App rewritten as viewer + triage with the two guarded server functions.
7. SARIF fix, validated against the 2.1.0 schema.
8. README, PR. Archive (do not delete) the old console repo with a pointer.
   Re-apply the better-auth 1.7 port (console PR #14, 4 files) under `app/`
   once the broker accepts the new callback path.

## Open decisions

- `scc` runtime: run TypeScript directly (Node >= 22.18 strips types) vs ship a
  bundled `.mjs`. Default: direct, no build step; confirm the Grok Build host's
  Node version.
- Whether `marketplace.entry.json` should pin a ref instead of a SHA.

## Accepted deviations

Recorded by the implementer; accepted by the repository owner's instruction to
build all stages.

1. **Stage 5, `marketplace.entry.json`:** the design said to drop the SHA pin.
   Wrong: the xAI plugin marketplace requires remote plugins to pin a full
   commit SHA, so the entry keeps its pin and is updated after each release
   commit.
2. **Skip reasons:** added `not-requested` (target kind excludes the check).
   It is excluded from coverage; `out-of-scope`, `tool-missing` and
   `not-applicable` count against it. Reason: a host-only run reported 24%
   coverage and an "A", which was misleading.
3. **Summary:** added `coverage` and `lowCoverage` so a high score on little
   evidence is flagged in text, Markdown and the console.
4. **Check scope:** every check declares `app` or `host`; `Target.kind` gained
   `both` (default). Needed so a host-only or app-only run says what it
   skipped and why.
5. **`scc:allow` / `scc:allow-file`:** line-level and file-level markers. Needed
   for scanner fixtures and pattern tables, which otherwise flag themselves.
6. **OWASP and ASVS refs:** verified against owasp.org (Top 10:2025 ids and
   names) and the ASVS v5.0.0 chapter list before use. Requirement-level ASVS
   ids and the 26.04 specifics remain unverified on a real host.
7. **`fs.suid_dumpable`:** the first rule flagged value 2, which is the safe
   mode. Only 1 is flagged. Found by running the scanner on a real host.
8. **Three server functions, not two:** `startScan`, `getReport`, `setTriage`.
   A read-only `getReport` cannot record a triage decision, so the write needs
   its own function. All three sit behind `authMiddleware`.
9. **Guard is an allow-list, not a loopback check:** the design said
   "loopback / allow-list". A loopback test would have to trust the `Host`
   header, which a remote caller controls. Instead scanning and triage need
   `SCC_ROOTS` set and the caller's user id in `SCC_ALLOWED_USERS`. A deployment
   with neither set cannot scan, and still shows stored reports.
10. **Triage states are `open | accepted | false_positive`:** the design listed
    `fixed`. A human claiming "fixed" is exactly the unverifiable statement the
    scanner exists to replace, so "fixed" is derived: a fingerprint present in
    the previous scan and absent now (shown as "gone" in the history delta).
11. **`Report.target` is `ReportTarget`:** `origin` is a string, not a `URL`.
    The stored report is read back by the console, and `URL` does not survive
    JSON. Found by a round-trip test.
12. **Core is imported by the app through the `@scc/*` path alias** for types
    and the pure modules (model, summary, SARIF, Markdown). `sarif.ts` no longer
    uses `node:url` so it also runs in the browser. Scanning stays in the CLI.
13. **Console flagged its own code:** running `scc` on this tree found four
    `UPDATE ... where id = $1` statements in `jobs.server.ts` without a
    `user_id` predicate. Fixed; the rescan confirmed it ("4 gone").

