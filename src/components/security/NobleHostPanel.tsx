import { cn } from "@/lib/utils";
import type { NobleHostInfo } from "@/lib/security/types";
import { HardDrive, Package, ShieldCheck } from "lucide-react";

export type { NobleHostInfo };

const DEFAULT_KIT = [
  "nmap",
  "tcpdump",
  "curl",
  "jq",
  "ripgrep",
  "ufw",
  "fail2ban",
  "lynis",
  "apparmor",
  "auditd",
];

export function NobleHostPanel({
  host,
  loading,
}: {
  host: NobleHostInfo | null;
  loading?: boolean;
}) {
  const kit = host?.aptKit?.length
    ? host.aptKit
    : DEFAULT_KIT.map((pkg) => ({ pkg, present: false }));

  return (
    <section className="flex h-full flex-col rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)]">
      <header className="flex items-center justify-between border-b border-[var(--color-border)] px-4 py-3">
        <div className="flex items-center gap-2">
          <HardDrive className="h-4 w-4 text-[var(--color-accent)]" />
          <h2 className="text-sm font-medium">Ubuntu 24.04 Noble</h2>
        </div>
        <span
          className={cn(
            "rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider",
            host?.isNoble
              ? "border-[var(--color-ok)]/30 bg-[var(--color-ok)]/10 text-[var(--color-ok)]"
              : "border-[var(--color-medium)]/30 bg-[var(--color-medium)]/10 text-[var(--color-medium)]",
          )}
        >
          {host?.isNoble ? "noble target" : "profile for noble"}
        </span>
      </header>
      <div className="flex-1 space-y-4 p-4">
        {loading && !host ? (
          <p className="text-sm text-[var(--color-muted)]">Reading host identity…</p>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2">
                <div className="text-[10px] uppercase tracking-wider text-[var(--color-subtle)]">OS</div>
                <div className="mt-0.5 text-sm text-[var(--color-fg)]">
                  {host?.prettyName || "Ubuntu 24.04 LTS (profile)"}
                </div>
                <div className="font-mono text-[11px] text-[var(--color-muted)]">
                  {host?.codename || "noble"} · {host?.versionId || "24.04"}
                </div>
              </div>
              <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2">
                <div className="text-[10px] uppercase tracking-wider text-[var(--color-subtle)]">Kernel</div>
                <div className="mt-0.5 font-mono text-[11px] leading-snug text-[var(--color-muted)]">
                  {host?.kernel || "—"}
                </div>
                <div className="font-mono text-[11px] text-[var(--color-subtle)]">{host?.arch || "—"}</div>
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center gap-2 text-[11px] uppercase tracking-wider text-[var(--color-subtle)]">
                <Package className="h-3.5 w-3.5" />
                Noble toolkit presence
              </div>
              <div className="flex flex-wrap gap-1.5">
                {kit.map((k) => (
                  <span
                    key={k.pkg}
                    className={cn(
                      "rounded-[var(--radius-sm)] border px-2 py-0.5 font-mono text-[10px]",
                      k.present
                        ? "border-[var(--color-ok)]/30 bg-[var(--color-ok)]/10 text-[var(--color-ok)]"
                        : "border-[var(--color-border)] bg-[var(--color-elevated)] text-[var(--color-subtle)]",
                    )}
                  >
                    {k.pkg}
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] p-3">
              <div className="mb-2 flex items-center gap-2 text-[11px] uppercase tracking-wider text-[var(--color-subtle)]">
                <ShieldCheck className="h-3.5 w-3.5" />
                Host install (Noble)
              </div>
              <pre className="overflow-x-auto whitespace-pre-wrap font-mono text-[10px] leading-relaxed text-[var(--color-muted)] scrollbar-thin">{`sudo apt-get update && sudo DEBIAN_FRONTEND=noninteractive \\
  apt-get install -y --no-install-recommends \\
  nmap tcpdump iproute2 curl jq ripgrep netcat-openbsd \\
  ufw fail2ban lynis auditd unattended-upgrades`}</pre>
              <p className="mt-2 text-[11px] text-[var(--color-subtle)]">
                Full kit + sysctl + UFW playbook: skill{" "}
                <span className="font-mono text-[var(--color-accent)]">security-profile</span> →{" "}
                <span className="font-mono">references/ubuntu-24-noble.md</span>
              </p>
              <p className="mt-1 font-mono text-[10px] text-[var(--color-muted)]">
                scripts/ubuntu-noble-security-profile.sh
              </p>
            </div>

            {host?.notes?.length ? (
              <ul className="space-y-1 font-mono text-[10px] text-[var(--color-muted)]">
                {host.notes.map((n) => (
                  <li key={n}>· {n}</li>
                ))}
              </ul>
            ) : null}
          </>
        )}
      </div>
    </section>
  );
}
