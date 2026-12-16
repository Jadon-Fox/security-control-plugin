import { promises as fs } from "node:fs";
import path from "node:path";
import { type Check, type CheckResult, mk, skip, type ScanContext } from "../check.ts";
import { run as exec } from "../exec.ts";
import { selectProfile } from "../hosts/profiles.ts";
import type { Finding, HostFacts } from "../model.ts";

const hostPath = (ctx: Pick<ScanContext, "hostRoot">, p: string) => path.join(ctx.hostRoot, p);

async function read(ctx: Pick<ScanContext, "hostRoot">, p: string): Promise<string | null> {
  try {
    return (await fs.readFile(hostPath(ctx, p), "utf8")).trim();
  } catch {
    return null;
  }
}

export function parseOsRelease(text: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const line of text.split("\n")) {
    const m = line.match(/^([A-Z0-9_]+)=(?:"([^"]*)"|'([^']*)'|(.*))$/);
    if (m?.[1]) out[m[1]] = (m[2] ?? m[3] ?? m[4] ?? "").trim();
  }
  return out;
}

async function onPath(bin: string): Promise<boolean> {
  for (const dir of (process.env.PATH ?? "").split(":")) {
    try {
      await fs.access(path.join(dir, bin), fs.constants.X_OK);
      return true;
    } catch {
      /* next */
    }
  }
  return false;
}

export async function readHostFacts(ctx: Pick<ScanContext, "hostRoot">): Promise<HostFacts> {
  const os = parseOsRelease((await read(ctx, "etc/os-release")) ?? "");
  const kernel = (await exec("uname", ["-r"])).stdout.trim();
  const arch = (await exec("uname", ["-m"])).stdout.trim();
  const versionId = os.VERSION_ID ?? "";
  const bins = ["nmap", "ss", "osv-scanner", "gitleaks", "journalctl", "lynis", "ufw", "aa-status", "tcpdump"];
  const tools = Object.fromEntries(await Promise.all(bins.map(async (b) => [b, await onPath(b)] as const)));
  const sudo = await exec("sudo", ["--version"]);
  const ls = await exec("ls", ["--version"]);
  const implementations: Record<string, string> = {};
  if (!sudo.missing) implementations.sudo = /sudo-rs/i.test(sudo.stdout) ? "sudo-rs" : "sudo";
  if (!ls.missing) implementations.coreutils = /uutils/i.test(ls.stdout) ? "uutils" : /GNU coreutils/i.test(ls.stdout) ? "gnu" : "other";
  return {
    prettyName: os.PRETTY_NAME ?? "unknown",
    versionId,
    codename: os.VERSION_CODENAME ?? "",
    kernel,
    arch,
    profile: selectProfile(versionId),
    tools,
    implementations,
  };
}

interface SysctlRule {
  key: string;
  bad: (v: string) => boolean;
  severity: Finding["severity"];
  title: string;
  want: string;
}

const SYSCTL: readonly SysctlRule[] = [
  { key: "kernel.randomize_va_space", bad: (v) => v !== "2", severity: "high", title: "ASLR is not fully enabled", want: "2" },
  { key: "kernel.kptr_restrict", bad: (v) => v === "0", severity: "medium", title: "Kernel pointers are exposed to unprivileged users", want: "1 or 2" },
  { key: "kernel.dmesg_restrict", bad: (v) => v === "0", severity: "low", title: "dmesg is readable by unprivileged users", want: "1" },
  { key: "kernel.yama.ptrace_scope", bad: (v) => v === "0", severity: "medium", title: "Any process may ptrace any same-UID process", want: "1 or higher" },
  { key: "fs.protected_hardlinks", bad: (v) => v !== "1", severity: "medium", title: "Hardlink protection is off", want: "1" },
  { key: "fs.protected_symlinks", bad: (v) => v !== "1", severity: "medium", title: "Symlink protection is off", want: "1" },
  { key: "fs.suid_dumpable", bad: (v) => v === "1", severity: "medium", title: "SUID programs dump core readable by the owner (mode 1)", want: "0 or 2" },
  { key: "net.ipv4.conf.all.rp_filter", bad: (v) => v === "0", severity: "low", title: "Reverse-path filtering is off", want: "1 or 2" },
];

async function sysctl(ctx: ScanContext): Promise<CheckResult> {
  const findings: Finding[] = [];
  let readable = 0;
  for (const r of SYSCTL) {
    const v = await read(ctx, `proc/sys/${r.key.replaceAll(".", "/")}`);
    if (v === null) continue;
    readable++;
    if (r.bad(v)) {
      findings.push(mk(ctx, {
        ruleId: `SERV-sysctl-${r.key}`, avenue: "SERV", severity: r.severity, confidence: "verified",
        title: r.title, subject: r.key,
        evidence: [{ tool: "procfs", observed: `${r.key} = ${v} (want ${r.want})` }],
        remediation: `Set ${r.key}=${r.want.split(" ")[0]} via a file in /etc/sysctl.d/.`, refs: ["owasp:2025:A02", "cis:linux-kernel"],
      }));
    }
  }
  return readable === 0 ? skip("not-applicable", "/proc/sys not readable on this target") : { findings };
}

