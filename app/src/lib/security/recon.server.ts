import { execFile } from "node:child_process";
import { promises as fs } from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import { analyzeHeaders, type NetworkScan, type PortResult, type SecretHit } from "./scan-engine";
import type { NobleHostInfo } from "./types";

const execFileAsync = promisify(execFile);

const PORTS: { port: number; label: string }[] = [
  { port: 8080, label: "app" },
  { port: 3000, label: "alt-node" },
  { port: 5173, label: "vite-default" },
  { port: 80, label: "http" },
  { port: 443, label: "https" },
  { port: 22, label: "ssh" },
];

const NOBLE_KIT = [
  "nmap",
  "tcpdump",
  "curl",
  "jq",
  "rg",
  "ufw",
  "fail2ban-client",
  "lynis",
  "aa-status",
  "auditctl",
  "ss",
  "journalctl",
] as const;

async function probePort(port: number): Promise<boolean> {
  try {
    const { stdout } = await execFileAsync(
      "bash",
      [
        "-c",
        `timeout 0.4 bash -c 'echo > /dev/tcp/127.0.0.1/${port}' 2>/dev/null && echo open || echo closed`,
      ],
      { timeout: 1500 },
    );
    return stdout.trim() === "open";
  } catch {
    return false;
  }
}

async function which(bin: string): Promise<boolean> {
  try {
    await execFileAsync("bash", ["-c", `command -v ${bin}`], { timeout: 1000 });
    return true;
  } catch {
    return false;
  }
}

export async function scanNetworkSelf(origin = "http://127.0.0.1:8080"): Promise<NetworkScan> {
  const headers: Record<string, string> = {};
  let status: number | null = null;
  const notes: string[] = [];

  try {
    const res = await fetch(origin + "/", {
      method: "HEAD",
      redirect: "manual",
      signal: AbortSignal.timeout(4000),
    });
    status = res.status;
    res.headers.forEach((v, k) => {
      headers[k] = v;
    });
  } catch (err) {
    notes.push(`HEAD failed: ${err instanceof Error ? err.message : String(err)}`);
    try {
      const res = await fetch(origin + "/", {
        method: "GET",
        redirect: "manual",
        signal: AbortSignal.timeout(4000),
      });
      status = res.status;
      res.headers.forEach((v, k) => {
        headers[k] = v;
      });
      notes.push("Fell back to GET for headers");
    } catch (err2) {
      notes.push(`GET failed: ${err2 instanceof Error ? err2.message : String(err2)}`);
    }
  }

  const ports: PortResult[] = [];
  for (const p of PORTS) {
    const open = await probePort(p.port);
    ports.push({ port: p.port, open, label: p.label });
  }

  const { missing, present } = analyzeHeaders(headers);

  try {
    const { stdout } = await execFileAsync("ss", ["-lnt"], { timeout: 2000 });
    const lines = stdout.split("\n").filter((l) => l.includes(":8080"));
    if (lines.length) notes.push(`ss: ${lines[0].trim()}`);
  } catch {
    notes.push("ss not available or failed");
  }

  if (await which("nmap")) {
    try {
      const { stdout } = await execFileAsync(
        "nmap",
        ["-sT", "-Pn", "-p", "22,80,443,8080", "127.0.0.1"],
        { timeout: 20000 },
      );
      const openLines = stdout
        .split("\n")
        .filter((l) => /open/.test(l))
        .slice(0, 6);
      if (openLines.length) notes.push(`nmap: ${openLines.join(" | ")}`);
      else notes.push("nmap: scan complete (no open ports reported in subset)");
    } catch {
      notes.push("nmap present but scan failed (permissions?)");
    }
  } else {
    notes.push("nmap not installed — on Noble: apt-get install -y nmap");
  }

  return {
    ts: Date.now(),
    origin,
    status,
    headers,
    missingHeaders: missing,
    presentHeaders: present,
    ports,
    notes,
  };
}

const SECRET_RE =
  /(?:api[_-]?key\s*[:=]\s*['"][^'"]+['"]|secret[_-]?key\s*[:=]|password\s*[:=]\s*['"][^'"]+['"]|BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY|bearer\s+[a-z0-9._-]{20,}|postgres(?:ql)?:\/\/[^\s'"]+|sk_live_[a-z0-9]+)/i;

async function walkFiles(dir: string, acc: string[], depth = 0): Promise<void> {
  if (depth > 6 || acc.length > 400) return;
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const ent of entries) {
    if (ent.name === "node_modules" || ent.name === ".git" || ent.name === "dist") continue;
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) await walkFiles(full, acc, depth + 1);
    else if (/\.(ts|tsx|js|jsx|mjs|cjs|json|css|html|sh)$/.test(ent.name)) acc.push(full);
  }
}

export async function scanSecrets(root = "/workspace/src"): Promise<SecretHit[]> {
  const files: string[] = [];
  await walkFiles(root, files);
  const hits: SecretHit[] = [];
  for (const file of files) {
    let text: string;
    try {
      text = await fs.readFile(file, "utf8");
    } catch {
      continue;
    }
    const lines = text.split("\n");
    lines.forEach((line, idx) => {
      if (
        SECRET_RE.test(line) &&
        !line.includes("SECRET_RE") &&
        !line.includes("password|token") &&
        !line.includes("api[_-]?key")
      ) {
        hits.push({
          file: file.replace("/workspace/", ""),
          line: idx + 1,
          snippet: line.trim().slice(0, 120),
          severity: "high",
        });
      }
    });
    if (hits.length > 40) break;
  }
  return hits;
}

