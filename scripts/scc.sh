#!/usr/bin/env bash
# Run the security-control scanner (scc). Pure Node, no build step.
set -euo pipefail
root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
command -v node >/dev/null 2>&1 || { echo "scc needs Node.js >= 22.18 (found none)" >&2; exit 2; }
ver="$(node -p 'process.versions.node')"
major="${ver%%.*}"; rest="${ver#*.}"; minor="${rest%%.*}"
flags=()
if (( major < 22 )) || (( major == 22 && minor < 6 )); then
  echo "scc needs Node.js >= 22.18 (found $ver)" >&2; exit 2
elif (( major == 22 && minor < 18 )); then
  flags=(--experimental-strip-types)   # type stripping is on by default from 22.18
fi
exec node "${flags[@]}" "$root/core/src/cli.ts" "$@"