async function apparmor(ctx: ScanContext): Promise<CheckResult> {
  const v = await read(ctx, "sys/module/apparmor/parameters/enabled");
  if (v === null) return skip("not-applicable", "AppArmor kernel module not present");
  if (v === "Y") return { findings: [] };
  return {
    findings: [mk(ctx, {
      ruleId: "SERV-apparmor-disabled", avenue: "SERV", severity: "medium", confidence: "verified",
      title: "AppArmor is not enabled", subject: "apparmor",
      evidence: [{ tool: "sysfs", observed: `apparmor enabled = ${v}` }],
      remediation: "Enable AppArmor and keep profiles in enforce mode.", refs: ["owasp:2025:A02"],
    })],
  };
}

/** sshd uses the first value it sees, includes are expanded in place, Match ends global scope. */
export async function effectiveSshd(ctx: Pick<ScanContext, "hostRoot">): Promise<Map<string, string> | null> {
  const main = await read(ctx, "etc/ssh/sshd_config");
  if (main === null) return null;
  const effective = new Map<string, string>();
  const parse = async (text: string): Promise<boolean> => {
    for (const raw of text.split("\n")) {
      const line = raw.replace(/#.*/, "").trim();
      if (!line) continue;
      const [kw, ...rest] = line.split(/\s+/);
      const key = (kw ?? "").toLowerCase();
      if (key === "match") return false;
      if (key === "include") {
        for (const pat of rest) {
          const dir = path.dirname(pat);
          const base = path.basename(pat);
          const re = new RegExp("^" + base.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".") + "$");
          const names = (await fs.readdir(hostPath(ctx, dir)).catch(() => [] as string[])).filter((n) => re.test(n)).sort();
          for (const n of names) {
            const t = await read(ctx, path.join(dir, n));
            if (t !== null && !(await parse(t))) return false;
          }
        }
        continue;
      }
      if (!effective.has(key)) effective.set(key, rest.join(" ").toLowerCase());
    }
    return true;
  };
  await parse(main);
  return effective;
}

async function ssh(ctx: ScanContext): Promise<CheckResult> {
  const cfg = await effectiveSshd(ctx);
  if (cfg === null) return skip("not-applicable", "no /etc/ssh/sshd_config (sshd not installed or not readable)");
  const rules: { key: string; bad: (v: string | undefined) => boolean; severity: Finding["severity"]; title: string; fix: string }[] = [
    { key: "permitrootlogin", bad: (v) => v === "yes", severity: "high", title: "sshd permits root login with a password", fix: "PermitRootLogin prohibit-password (or no)" },
    { key: "permitemptypasswords", bad: (v) => v === "yes", severity: "critical", title: "sshd permits empty passwords", fix: "PermitEmptyPasswords no" },
    { key: "passwordauthentication", bad: (v) => v === undefined || v === "yes", severity: "medium", title: "sshd allows password authentication", fix: "PasswordAuthentication no (use keys)" },
    { key: "x11forwarding", bad: (v) => v === "yes", severity: "low", title: "sshd allows X11 forwarding", fix: "X11Forwarding no" },
    { key: "maxauthtries", bad: (v) => v !== undefined && Number(v) > 6, severity: "low", title: "sshd allows many authentication attempts", fix: "MaxAuthTries 4" },
  ];
  const findings = rules.filter((r) => r.bad(cfg.get(r.key))).map((r) =>
    mk(ctx, {
      ruleId: `AUTH-sshd-${r.key}`, avenue: "AUTH", severity: r.severity, confidence: "verified",
      title: r.title, subject: r.key,
      evidence: [{ tool: "sshd_config", observed: `${r.key} = ${cfg.get(r.key) ?? "(unset; default applies)"}` }],
      remediation: `Set ${r.fix} in /etc/ssh/sshd_config.d/.`, refs: ["owasp:2025:A07", "cis:ssh"],
    }),
  );
  return { findings };
}

async function updates(ctx: ScanContext): Promise<CheckResult> {
  const auto = await read(ctx, "etc/apt/apt.conf.d/20auto-upgrades");
  const findings: Finding[] = [];
  if (auto === null) return skip("not-applicable", "no apt auto-upgrade config");
  if (!/Unattended-Upgrade\s+"1"/.test(auto)) {
    findings.push(mk(ctx, {
      ruleId: "SUPP-unattended-upgrades-off", avenue: "SUPP", severity: "medium", confidence: "verified",
      title: "Automatic security updates are not enabled", subject: "unattended-upgrades",
      evidence: [{ tool: "apt.conf.d", observed: "APT::Periodic::Unattended-Upgrade is not \"1\"" }],
      remediation: "Install unattended-upgrades and enable APT::Periodic::Unattended-Upgrade \"1\".", refs: ["owasp:2025:A03", "owasp:2025:A06"],
    }));
  }
  if ((await read(ctx, "var/run/reboot-required")) !== null) {
    findings.push(mk(ctx, {
      ruleId: "SUPP-reboot-required", avenue: "SUPP", severity: "low", confidence: "verified",
      title: "A reboot is pending to finish applying updates", subject: "reboot-required",
      evidence: [{ tool: "var/run", observed: "/var/run/reboot-required exists" }],
      remediation: "Reboot in a maintenance window.", refs: ["owasp:2025:A03"],
    }));
  }
  return { findings };
}

export const checks: Check[] = [
  { id: "host.sysctl", avenue: "SERV", scope: "host", run: sysctl },
  { id: "host.apparmor", avenue: "SERV", scope: "host", run: apparmor },
  { id: "host.sshd", avenue: "AUTH", scope: "host", run: ssh },
  { id: "host.updates", avenue: "SUPP", scope: "host", run: updates },
];
