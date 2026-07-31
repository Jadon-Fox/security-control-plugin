import { useMemo, useState } from "react";
import {
  buildOneProductGates,
  gateScore,
  P1_PATCH_SNIPPET,
  type GateStatus,
} from "@/lib/security/one-product";
import { Button } from "@/components/ui/button";
import { copyText } from "@/lib/security/export";
import { Check, Copy, AlertTriangle, XCircle, MinusCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export function OneProductPanel() {
  const [simulateP1Fixed, setSimulateP1Fixed] = useState(false);
  const [copied, setCopied] = useState(false);

  const gates = useMemo(() => {
    const g = buildOneProductGates({ includeP1Bypass: !simulateP1Fixed });
    if (simulateP1Fixed) {
      return g.map((x) =>
        x.id === "C-P1-ORDER"
          ? { ...x, status: "pass" as const, detail: "Lock re-applied after F6b imply (simulated)" }
          : x,
      );
    }
    return g;
  }, [simulateP1Fixed]);

  const score = useMemo(() => gateScore(gates), [gates]);

  const onCopyPatch = async () => {
    const ok = await copyText(P1_PATCH_SNIPPET);
    setCopied(ok);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-4">
      <div className="relative overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 sm:p-6">
        <div className="pointer-events-none absolute inset-0 grid-scan opacity-30" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--color-subtle)]">
              tip b1c6032 · second-look gates
            </div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              ONE_PRODUCT combined A+B lock
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-[var(--color-muted)]">
              Forever product path: train A and B together, board{" "}
              <span className="font-mono text-[var(--color-fg)]">one_combined_A_B</span>, refuse dual
              A-only narratives. Honesty tests stay GREEN after every rebuild.
            </p>
          </div>
          <div className="flex gap-2">
            <Stat label="pass" value={score.pass} tone="ok" />
            <Stat label="fail" value={score.fail} tone="crit" />
            <Stat label="warn" value={score.warn} tone="high" />
            <Stat
              label="forever"
              value={score.foreverReady ? "YES" : "NO"}
              tone={score.foreverReady ? "ok" : "high"}
            />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          size="sm"
          variant={simulateP1Fixed ? "accent" : "secondary"}
          onClick={() => setSimulateP1Fixed((v) => !v)}
        >
          {simulateP1Fixed ? "P1 fix simulated ON" : "Simulate P1 parse-order fix"}
        </Button>
        <Button type="button" size="sm" variant="secondary" onClick={onCopyPatch}>
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? "Copied P1 patch" : "Copy P1 C patch"}
        </Button>
      </div>

      <div className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)]">
        <ul className="divide-y divide-[var(--color-border)]">
          {gates.map((g) => (
            <li key={g.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-start sm:gap-4">
              <div className="flex w-full items-center gap-2 sm:w-40 sm:shrink-0">
                <StatusIcon status={g.status} />
                <span className="font-mono text-[11px] text-[var(--color-accent)]">{g.id}</span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium text-[var(--color-fg)]">{g.title}</span>
                  <span className="rounded-full border border-[var(--color-border)] px-2 py-0.5 font-mono text-[10px] uppercase text-[var(--color-subtle)]">
                    {g.layer} · {g.severity}
                  </span>
                </div>
                <p className="mt-1 text-[12px] leading-relaxed text-[var(--color-muted)]">{g.detail}</p>
                {g.fix ? (
                  <p className="mt-1 text-[12px] text-[var(--color-high)]">Fix: {g.fix}</p>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
        <h2 className="text-sm font-medium">P1 patch (end of parse_cli)</h2>
        <pre className="mt-3 max-h-56 overflow-auto rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] p-3 font-mono text-[11px] leading-relaxed text-[var(--color-muted)] scrollbar-thin">
          {P1_PATCH_SNIPPET}
        </pre>
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string | number;
  tone: "ok" | "crit" | "high";
}) {
  const c =
    tone === "ok"
      ? "text-[var(--color-ok)]"
      : tone === "crit"
        ? "text-[var(--color-critical)]"
        : "text-[var(--color-high)]";
  return (
    <div className="min-w-[64px] rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-bg)] px-3 py-2 text-center">
      <div className="text-[10px] uppercase tracking-wider text-[var(--color-subtle)]">{label}</div>
      <div className={cn("mt-0.5 font-mono text-xl font-semibold tabular", c)}>{value}</div>
    </div>
  );
}

function StatusIcon({ status }: { status: GateStatus }) {
  if (status === "pass") return <Check className="h-4 w-4 text-[var(--color-ok)]" />;
  if (status === "fail") return <XCircle className="h-4 w-4 text-[var(--color-critical)]" />;
  if (status === "warn") return <AlertTriangle className="h-4 w-4 text-[var(--color-high)]" />;
  return <MinusCircle className="h-4 w-4 text-[var(--color-subtle)]" />;
}
