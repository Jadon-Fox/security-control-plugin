import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AgentGrid, type AgentState } from "@/components/security/AgentGrid";
import { FindingsTable } from "@/components/security/FindingsTable";
import { LogTail } from "@/components/security/LogTail";
import { NetworkPanel } from "@/components/security/NetworkPanel";
import { NobleHostPanel } from "@/components/security/NobleHostPanel";
import { ScoreHero } from "@/components/security/ScoreHero";
import { ToolsPanel } from "@/components/security/ToolsPanel";
import { Button } from "@/components/ui/button";
import { AVENUES, type Finding, type Severity } from "@/lib/security/avenues";
import { getNobleHost, getTail, runFullProfile, type ProfileSnapshot } from "@/lib/security/api";
import { scoreProfile, type NetworkScan } from "@/lib/security/scan-engine";
import type { NobleHostInfo } from "@/lib/security/types";
import { Play, RefreshCw, Square } from "lucide-react";

export const Route = createFileRoute("/")({
  component: SecurityConsole,
});

function idleStates(): AgentState[] {
  return AVENUES.map((a) => ({
    code: a.code,
    status: "idle",
    progress: 0,
    findingCount: 0,
  }));
}

function SecurityConsole() {
  const [agents, setAgents] = useState<AgentState[]>(idleStates);
  const [findings, setFindings] = useState<Finding[]>([]);
  const [network, setNetwork] = useState<NetworkScan | null>(null);
  const [host, setHost] = useState<NobleHostInfo | null>(null);
  const [logLines, setLogLines] = useState<string[]>([]);
  const [logLeak, setLogLeak] = useState(false);
  const [running, setRunning] = useState(false);
  const [activeCode, setActiveCode] = useState<string | null>(null);
  const [sevFilter, setSevFilter] = useState<Severity | "all">("all");
  const [liveTail, setLiveTail] = useState(true);
  const [lastRun, setLastRun] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getNobleHost()
      .then(setHost)
      .catch(() => {});
    getTail()
      .then((t) => {
        setLogLines(t.lines);
        setLogLeak(t.logLeak);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!liveTail) return;
    const id = window.setInterval(() => {
      getTail()
        .then((t) => {
          setLogLines(t.lines);
          setLogLeak(t.logLeak);
        })
        .catch(() => {});
    }, 4000);
    return () => window.clearInterval(id);
  }, [liveTail]);

  const animateAgents = useCallback(async (snapshot: ProfileSnapshot) => {
    setAgents(
      AVENUES.map((a) => ({
        code: a.code,
        status: "queued",
        progress: 5,
        findingCount: 0,
      })),
    );

    await new Promise((r) => setTimeout(r, 120));

    setAgents(
      AVENUES.map((a) => ({
        code: a.code,
        status: "running",
        progress: 15 + Math.floor(Math.random() * 20),
        findingCount: 0,
      })),
    );

    const order = [...AVENUES].sort(() => Math.random() - 0.5);
    for (let i = 0; i < order.length; i++) {
      await new Promise((r) => setTimeout(r, 90 + Math.random() * 120));
      const code = order[i].code;
      const result = snapshot.agentResults.find((x) => x.code === code);
      setAgents((prev) =>
        prev.map((s) =>
          s.code === code
            ? {
                code,
                status: "done",
                progress: 100,
                findingCount: result?.findings.length ?? 0,
                summary: result?.summary,
              }
            : s.status === "done"
              ? s
              : { ...s, status: "running", progress: Math.min(90, s.progress + 12) },
        ),
      );
    }

    setFindings(snapshot.agentResults.flatMap((r) => r.findings));
    setNetwork(snapshot.network);
    setHost(snapshot.host);
    setLogLines(snapshot.logLines);
    setLogLeak(snapshot.logLeak);
    setLastRun(snapshot.ranAt);
  }, []);

  const onRun = useCallback(async () => {
    if (running) return;
    setRunning(true);
    setError(null);
    setFindings([]);
    setActiveCode(null);
    try {
      const snapshot = await runFullProfile();
      await animateAgents(snapshot);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Profile run failed");
      setAgents((prev) => prev.map((s) => ({ ...s, status: "error", progress: s.progress })));
    } finally {
      setRunning(false);
    }
  }, [animateAgents, running]);

  const score = useMemo(() => scoreProfile(findings), [findings]);
  const agentsDone = agents.filter((a) => a.status === "done").length;

  return (
    <div className="min-h-dvh">
      <div className="mx-auto max-w-[1400px] space-y-5 px-4 py-5 sm:px-6 sm:py-8">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--color-subtle)]">
              Grok Build · security-profile skill
            </div>
            <div className="mt-1 text-sm text-[var(--color-muted)]">
              Ubuntu 24.04 Noble host pack · ten parallel agents · nmap · catch the tail
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setLiveTail((v) => !v)}
              aria-pressed={liveTail}
            >
              {liveTail ? <Square className="h-3.5 w-3.5" /> : <RefreshCw className="h-3.5 w-3.5" />}
              Tail {liveTail ? "on" : "off"}
            </Button>
            <Button type="button" variant="accent" size="sm" disabled={running} onClick={onRun}>
              <Play className="h-3.5 w-3.5" />
              {running ? "Scoping…" : "Run 10 agents"}
            </Button>
          </div>
        </header>

        <ScoreHero
          score={score.score}
          grade={score.grade}
          openCritical={score.openCritical}
          openHigh={score.openHigh}
          agentsDone={agentsDone}
          agentsTotal={AVENUES.length}
          running={running}
        />

        {error ? (
          <div className="rounded-[var(--radius-md)] border border-[var(--color-critical)]/40 bg-[var(--color-critical)]/10 px-4 py-3 text-sm text-[var(--color-critical)]">
            {error}
          </div>
        ) : null}

        <section className="space-y-3">
          <div className="flex items-end justify-between gap-3">
            <div>
              <h2 className="text-sm font-medium text-[var(--color-fg)]">Parallel agent swarm</h2>
              <p className="text-[12px] text-[var(--color-muted)]">
                SURF · AUTH · INJT · SECR · SUPP · NETW · DATA · CLNT · SERV · TAIL — breadth then depth
              </p>
            </div>
            {lastRun ? (
              <span className="font-mono text-[10px] text-[var(--color-subtle)]">
                last run {new Date(lastRun).toLocaleTimeString()}
              </span>
            ) : null}
          </div>
          <AgentGrid states={agents} activeCode={activeCode} onSelect={setActiveCode} />
        </section>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <NobleHostPanel host={host} />
          <NetworkPanel scan={network} loading={running} />
          <LogTail lines={logLines} logLeak={logLeak} live={liveTail} />
        </div>

        <section className="space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-sm font-medium">Finding ledger</h2>
            <div className="flex flex-wrap gap-1.5">
              {(["all", "critical", "high", "medium", "low", "info"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSevFilter(s)}
                  className={
                    sevFilter === s
                      ? "rounded-full border border-[var(--color-accent)]/40 bg-[var(--color-accent)]/10 px-2.5 py-1 text-[11px] text-[var(--color-accent)]"
                      : "rounded-full border border-[var(--color-border)] px-2.5 py-1 text-[11px] text-[var(--color-muted)] hover:text-[var(--color-fg)]"
                  }
                >
                  {s}
                </button>
              ))}
              {activeCode ? (
                <button
                  type="button"
                  onClick={() => setActiveCode(null)}
                  className="rounded-full border border-[var(--color-border-strong)] px-2.5 py-1 font-mono text-[11px] text-[var(--color-fg)]"
                >
                  clear {activeCode}
                </button>
              ) : null}
            </div>
          </div>
          <FindingsTable findings={findings} filterAvenue={activeCode} filterSev={sevFilter} />
        </section>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <ToolsPanel />
          <section className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
            <h2 className="text-sm font-medium">Noble residual guidance</h2>
            <ol className="mt-3 list-decimal space-y-2 pl-4 text-sm leading-relaxed text-[var(--color-muted)]">
              <li>
                On the Ubuntu 24.04 host, install the toolkit from the Noble panel and enable{" "}
                <span className="font-mono text-[var(--color-fg)]">unattended-upgrades</span>.
              </li>
              <li>
                Run{" "}
                <span className="font-mono text-[var(--color-fg)]">
                  bash scripts/ubuntu-noble-security-profile.sh
                </span>{" "}
                after UFW defaults (deny in / allow out) and SSH key-only auth.
              </li>
              <li>
                Keep nmap / masscan / tcpdump pointed at{" "}
                <span className="font-mono text-[var(--color-fg)]">owned</span> hosts only — this console
                refuses arbitrary external targets.
              </li>
              <li>
                Agents implement via skill{" "}
                <span className="font-mono text-[var(--color-accent)]">security-profile</span> — ten parallel
                scopes, then fuse and remediate Critical/High.
              </li>
            </ol>
          </section>
        </div>

        <footer className="border-t border-[var(--color-border)] pb-8 pt-4 font-mono text-[10px] text-[var(--color-subtle)]">
          Authorization boundary enforced · app-under-build + owned Noble hosts · no external offensive
          scanning
        </footer>
      </div>
    </div>
  );
}
