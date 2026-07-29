---
name: security-profile
description: >
  Hyper-advanced security profile for Grok Build apps and Ubuntu 24.04 Noble
  hosts: breadth-and-depth assessment, network recon (nmap), tcpdump, journal
  log tail ("catch the tail"), UFW/nftables, AppArmor, secrets, auth, injection,
  supply chain, headers. Spawns ten parallel agents scoping different avenues,
  then fuses findings. Triggers: security audit, security profile, pentest,
  harden, nmap, recon, AppSec, OWASP, Ubuntu 24, Noble, 24.04, ufw, fail2ban,
  parallel security agents, catch the tail, host hardening.
metadata:
  short-description: "Ubuntu 24.04 Noble + AppSec profile · 10 parallel agents · nmap/tail/UFW"
---

# Security Profile — Ubuntu 24.04 Noble + Grok Build

Defensive / **authorized** security profile for:

1. **Apps** built in this workspace (TanStack Start / React), and
2. **Ubuntu 24.04 LTS (Noble Numbat)** hosts those apps run on.

**Not** a license to attack third-party systems.

**Authorization boundary (non-negotiable)**

| In scope | Out of scope |
| --- | --- |
| App under build in `/workspace` | Random internet hosts / customer networks you do not own |
| Local loopback / preview origin | External nmap against non-owned infrastructure |
| Ubuntu 24.04 hosts the user authorizes | Credential stuffing, malware, exploit weaponization |
| Hardening scripts for Noble | Bypassing legal / ToS boundaries |

**Read `references/` on demand:**

| File | Contents |
| --- | --- |
| `references/ubuntu-24-noble.md` | **Noble host pack** — apt toolkit, nmap, tcpdump, UFW, ssh, lynis, sysctl |
| `references/parallel-agents.md` | Ten-agent spawn protocol (mandatory for full profile) |
| `references/tooling.md` | App-level network / headers / secret grep / catch the tail |
| `references/owasp-checklist.md` | OWASP Top 10 + ASVS depth checklist |
| `references/remediation-patterns.md` | TanStack Start code fixes |

---

## 1. Platform priority: Ubuntu 24.04 Noble

When the user says **Ubuntu 24**, **Noble**, **24.04**, or host hardening:

