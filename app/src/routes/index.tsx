import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AppNav } from "@/components/security/AppNav";
import { AvenueGrid } from "@/components/security/AvenueGrid";
import { ChecksPanel } from "@/components/security/ChecksPanel";
import { CommandPalette } from "@/components/security/CommandPalette";
import { ExportBar } from "@/components/security/ExportBar";
import { FindingsTable } from "@/components/security/FindingsTable";
import { History } from "@/components/security/History";
import { HostPanel } from "@/components/security/HostPanel";
import { InstallPanel } from "@/components/security/InstallPanel";
import { ScoreHero } from "@/components/security/ScoreHero";
import { SeverityChart } from "@/components/security/SeverityChart";
import { Button } from "@/components/ui/button";
import { useUiStore } from "@/lib/security/store";
import {
  avenueStates,
  deltaAgainstPrevious,
  downloadText,
  exportJson,
  exportMarkdown,
  exportSarif,
  openCounts,
  scored,
  sortedFindings,
} from "@/lib/security/view";
import { getReport, setTriage, startScan, type ReportView, type TriageStatus } from "@/server/scan";
import type { Severity } from "@scc/model.ts";
import { Command, Play } from "lucide-react";

export const Route = createFileRoute("/")({ component: SecurityConsole });

type Kind = "app" | "host" | "both";

