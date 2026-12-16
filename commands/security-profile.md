---
description: Run the security-control scanner, then review the result across the ten avenues
argument-hint: "[project dir] [--origin URL] [--online]"
---

Invoke the **security-profile** skill.

1. Run `scripts/scc.sh scan --root <project dir or .> --format md` from the plugin
   root, adding `--origin` for a running local app and `--online` only if the
   user agrees to send dependency names to osv.dev / the npm registry.
2. Report coverage and every skipped check; do not present skips as clean.
3. Fan out one reviewing agent per avenue from the scanner's rows, fuse the
   results, fix Critical/High in the repository, and re-run `scc` to show the delta.

Authorized targets only: the project directory, loopback, and hosts the user
lists with `--owned`.
