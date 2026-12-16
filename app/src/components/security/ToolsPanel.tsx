import { AVENUES } from "@/lib/security/avenues";
import { Boxes, Terminal } from "lucide-react";

const TOOLS = [
  { name: "Self-nmap / port probe", use: "Loopback listeners · :8080 focus" },
  { name: "curl header probe", use: "CSP, XCTO, frame, HSTS, cookies" },
  { name: "ss / netstat", use: "Process-bound sockets" },
  { name: "Secret regex sweep", use: "src/ · no external targets" },
  { name: "Catch the Tail", use: "Live log redaction watch" },
  { name: "OWASP fusion", use: "A01–A10 + ASVS extras" },
  { name: "npm audit path", use: "Supply-chain avenue SUPP" },
  { name: "Ten-agent swarm", use: "Parallel breadth → depth" },
];

export function ToolsPanel() {
  return (
    <section className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)]">
      <header className="flex items-center gap-2 border-b border-[var(--color-border)] px-4 py-3">
        <Terminal className="h-4 w-4 text-[var(--color-muted)]" />
        <h2 className="text-sm font-medium">Tooling arsenal</h2>
      </header>
      <ul className="divide-y divide-[var(--color-border)]">
        {TOOLS.map((t) => (
          <li key={t.name} className="flex items-start justify-between gap-3 px-4 py-2.5">
            <div>
              <div className="text-sm text-[var(--color-fg)]">{t.name}</div>
              <div className="text-[11px] text-[var(--color-muted)]">{t.use}</div>
            </div>
          </li>
        ))}
      </ul>
      <div className="border-t border-[var(--color-border)] px-4 py-3">
        <div className="mb-2 flex items-center gap-2 text-[11px] uppercase tracking-wider text-[var(--color-subtle)]">
          <Boxes className="h-3.5 w-3.5" />
          Agent roster
        </div>
        <div className="flex flex-wrap gap-1.5">
          {AVENUES.map((a) => (
            <span
              key={a.code}
              className="rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-bg)] px-2 py-0.5 font-mono text-[10px] text-[var(--color-accent)]"
            >
              {a.code}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