function SecurityConsole() {
  const ui = useUiStore();
  const [view, setView] = useState<ReportView | null>(null);
  const [shownId, setShownId] = useState<string | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [root, setRoot] = useState("");
  const [kind, setKind] = useState<Kind>("both");
  const [online, setOnline] = useState(false);

  const load = useCallback(
    async (scanId?: string) => {
      try {
        const v = await getReport({ data: { scanId } });
        setView(v);
        setError(null);
        setRoot((r) => r || v.config.roots[0] || "");
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not load the report");
      }
    },
    [],
  );

  useEffect(() => {
    void load(shownId);
  }, [load, shownId]);

  const running = view?.scan?.status === "running";
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => void load(shownId), 1500);
    return () => window.clearInterval(id);
  }, [running, load, shownId]);

  const onRun = useCallback(async () => {
    if (!view?.config.canScan || !root || starting || running) return;
    setStarting(true);
    setError(null);
    try {
      const { scanId } = await startScan({ data: { rootLabel: root, kind, online } });
      setShownId(scanId);
      ui.setView("security");
      await load(scanId);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not start the scan");
    } finally {
      setStarting(false);
    }
  }, [view, root, kind, online, starting, running, load, ui]);

  const onTriage = useCallback(
    async (fingerprint: string, status: TriageStatus, note: string) => {
      await setTriage({ data: { fingerprint, status, note } });
      await load(shownId);
    },
    [load, shownId],
  );

  const report = view?.scan?.report ?? null;
  const triage = useMemo(() => view?.triage ?? {}, [view?.triage]);
  const summary = useMemo(() => (view ? scored(view) : null), [view]);
  const findings = useMemo(() => sortedFindings(report), [report]);
  const states = useMemo(() => avenueStates(report, view?.events ?? [], Boolean(running)), [report, view?.events, running]);
  const counts = useMemo(() => openCounts(report, triage), [report, triage]);
  const delta = useMemo(() => (view ? deltaAgainstPrevious(view) : null), [view]);
  const ready = view?.scan?.status === "done" && report !== null;
  const stamp = () => new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);

  return (
    <div className="min-h-dvh">
      <div className="mx-auto max-w-[1400px] space-y-5 px-4 py-5 sm:px-6 sm:py-8">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--color-subtle)]">
              Security control · authorized self-recon
            </div>
            <div className="mt-1 text-sm text-[var(--color-muted)]">Scanner results and triage for projects and hosts you own</div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => ui.setPaletteOpen(true)} title="Command palette (Ctrl/⌘ K)">
              <Command className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Palette</span>
            </Button>
            {view?.config.canScan ? (
              <>
                <select value={root} onChange={(e) => setRoot(e.target.value)} className="rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-bg)] px-2 py-1.5 text-[12px]" aria-label="Project to scan">
                  {view.config.roots.map((r) => (
                    <option key={r}>{r}</option>
                  ))}
                </select>
                <select value={kind} onChange={(e) => setKind(e.target.value as Kind)} className="rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-bg)] px-2 py-1.5 text-[12px]" aria-label="What to scan">
                  <option value="both">app + host</option>
                  <option value="app">app only</option>
                  <option value="host">host only</option>
                </select>
                {view.config.allowOnline ? (
                  <label className="flex items-center gap-1.5 text-[12px] text-[var(--color-muted)]" title="Sends dependency names and versions to osv.dev and the npm registry">
                    <input type="checkbox" checked={online} onChange={(e) => setOnline(e.target.checked)} /> online checks
                  </label>
                ) : null}
                <Button type="button" variant="accent" size="sm" disabled={starting || Boolean(running)} onClick={onRun}>
                  <Play className="h-3.5 w-3.5" />
                  {running ? "Scanning…" : "Run scan"}
                </Button>
              </>
            ) : null}
          </div>
        </header>

        <AppNav view={ui.view} onChange={ui.setView} />

        {ui.view === "security" ? (
          <>
            {view && !view.config.canScan ? (
              <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3 text-[12px] text-[var(--color-muted)]">
                Scanning is off for this account. To enable it, set <span className="font-mono">SCC_ROOTS</span> (project directories) and add your user id{" "}
                <span className="font-mono text-[var(--color-fg)]">{view.config.userId}</span> to <span className="font-mono">SCC_ALLOWED_USERS</span> on the server. Stored reports remain visible.
              </div>
            ) : null}
            {error ? (
              <div className="rounded-[var(--radius-md)] border border-[var(--color-critical)]/40 bg-[var(--color-critical)]/10 px-4 py-3 text-sm text-[var(--color-critical)]">{error}</div>
            ) : null}
            {view?.scan?.status === "error" ? (
              <div className="rounded-[var(--radius-md)] border border-[var(--color-critical)]/40 bg-[var(--color-critical)]/10 px-4 py-3 text-sm text-[var(--color-critical)]">
                The scan failed: {view.scan.error ?? "unknown error"}
              </div>
            ) : null}

            <ScoreHero summary={summary} running={Boolean(running)} startedAt={view?.scan?.startedAt} />

            <section className="space-y-3">
              <h2 className="text-sm font-medium">Avenues</h2>
              <AvenueGrid states={states} active={ui.avenue} onSelect={ui.setAvenue} />
            </section>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              <SeverityChart counts={counts} />
              <History history={view?.history ?? []} shownId={view?.scan?.id ?? null} delta={delta} onPick={(id) => setShownId(id)} />
              <section className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
                <h2 className="text-sm font-medium">Export</h2>
                <p className="mt-1 text-[12px] text-[var(--color-muted)]">SARIF carries stable fingerprints; accepted findings are exported as suppressions with your note.</p>
                <div className="mt-3">{view ? <ExportBar view={view} /> : null}</div>
              </section>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <HostPanel report={report} />
              <ChecksPanel report={report} />
            </div>

            <section className="space-y-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="text-sm font-medium">Findings</h2>
                <div className="flex flex-wrap items-center gap-1.5">
                  {(["all", "critical", "high", "medium", "low", "info"] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => ui.setSeverity(s as Severity | "all")}
                      className={
                        ui.severity === s
                          ? "rounded-full border border-[var(--color-accent)]/40 bg-[var(--color-accent)]/10 px-2.5 py-1 text-[11px] text-[var(--color-accent)]"
                          : "rounded-full border border-[var(--color-border)] px-2.5 py-1 text-[11px] text-[var(--color-muted)] hover:text-[var(--color-fg)]"
                      }
                    >
                      {s}
                    </button>
                  ))}
                  <label className="ml-2 flex items-center gap-1.5 text-[11px] text-[var(--color-muted)]">
                    <input type="checkbox" checked={ui.showTriaged} onChange={(e) => ui.setShowTriaged(e.target.checked)} /> show accepted / false positives
                  </label>
                </div>
              </div>
              <FindingsTable
                findings={findings}
                triage={triage}
                avenue={ui.avenue}
                severity={ui.severity}
                showTriaged={ui.showTriaged}
                selected={ui.selected}
                canTriage={Boolean(view?.config.canScan)}
                onSelect={ui.setSelected}
                onTriage={onTriage}
              />
            </section>
          </>
        ) : null}

        {ui.view === "install" ? <InstallPanel /> : null}

        <footer className="border-t border-[var(--color-border)] pb-8 pt-4 font-mono text-[10px] text-[var(--color-subtle)]">
          Authorization boundary: configured project roots, loopback and hosts listed as owned · no external scanning
        </footer>
      </div>

      <CommandPalette
        open={ui.paletteOpen}
        onOpenChange={ui.setPaletteOpen}
        onNavigate={ui.setView}
        onRunScan={onRun}
        onExportJson={() => view && ready && downloadText(`scc-${stamp()}.json`, exportJson(view))}
        onExportSarif={() => view && ready && downloadText(`scc-${stamp()}.sarif`, exportSarif(view))}
        onExportMd={() => view && ready && downloadText(`scc-${stamp()}.md`, exportMarkdown(view), "text/markdown")}
      />
    </div>
  );
}
