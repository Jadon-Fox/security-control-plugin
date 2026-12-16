# Ubuntu 24.04 LTS (Noble Numbat) — Host Security Profile

Target OS for this security profile when the user says **Ubuntu 24**, **Noble**,
or **24.04**. Use these package names, paths, and hardening defaults. Do **not**
assume older Ubuntu package names (e.g. `netcat` vs `netcat-openbsd`).

**Authorization:** install and probe only on systems you own / the app host.
Never use this pack to attack third-party infrastructure.

---

## 1. Baseline identity checks

```bash
. /etc/os-release
echo "$NAME $VERSION_ID ($VERSION_CODENAME)"   # expect Ubuntu 24.04 (noble)
uname -r
dpkg --print-architecture                     # amd64 | arm64
timedatectl status 2>/dev/null || date -u
```

Confirm `VERSION_CODENAME=noble` and `VERSION_ID=24.04` before applying
Noble-specific apt pins.

---

## 2. Apt toolkit (Noble package set)

Install the full defensive recon / hardening kit in one shot (root):

```bash
sudo apt-get update
sudo DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
  nmap \
  masscan \
  tcpdump \
  tshark \
  iproute2 \
  iputils-ping \
  dnsutils \
  traceroute \
  netcat-openbsd \
  socat \
  curl \
  wget \
  jq \
  ripgrep \
  git \
  openssl \
  ca-certificates \
  net-tools \
  lsof \
  strace \
  ltrace \
  binutils \
  file \
  bsdmainutils \
  whois \
  mtr-tiny \
  ncat \
  htop \
  procps \
  util-linux \
  coreutils \
  grep \
  gawk \
  sed \
  ufw \
  fail2ban \
  apparmor \
  apparmor-utils \
  auditd \
  aide \
  clamav \
  clamav-daemon \
  rkhunter \
  chkrootkit \
  lynis \
  debsums \
  unattended-upgrades \
  needrestart \
  logrotate \
  acl \
  polkitd \
  libpam-pwquality \
  openssh-server \
  openssh-client
```

### Noble notes

| Package | Noble tip |
| --- | --- |
| `nmap` | 7.94+ in Ubuntu 24.04 repos — use `-sT` if raw SYN needs root |
| `ncat` | From nmap source package; prefer over ancient `nc` flags |
| `netcat-openbsd` | Default `nc` on Noble; not traditional netcat |
| `ripgrep` | Package name `ripgrep` → binary `rg` |
| `tshark` | Wireshark CLI; may prompt — use `DEBIAN_FRONTEND=noninteractive` |
| `masscan` | Fast scanner — **loopback / owned ranges only** |
| `ufw` | Frontend to nftables on Noble |
| `fail2ban` | nftables backend supported |
| `lynis` | Host audit report generator |
| `aide` | File integrity — initialize DB after baseline |
| `unattended-upgrades` | Enable for security pocket |

Minimal kit if you only need app self-recon:

```bash
sudo apt-get install -y --no-install-recommends \
  nmap iproute2 curl jq openssl ripgrep netcat-openbsd tcpdump lsof
```

---

## 3. Network · nmap · catch the tail (Noble commands)

### Listeners

```bash
ss -lntup
ss -lunp
ip -br a
ip route
```

### Nmap self-recon (authorized / loopback or owned host only)

```bash
# Service/version on local app ports
sudo nmap -sT -sV -Pn -p 22,80,443,3000,5173,8080,8443 127.0.0.1

# Script scan (safe scripts) on owned host
sudo nmap -sT -Pn --script=banner,http-headers,http-security-headers \
  -p 80,443,8080 127.0.0.1

# Full local TCP inventory (can be slow)
sudo nmap -sT -Pn -p- --min-rate 2000 127.0.0.1 -oN /tmp/nmap-local.txt
```

### Packet capture (catch the wire)

```bash
# 30s sample on loopback (requires root for full packets)
sudo timeout 30 tcpdump -i lo -nn -c 200 -w /tmp/lo-sample.pcap
tcpdump -nn -r /tmp/lo-sample.pcap | head
```

### Catch the tail (logs)

Noble journald + common app paths:

```bash
# System security signals
sudo journalctl -n 100 --no-pager
sudo journalctl -u ssh -n 50 --no-pager
sudo journalctl -p err..alert -n 50 --no-pager

# Follow live
sudo journalctl -f -n 20

# Auth log (Noble still ships /var/log/auth.log with rsyslog; also journal)
sudo tail -F /var/log/auth.log /var/log/syslog /var/log/ufw.log 2>/dev/null

# App under build (Grok Build convention)
tail -F /tmp/app-startup.log
```

Secret-ish lines in tails:

```bash
sudo journalctl -n 500 --no-pager | \
  rg -i 'password|secret|token|api[_-]?key|bearer|private[_-]?key' || true
```

---

## 4. Host hardening checklist (Noble)

### Updates

```bash
sudo apt-get update
sudo apt-get -y upgrade
sudo apt-get -y install unattended-upgrades
sudo dpkg-reconfigure -plow unattended-upgrades
cat /etc/apt/apt.conf.d/50unattended-upgrades | head
```

### Firewall (UFW → nftables)