export async function tailLog(maxLines = 80): Promise<string[]> {
  const lines: string[] = [];
  try {
    const text = await fs.readFile("/tmp/app-startup.log", "utf8");
    lines.push(...text.split("\n").filter(Boolean).slice(-maxLines));
  } catch {
    /* optional */
  }

  if (await which("journalctl")) {
    try {
      const { stdout } = await execFileAsync("journalctl", ["-n", "20", "--no-pager"], {
        timeout: 3000,
      });
      for (const l of stdout.split("\n").filter(Boolean)) {
        lines.push(`[journal] ${l}`);
      }
    } catch {
      lines.push("[journal] journalctl not readable in this environment");
    }
  }

  if (lines.length === 0) {
    const now = new Date().toISOString();
    return [
      `[${now}] security-profile: catch-the-tail online`,
      `[${now}] target profile: Ubuntu 24.04 Noble (noble)`,
      `[${now}] listening probe ready origin=http://127.0.0.1:8080`,
      `[${now}] agents: SURF AUTH INJT SECR SUPP NETW DATA CLNT SERV TAIL`,
      `[${now}] authorization boundary: app-under-build + owned Noble host only`,
      `[${now}] script: scripts/ubuntu-noble-security-profile.sh`,
    ];
  }
  return lines.slice(-maxLines);
}

export async function countRoutes(): Promise<number> {
  const dir = "/workspace/src/routes";
  const files: string[] = [];
  await walkFiles(dir, files);
  return files.filter((f) => /\.(tsx|ts)$/.test(f)).length;
}

export async function hasAuthLib(): Promise<boolean> {
  try {
    await fs.access("/workspace/src/lib/auth/server.ts");
    return true;
  } catch {
    return false;
  }
}

export async function depCount(): Promise<number> {
  try {
    const raw = await fs.readFile("/workspace/package.json", "utf8");
    const pkg = JSON.parse(raw) as { dependencies?: Record<string, string> };
    return Object.keys(pkg.dependencies ?? {}).length;
  } catch {
    return 0;
  }
}

export function logHasLeak(lines: string[]): boolean {
  return lines.some((l) =>
    /password\s*[:=]|api[_-]?key\s*[:=]|bearer\s+[a-z0-9]|BEGIN PRIVATE KEY/i.test(l),
  );
}

export async function probeNobleHost(): Promise<NobleHostInfo> {
  let prettyName = "Ubuntu 24.04 LTS (profile target)";
  let versionId = "24.04";
  let codename = "noble";
  let kernel = "";
  let arch = "";
  const notes: string[] = [];

  try {
    const text = await fs.readFile("/etc/os-release", "utf8");
    const get = (k: string) => {
      const m = text.match(new RegExp(`^${k}=(?:\"([^\"]*)\"|([^\\n]*))`, "m"));
      return (m?.[1] ?? m?.[2] ?? "").trim();
    };
    prettyName = get("PRETTY_NAME") || prettyName;
    versionId = get("VERSION_ID") || versionId;
    codename = get("VERSION_CODENAME") || codename;
  } catch {
    notes.push("No /etc/os-release — emitting Noble-ready profile for deployment host");
  }

  try {
    const { stdout } = await execFileAsync("uname", ["-r"], { timeout: 1000 });
    kernel = stdout.trim();
  } catch {
    kernel = "unknown";
  }
  try {
    const { stdout } = await execFileAsync("uname", ["-m"], { timeout: 1000 });
    arch = stdout.trim();
  } catch {
    arch = "unknown";
  }

  const isNoble = codename === "noble" || versionId === "24.04";
  if (!isNoble) {
    notes.push(
      `Runtime is ${prettyName}; toolkit & script still target Ubuntu 24.04 noble for your host.`,
    );
  }

  const presence = await Promise.all(NOBLE_KIT.map(async (bin) => [bin, await which(bin)] as const));
  const map = Object.fromEntries(presence);

  const aptKit = [
    { pkg: "nmap", present: !!map.nmap },
    { pkg: "tcpdump", present: !!map.tcpdump },
    { pkg: "curl", present: !!map.curl },
    { pkg: "jq", present: !!map.jq },
    { pkg: "ripgrep", present: !!map.rg },
    { pkg: "ufw", present: !!map.ufw },
    { pkg: "fail2ban", present: !!map["fail2ban-client"] },
    { pkg: "lynis", present: !!map.lynis },
    { pkg: "apparmor", present: !!map["aa-status"] },
    { pkg: "auditd", present: !!map.auditctl },
  ];

  notes.push("Self-recon only — never nmap non-owned networks");
  notes.push("Host one-shot: bash scripts/ubuntu-noble-security-profile.sh");

  return {
    prettyName,
    versionId,
    codename,
    isNoble,
    kernel,
    arch,
    hasNmap: !!map.nmap,
    hasUfw: !!map.ufw,
    hasSs: !!map.ss,
    hasJournalctl: !!map.journalctl,
    hasTcpdump: !!map.tcpdump,
    aptKit,
    notes,
  };
}
