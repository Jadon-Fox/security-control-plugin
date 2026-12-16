# Ubuntu 26.04 LTS — Host Security Profile

Use when `/etc/os-release` reports `VERSION_ID="26.04"`. `scc host` selects this
profile automatically. Read the codename from the host; this page does not
assume one.

**Authorization:** probe and harden only hosts you own.

## What is verified, and how

| Claim | Source | Verified on a 26.04 host? |
| --- | --- | --- |
| `sudo-rs` is the default `sudo` | Canonical, "What's new in security for Ubuntu 26.04 LTS" (2026-04-10) | **No** |
| `rust-coreutils` provides core utilities; GNU coreutils stays available as a fallback | same post | **No** |
| Kernel baseline 7.0 | same post (no exact release stated) | **No** |
| Apache 2.4.66 disables TLS 1.0/1.1 by default; Nginx 1.28.2 defaults to TLS 1.2/1.3 | same post | **No** |
| OpenSSH 10.2; hybrid post-quantum key exchange `mlkem768x25519-sha256` on by default; DSA removed and DSA host keys no longer generated | same post | **No** |
| sshd no longer reads `~/.pam_environment` | same post | **No** |
| OpenLDAP runs in AppArmor enforce mode; SSSD runs as a dedicated non-root user | same post | **No** |
| TPM-backed full-disk encryption generally available | same post | **No** |

The post body was read through an extracted summary, not verbatim. Confirm each
row on a real 26.04 host before relying on it. The scanner's own checks (sysctl,
AppArmor, sshd, updates) read the live host and do not depend on this table.

**The post does not state** a default firewall, an Ubuntu Security Guide (USG)
profile, or a CIS benchmark for 26.04. Do not claim any.

## What `scc host` does here

- Records which implementation provides `sudo` (`sudo` or `sudo-rs`) and
  coreutils (`gnu` or `uutils`) in the report's host facts, so a finding or a
  failed command can be read in context.
- Runs the same live checks as on 24.04: sysctl hardening, AppArmor, sshd
  effective configuration (first value wins, includes expanded), automatic
  updates, pending reboot.

## Differences to keep in mind when hardening

- **sudo-rs:** if a runbook relies on GNU sudo flags or `sudoers` features, test
  it. Run `sudo --version` to see which one you have.
- **rust-coreutils:** scripts that parse `ls`, `cp`, `mv` or `rm` output or rely
  on obscure flags may behave differently; fall back to GNU where needed.
- **SSH:** DSA keys no longer work; migrate any DSA host or user keys.
- **Web servers:** clients limited to TLS 1.0/1.1 will fail against stock
  Apache; that is intended.

## Baseline commands

```bash
. /etc/os-release; echo "$PRETTY_NAME $VERSION_ID $VERSION_CODENAME"
uname -r
sudo --version | head -1
ls --version | head -1
sshd -T 2>/dev/null | rg -i 'permitrootlogin|passwordauthentication|kexalgorithms'
```

Package names, `ufw`, `lynis` and the rest of the toolkit: see
`ubuntu-24-noble.md`; confirm each package exists on 26.04 with
`apt-cache policy <pkg>` before scripting installs.
