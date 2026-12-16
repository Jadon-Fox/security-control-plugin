import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AgentGrid, type AgentState } from "@/components/security/AgentGrid";
import { AppNav } from "@/components/security/AppNav";
import { CommandPalette } from "@/components/security/CommandPalette";
import { ExportBar } from "@/components/security/ExportBar";
import { FindingsTable } from "@/components/security/FindingsTable";
import { GithubControlPanel } from "@/components/security/GithubControlPanel";
import { LogTail } from "@/components/security/LogTail";
import { NetworkPanel } from "@/components/security/NetworkPanel";
import { NobleHostPanel } from "@/components/security/NobleHostPanel";
import { OneProductPanel } from "@/components/security/OneProductPanel";
import { PluginPackPanel } from "@/components/security/PluginPackPanel";
import { ScanHistory } from "@/components/security/ScanHistory";
import { ScoreHero } from "@/components/security/ScoreHero";
import { SeverityChart } from "@/components/security/SeverityChart";
import { ToolsPanel } from "@/components/security/ToolsPanel";
import { Button } from "@/components/ui/button";
import { AVENUES, type Finding, type Severity } from "@/lib/security/avenues";
import { getNobleHost, getTail, runFullProfile, type ProfileSnapshot } from "@/lib/security/api";
import {
  downloadText,
  exportFindingsJson,
  exportFindingsSarif,
  exportMarkdownReport,
} from "@/lib/security/export";
import { scoreProfile, type NetworkScan } from "@/lib/security/scan-engine";
import { useSecurityStore } from "@/lib/security/store";
import type { NobleHostInfo } from "@/lib/security/types";
import { Command, Play, RefreshCw, Square } from "lucide-react";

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
  const view = useSecurityStore((s) => s.view);
  const setView = useSecurityStore((s) => s.setView);
  const findings = useSecurityStore((s) => s.findings);
  const setFindings = useSecurityStore((s) => s.setFindings);
  const cycleFindingStatus = useSecurityStore((s) => s.cycleFindingStatus);
  const selectedFindingId = useSecurityStore((s) => s.selectedFindingId);
  const setSelectedFindingId = useSecurityStore((s) => s.setSelectedFindingId);
  const history = useSecurityStore((s) => s.history);
  const pushHistory = useSecurityStore((s) => s.pushHistory);
  const clearHistory = useSecurityStore((s) => s.clearHistory);
  const compareToPrevious = useSecurityStore((s) => s.compareToPrevious);
  const paletteOpen = useSecurityStore((s) => s.paletteOpen);
  const setPaletteOpen = useSecurityStore((s) => s.setPaletteOpen);

  const [agents, setAgents] = useState<AgentState[]>(idleStates);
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
  const [delta, setDelta] = useState<ReturnType<typeof compareToPrevious>>(null);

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

    const flat: Finding[] = snapshot.agentResults.flatMap((r) => r.findings);
    setFindings(flat);
    setNetwork(snapshot.network);
    setHost(snapshot.host);
    setLogLines(snapshot.logLines);
    setLogLeak(snapshot.logLeak);
    setLastRun(snapshot.ranAt);
    pushHistory(snapshot, flat);
    // Delta vs previous history entry (after push, history[1] is prior)
    window.setTimeout(() => {
      setDelta(useSecurityStore.getState().compareToPrevious());
    }, 0);
  }, [pushHistory, setFindings]);

  const onRun = useCallback(async () => {
    if (running) return;
    setRunning(true);
    setError(null);
    setFindings([]);
    setActiveCode(null);
    setSelectedFindingId(null);
    setDelta(null);
    setView("security");
    try {
      const snapshot = await runFullProfile();
      await animateAgents(snapshot);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Profile run failed");
      setAgents((prev) => prev.map((s) => ({ ...s, status: "error", progress: s.progress })));
    } finally {
      setRunning(false);
    }
  }, [animateAgents, running, setFindings, setSelectedFindingId, setView]);

  const score = useMemo(() => scoreProfile(findings), [findings]);
  const agentsDone = agents.filter((a) => a.status === "done").length;

  const stamp = () => new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);

  return (
    <div className="min-h-dvh">
      <div className="mx-auto max-w-[1400px] space-y-5 px-4 py-5 sm:px-6 sm:py-8">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--color-subtle)]">
              Sovereign control · security · lock · plugin · GitHub
            </div>
            <div className="mt-1 text-sm text-[var(--color-muted)]">
              Advanced ops surface — ten agents, ONE_PRODUCT gates, marketplace pack, review control
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setPaletteOpen(true)}
              title="Command palette (Ctrl/⌘ K)"
            >
              <Command className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Palette</span>
              <kbd className="hidden rounded border border-[var(--color-border)] px-1 font-mono text-[10px] text-[var(--color-subtle)] sm:inline">
                ⌘K
              </kbd>
            </Button>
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

        <AppNav view={view} onChange={setView} />

        {view === "security" ? (
          <>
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
                    SURF · AUTH · INJT · SECR · SUPP · NETW · DATA · CLNT · SERV · TAIL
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
              <SeverityChart findings={findings} />
              <ScanHistory
                history={history}
                onClear={() => {
                  clearHistory();
                  setDelta(null);
                }}
                delta={delta}
              />
              <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
                <h2 className="text-sm font-medium">Exports & workflow</h2>
                <p className="mt-1 text-[12px] text-[var(--color-muted)]">
                  Cycle finding status to recompute grade. Export for GitHub Code Scanning or reports.
                </p>
                <div className="mt-3">
                  <ExportBar findings={findings} disabled={running} />
                </div>
              </div>
            </div>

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
              <FindingsTable
                findings={findings}
                filterAvenue={activeCode}
                filterSev={sevFilter}
                selectedId={selectedFindingId}
                onSelect={setSelectedFindingId}
                onCycleStatus={cycleFindingStatus}
              />
            </section>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <ToolsPanel />
              <section className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
                <h2 className="text-sm font-medium">Advanced feature map</h2>
                <ul className="mt-3 space-y-2 text-sm leading-relaxed text-[var(--color-muted)]">
                  <li>
                    <span className="text-[var(--color-fg)]">Finding workflow</span> — cycle status,
                    live grade, history delta (new / fixed / still open)
                  </li>
                  <li>
                    <span className="text-[var(--color-fg)]">Exports</span> — JSON · SARIF · Markdown
                  </li>
                  <li>
                    <span className="text-[var(--color-fg)]">ONE_PRODUCT</span> — honesty gates + P1
                    patch clipboard
                  </li>
                  <li>
                    <span className="text-[var(--color-fg)]">Plugin pack</span> — marketplace entry +
                    MCP + skills archive
                  </li>
                  <li>
                    <span className="text-[var(--color-fg)]">GitHub control</span> — second-look PR
                    body + tip links
                  </li>
                  <li>
                    <span className="text-[var(--color-fg)]">⌘K palette</span> — navigate / run /
                    export without leaving keyboard
                  </li>
                </ul>
              </section>
            </div>
          </>
        ) : null}

        {view === "one-product" ? <OneProductPanel /> : null}
        {view === "plugin" ? <PluginPackPanel /> : null}
        {view === "github" ? <GithubControlPanel /> : null}

        <footer className="border-t border-[var(--color-border)] pb-8 pt-4 font-mono text-[10px] text-[var(--color-subtle)]">
          Authorization boundary enforced · app-under-build + owned Noble hosts · marketplace pack is
          scaffold only · no external offensive scanning
        </footer>
      </div>

      <CommandPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        onNavigate={setView}
        onRunProfile={onRun}
        onToggleTail={() => setLiveTail((v) => !v)}
        onExportJson={() =>
          downloadText(
            `security-findings-${stamp()}.json`,
            exportFindingsJson(findings, { product: "security-command-center" }),
          )
        }
        onExportSarif={() =>
          downloadText(`security-findings-${stamp()}.sarif.json`, exportFindingsSarif(findings))
        }
        onExportMd={() =>
          downloadText(
            `security-report-${stamp()}.md`,
            exportMarkdownReport(findings),
            "text/markdown",
          )
        }
      />
    </div>
  );
}