1. Open **`references/ubuntu-24-noble.md` first**.
2. Verify `. /etc/os-release` → `VERSION_CODENAME=noble` when on a real host.
3. Install the Noble apt toolkit (or emit the install script if sandbox can't apt).
4. Run host avenues (ss, nmap loopback/owned, UFW, journal tail, unattended-upgrades).
5. Still spawn the **ten parallel agents** — host mapping table is in the Noble doc.
6. Ship `scripts/ubuntu-noble-security-profile.sh` as a one-shot local profile.

App-only asks (no OS mentioned): skip host package installs; still use app self-recon.

---

## 2. When to open this skill

| Trigger | Action |
| --- | --- |
| "security profile", "harden", "Ubuntu 24/Noble" | Full profile: 10 agents + Noble toolkit + fixes |
| "nmap / network / catch the tail" | Noble network + journal/app log tail; app headers |
| "audit auth / XSS / secrets" | Scope matching avenues; evidence required |
| Shipping user/PII apps | Minimum avenues: AUTH, SECR, INJT, NETW, TAIL |

---

## 3. Hyper-advanced profile layers

```text
┌─────────────────────────────────────────────────────────────┐
│  L0  Threat model & assets (app + Noble host if in scope)   │
├──────────────┬──────────────┬──────────────┬────────────────┤
│ L1 Surface   │ L2 Identity  │ L3 Input     │ L4 Secrets     │
│ routes/ports │ auth/SSH/PAM │ inject/XSS   │ keys/env/perms │
├──────────────┼──────────────┼──────────────┼────────────────┤
│ L5 Supply    │ L6 Network   │ L7 Data      │ L8 Client      │
│ npm + apt    │ nmap/UFW/nft │ PII/disk     │ CSP/tokens     │
├──────────────┼──────────────┼──────────────┼────────────────┤
│ L9 Server    │ L10 Observe  │                                              │
│ AppArmor/SUID│ journal/tail │  fuse → rank → remediate → re-verify        │
└──────────────┴──────────────┴──────────────────────────────────────────────┘
```

**Outputs:** asset inventory · finding ledger · hardening delta · residual risk.

| Sev | Definition |
| --- | --- |
| Critical | RCE, auth bypass, secret in client, root-equivalent misconfig |
| High | IDOR, XSS, SQLi, SSH password root, world-writable critical paths |
| Medium | Missing headers, open ports unexplained, UFW inactive, weak PAM |
| Low | Info disclosure, missing fail2ban, soft hardening gaps |
| Info | Defense-in-depth nits |

---

## 4. Ten parallel agents (breadth & depth)

Launch **ten tasks in one message** (true parallel). Templates:
→ **`references/parallel-agents.md`**

| # | Code | App depth | Noble host depth |
| --- | --- | --- | --- |
| 01 | `SURF` | Routes / APIs | `ss`, systemd units, exposed sockets |
| 02 | `AUTH` | Better Auth / IDOR | SSH, sudo, PAM pwquality |
| 03 | `INJT` | XSS / SQL / path | Cron/systemd injection, PATH writability |
| 04 | `SECR` | VITE_ / keys in src | Key file modes, cloud-init, histories |
| 05 | `SUPP` | npm audit | `apt list --upgradable`, PPAs |
| 06 | `NETW` | Headers / self-nmap | nmap, UFW/nft, tcpdump lo |
| 07 | `DATA` | PII / DB scope | Home perms, backup exposure |
| 08 | `CLNT` | CSP / storage | Hosted UI frame/cookie flags |
| 09 | `SERV` | SSR / SSRF | AppArmor, SUID, capabilities |
| 10 | `TAIL` | App log leak watch | `journalctl` + auth.log + ufw.log |

**Orchestrator:** inventory → spawn 10 → fuse/dedupe → patch Critical/High → retest → product-language report.

---

## 5. Network · nmap · catch the tail (quick)

**Noble full commands:** `references/ubuntu-24-noble.md`  
**App-only:** `references/tooling.md`

```bash
ss -lntup
# nmap — owned/loopback only
nmap -sT -Pn -p 22,80,443,3000,5173,8080,8443 127.0.0.1
curl -sI http://127.0.0.1:8080/ | tr -d '\r' | rg -i 'HTTP|content-security|strict-transport|x-frame|x-content|referrer|set-cookie'
# catch the tail
journalctl -n 100 --no-pager 2>/dev/null || true
tail -n 100 /tmp/app-startup.log 2>/dev/null || true
```

**Never** nmap external IPs / customer CIDRs without explicit ownership + authorization.

---

## 6. Stack hard rules (Grok Build app)

| Area | Rule |
| --- | --- |
| Auth | Google / X / email-password only via Better Auth + Grok broker |
| Per-user data | `authMiddleware` + `WHERE user_id = context.userId` |
| Env | No `.env` files in workspace; no secrets under `VITE_` |
| DB | `migrations/`; no ad-hoc FS data stores |
| Headers | nosniff, frame deny/sameorigin, tight CORS, CSP where feasible |
| Host scripts | Noble-safe `apt` package names; idempotent; no external scan targets |

---

## 7. Security Command Center product

When shipping a console UI:

- Dark restrained ops UI (`design-ui` — no purple neon slop)
- Ten agent lanes (parallel run viz)
- Ubuntu 24.04 Noble host panel (toolkit, UFW, nmap self, journal tail)
- Findings table + score
- Live **Catch the Tail**
- Mobile ~390px; real checks where sandbox allows

---

## 8. Finish checklist

- [ ] OS target documented (Noble vs app-only)
- [ ] Authorization boundary held
- [ ] Ten agents parallel (or documented subset)
- [ ] Findings with evidence + remediation
- [ ] Critical/High fixed when in-repo
- [ ] Noble script or apt kit delivered when host in scope
- [ ] Nmap/tail only against owned/local targets
- [ ] User summary in product terms + residual risk
