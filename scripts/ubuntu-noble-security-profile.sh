#!/usr/bin/env bash
# Ubuntu 24.04 LTS (Noble Numbat) — authorized local security profile
# Read-mostly self-recon. Never point scanners at non-owned targets.
set -euo pipefail

echo "============================================================"
echo " Security Profile · Ubuntu 24.04 Noble · local self-recon"
echo "============================================================"

if [[ -f /etc/os-release ]]; then
  # shellcheck disable=SC1091
  . /etc/os-release
  echo "== OS: ${PRETTY_NAME:-unknown} (codename=${VERSION_CODENAME:-?}) =="
  if [[ "${VERSION_CODENAME:-}" != "noble" && "${VERSION_ID:-}" != "24.04" ]]; then
    echo "!! WARN: This script is tuned for Ubuntu 24.04 noble; continuing anyway."
  fi
else
  echo "== OS: (no /etc/os-release) =="
fi

echo
echo "== Kernel / arch =="
uname -a || true
dpkg --print-architecture 2>/dev/null || true

echo
echo "== Listeners (ss) =="
ss -lntup 2>/dev/null || ss -lnt 2>/dev/null || echo "(ss unavailable)"

echo
echo "== Nmap localhost common ports (if installed) =="
if command -v nmap >/dev/null 2>&1; then
  nmap -sT -Pn -p 22,80,443,3000,5173,8080,8443 127.0.0.1 || true
else
  echo "nmap not installed. On Noble: sudo apt-get install -y nmap"
  for p in 22 80 443 3000 5173 8080 8443; do
    if timeout 0.3 bash -c "echo >/dev/tcp/127.0.0.1/$p" 2>/dev/null; then
      echo "open  $p"
    else
      echo "closed $p"
    fi
  done
fi

echo
echo "== HTTP security headers (app :8080 if up) =="
if curl -sf -o /dev/null --max-time 2 http://127.0.0.1:8080/; then
  curl -sI --max-time 5 http://127.0.0.1:8080/ | tr -d '\r' | \
    grep -iE '^(HTTP/|content-security|strict-transport|x-frame|x-content|referrer|permissions|cross-origin|set-cookie)' || true
else
  echo "(nothing listening on 127.0.0.1:8080)"
fi

echo
echo "== UFW =="
if command -v ufw >/dev/null 2>&1; then
  ufw status verbose 2>/dev/null || true
else
  echo "ufw not installed"
fi

echo
echo "== Upgradable packages (apt) =="
apt list --upgradable 2>/dev/null | head -n 40 || true

echo
echo "== Catch the tail (journal + app log sample) =="
if command -v journalctl >/dev/null 2>&1; then
  journalctl -n 30 --no-pager 2>/dev/null || true
fi
if [[ -f /tmp/app-startup.log ]]; then
  echo "--- /tmp/app-startup.log (last 40) ---"
  tail -n 40 /tmp/app-startup.log || true
fi

echo
echo "== Secret-like patterns in recent journal (if any) =="
if command -v journalctl >/dev/null 2>&1; then
  journalctl -n 200 --no-pager 2>/dev/null | \
    grep -iE 'password\s*[:=]|api[_-]?key|secret[_-]?key|bearer [a-z0-9]|BEGIN PRIVATE KEY' || \
    echo "(no matches)"
fi

echo
echo "== Done. Review output; remediate; re-run after hardening. =="
