# Security Tooling — Network, Nmap-style, Catch the Tail

> The `scc` scanner (`scripts/scc.sh`) already runs the header probe, `ss`,
> nmap on owned hosts, secret and dependency checks, and a log secret scan, and
> returns structured, redacted results. Use the commands below to reproduce or
> dig into a single result by hand, not as a replacement for it.

Authorized tools for assessing the **app under build** and, when in scope, an
**Ubuntu 24.04 Noble** host. Prefer built-ins already in the sandbox. Install
new packages only when necessary and keep them out of the production client
bundle unless the product *is* a security console.

**Ubuntu 24.04 package names, UFW, journald, full apt kit:**  
→ **`ubuntu-24-noble.md`**

## Inventory

| Capability | Preferred command / approach | Notes |
| --- | --- | --- |
| HTTP probe | `curl -sI` / `curl -s` | Headers, status, body samples |
| Listeners | `ss -lntup` | Fallback `netstat` (`net-tools` on Noble) |
| Port scan (self) | `nmap -sT -Pn -p … 127.0.0.1` | Loopback / owned only |
| Packet capture | `tcpdump -i lo` | Root often required |
| TLS inspect | `openssl s_client` | When TLS terminates locally |
| Secret grep | `rg -n -i` patterns below | src, public, scripts, logs |
| Dep audit | `npm audit --json` | App supply chain |
| Host audit | `lynis audit system --quick` | Noble |
| Browser QA | Playwright / browser-smoke | XSS render, console errors |
| Log tail | `journalctl -f` + app log | Catch the tail |

## Nmap-style self-recon playbook

```bash
ss -lntup 2>/dev/null || true

if command -v nmap >/dev/null 2>&1; then
  nmap -sT -Pn -p 22,80,443,3000,5173,8080,8443 127.0.0.1
else
  for p in 8080 3000 5173 80 443 22; do
    (echo >/dev/tcp/127.0.0.1/$p) >/dev/null 2>&1 && echo "open $p" || echo "closed $p"
  done
fi

curl -sI --max-time 5 http://127.0.0.1:8080/ | tr -d '\r'
```

### Header rubric

| Header | Good posture |
| --- | --- |
| `Content-Security-Policy` | Restricted default-src; avoid `unsafe-eval` in prod |
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` / CSP `frame-ancestors` | `DENY` or `SAMEORIGIN` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` or tighter |
| `Permissions-Policy` | Disable unused powerful APIs |
| `Strict-Transport-Security` | On HTTPS deploys |
| `Set-Cookie` | `HttpOnly`; `Secure` on HTTPS; `SameSite=Lax|Strict` |
| `Access-Control-Allow-Origin` | Never `*` with credentials |

## Catch the tail

```bash
# App (Grok Build)
tail -F <app log file>

# Ubuntu 24.04 Noble
sudo journalctl -f -n 20
sudo tail -F /var/log/auth.log /var/log/syslog /var/log/ufw.log 2>/dev/null
```

Redaction grep:

```bash
rg -n -i \
  'password\s*[:=]|api[_-]?key|secret[_-]?key|begin (rsa |ec |openssh )?private|bearer [a-z0-9._-]{20,}|postgres(ql)?://' \
  <app log file> src public 2>/dev/null || true
```

## Forbidden

- Scanning non-local CIDRs or domains outside owned inventory
- Writing exploit payloads against third parties
- Storing real customer secrets in demos — use fakes only
- Disabling controls "for the demo" without residual risk notes
