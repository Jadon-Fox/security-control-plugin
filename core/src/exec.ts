import { execFile } from "node:child_process";

export const ALLOWED_BINS = [
  "nmap",
  "ss",
  "osv-scanner",
  "gitleaks",
  "journalctl",
  "aa-status",
  "ubuntu-security-status",
  "npm",
  "uname",
  "sudo",
  "ls",
] as const;
export type AllowedBin = (typeof ALLOWED_BINS)[number];

/** Binaries that may only ever be asked for their version. */
const VERSION_ONLY: ReadonlySet<string> = new Set(["sudo", "ls"]);

export interface RunOpts {
  cwd?: string;
  timeoutMs?: number;
  maxBufferBytes?: number;
}

export interface RunResult {
  /** True when the binary is not installed. */
  missing: boolean;
  code: number | null;
  stdout: string;
  stderr: string;
  timedOut: boolean;
}

/**
 * Run an allow-listed binary with an argv array. Never uses a shell, so
 * arguments cannot be reinterpreted as commands.
 */
export function run(bin: AllowedBin, args: readonly string[], opts: RunOpts = {}): Promise<RunResult> {
  if (!(ALLOWED_BINS as readonly string[]).includes(bin)) {
    return Promise.reject(new Error(`binary not allowed: ${bin}`));
  }
  if (VERSION_ONLY.has(bin) && !(args.length === 1 && args[0] === "--version")) {
    return Promise.reject(new Error(`${bin} may only be run with --version`));
  }
  return new Promise((resolve) => {
    execFile(
      bin,
      [...args],
      {
        cwd: opts.cwd,
        timeout: opts.timeoutMs ?? 15_000,
        maxBuffer: opts.maxBufferBytes ?? 8 * 1024 * 1024,
        windowsHide: true,
      },
      (err, stdout, stderr) => {
        const e = err as (NodeJS.ErrnoException & { killed?: boolean; code?: number | string }) | null;
        if (e && e.code === "ENOENT") {
          resolve({ missing: true, code: null, stdout: "", stderr: "", timedOut: false });
          return;
        }
        resolve({
          missing: false,
          code: e ? (typeof e.code === "number" ? e.code : null) : 0,
          stdout: String(stdout ?? ""),
          stderr: String(stderr ?? ""),
          timedOut: Boolean(e?.killed),
        });
      },
    );
  });
}