```bash
sudo ufw default deny incoming
sudo ufw default allow outgoing
# only open what the product needs, e.g.:
# sudo ufw allow 22/tcp
# sudo ufw allow 80,443/tcp
sudo ufw --force enable
sudo ufw status verbose
sudo nft list ruleset 2>/dev/null | head
```

### SSH (if sshd installed)

```bash
# Prefer key auth; disable password root login
sudo sed -i 's/^#\?PasswordAuthentication.*/PasswordAuthentication no/' /etc/ssh/sshd_config
sudo sed -i 's/^#\?PermitRootLogin.*/PermitRootLogin no/' /etc/ssh/sshd_config
sudo sed -i 's/^#\?KbdInteractiveAuthentication.*/KbdInteractiveAuthentication no/' /etc/ssh/sshd_config
sudo systemctl reload ssh 2>/dev/null || sudo systemctl reload sshd 2>/dev/null
```

### fail2ban

```bash
sudo systemctl enable --now fail2ban
sudo fail2ban-client status
```

### AppArmor

```bash
sudo aa-status
# enforce profiles relevant to your services; do not disable globally
```

### Kernel / sysctl (network hardening)

Drop into `/etc/sysctl.d/99-security-profile.conf`:

```conf
net.ipv4.conf.all.rp_filter = 1
net.ipv4.conf.default.rp_filter = 1
net.ipv4.icmp_echo_ignore_broadcasts = 1
net.ipv4.conf.all.accept_redirects = 0
net.ipv4.conf.default.accept_redirects = 0
net.ipv4.conf.all.send_redirects = 0
net.ipv4.conf.all.accept_source_route = 0
net.ipv4.tcp_syncookies = 1
net.ipv6.conf.all.accept_redirects = 0
net.ipv6.conf.default.accept_redirects = 0
kernel.kptr_restrict = 2
kernel.dmesg_restrict = 1
fs.protected_hardlinks = 1
fs.protected_symlinks = 1
```

```bash
sudo sysctl --system
```

### Audit + integrity

```bash
sudo systemctl enable --now auditd
sudo lynis audit system --quick
# AIDE: sudo aideinit && sudo mv /var/lib/aide/aide.db.new /var/lib/aide/aide.db
```

### ClamAV (malware scan of app tree — optional)

```bash
sudo systemctl enable --now clamav-freshclam
# sudo freshclam
sudo clamscan -r -i /workspace --exclude-dir=node_modules || true
```

---

## 5. Ten parallel agents — Noble host avenues

When the **target is an Ubuntu 24.04 host** (not only the web app), map the
fixed ten codenames to host depth:

| Code | Noble depth focus |
| --- | --- |
| `SURF` | Listening sockets, systemd units, exposed paths, docker/podman if any |
| `AUTH` | SSH, sudoers, PAM pwquality, users with shells, SSH keys |
| `INJT` | Cron/systemd ExecStart injection, world-writable PATH dirs |
| `SECR` | `/etc`, home `.*history`, cloud-init, leftover `.env`, key files mode |
| `SUPP` | `apt list --upgradable`, held packages, third-party PPAs |
| `NETW` | nmap local, ufw/nft, shared NICs, IPv6 exposure |
| `DATA` | World-readable homes, DB sockets, backup perms |
| `CLNT` | N/A → browser agents on any hosted web UI; cookie flags |
| `SERV` | AppArmor denials, capabilities (`getcap -r /usr`), SUID inventory |
| `TAIL` | journalctl + auth.log + ufw.log secret/leak watch |

Spawn all ten in parallel per `parallel-agents.md`; attach this file as
`HOST_OS=ubuntu-24.04-noble` in the target brief.

---

## 6. Grok Build sandbox vs real Noble host

| Context | What agents can do |
| --- | --- |
| Grok Build live preview | Self-recon of the **app** (headers, loopback ports, source secrets, log tail). Full `apt install` / UFW may be restricted. |
| User's Ubuntu 24.04 machine / VM / VPS | Full toolkit + hardening above, **only with user authorization**. |

When running inside a non-Ubuntu container, still **emit Noble-ready scripts and
the skill profile** so agents implement on Noble later. Label residual risk:
"not verified on live Noble kernel X.Y".

---

## 7. One-shot profile script (agent deliverable)

Write `scripts/ubuntu-noble-security-profile.sh` when shipping host tooling:

```bash
#!/usr/bin/env bash
# Ubuntu 24.04 Noble — authorized local security profile (read-mostly)
set -euo pipefail
. /etc/os-release || true
echo "== OS: ${PRETTY_NAME:-unknown} =="
echo "== Listeners =="
ss -lntup || true
echo "== Nmap localhost (common ports) =="
if command -v nmap >/dev/null; then
  nmap -sT -Pn -p 22,80,443,3000,5173,8080,8443 127.0.0.1 || true
fi
echo "== UFW =="
ufw status verbose 2>/dev/null || true
echo "== Failed auth (tail) =="
journalctl -u ssh --since "24 hours ago" -p err --no-pager 2>/dev/null | tail -n 30 || true
echo "== Upgradable =="
apt list --upgradable 2>/dev/null | head || true
echo "== Catch the tail sample =="
journalctl -n 40 --no-pager 2>/dev/null || true
echo "== Done =="
```

Make executable; never point nmap at non-owned targets.
