# Security Profile — Ubuntu 24.04 Noble

Authorized / defensive toolkit + Grok Build agent skill + optional Security Command Center app.

## What's in this package

| Path | Purpose |
| --- | --- |
| `skill/` | Drop-in Grok Build skill (`security-profile`) + references |
| `scripts/ubuntu-noble-security-profile.sh` | One-shot **local** self-recon on Ubuntu 24.04 |
| `console-app/` | Full web console source (TanStack Start) if you want the UI |

## Fastest path on your computer (Noble host hardening)

```bash
# 1) Copy scripts/ onto the machine you own
chmod +x scripts/ubuntu-noble-security-profile.sh

# 2) Install core toolkit (owned host only)
sudo apt-get update
sudo DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
  nmap tcpdump iproute2 curl jq ripgrep netcat-openbsd \
  ufw fail2ban lynis auditd unattended-upgrades

# 3) Run self-recon (loopback / local only — never scan what you don't own)
bash scripts/ubuntu-noble-security-profile.sh | tee noble-profile-$(date +%F).txt
```

Full host playbook: `skill/references/ubuntu-24-noble.md`

## Use the agent skill elsewhere

Copy `skill/` to your agent skills directory as `security-profile/`:

```text
security-profile/
  SKILL.md
  references/
    ubuntu-24-noble.md
    parallel-agents.md
    tooling.md
    owasp-checklist.md
    remediation-patterns.md
```

Agents will spawn **10 parallel scopes** (SURF…TAIL) when you ask for a security profile.

## Run the Security Command Center UI locally

Requires Node 22+:

```bash
cd console-app
npm install
npm run dev    # serves the console (see package.json scripts)
```

## Authorization boundary

- Only systems **you own** or have explicit written permission to test
- No external nmap / masscan against third-party networks
- AppSec + host hardening, not offensive ops against others
