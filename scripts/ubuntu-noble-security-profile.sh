#!/usr/bin/env bash
# Kept for compatibility. The host profile now runs through the shared scanner,
# so the plugin, the CLI and the console report identical findings.
# Works on Ubuntu 24.04 and 26.04; the profile is chosen from /etc/os-release.
exec "$(dirname "${BASH_SOURCE[0]}")/scc.sh" host "$@"
