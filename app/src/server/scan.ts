import { createServerFn } from "@tanstack/react-start";
import type { Report, RunEvent } from "@scc/model.ts";
import { authMiddleware } from "@/lib/auth/middleware";
import { getSql } from "@/lib/db";
import { canScan, readConfig } from "./config.server";

export type TriageStatus = "open" | "accepted" | "false_positive";

export interface ScanRow {
  id: string;
  rootLabel: string;
  kind: "app" | "host" | "both";
  online: boolean;
  status: "running" | "done" | "error";
  startedAt: string;
  finishedAt: string | null;
  error: string | null;
}

export interface ReportView {
  /** Facts the UI needs to explain why scanning is or is not available. */
  config: { userId: string; canScan: boolean; roots: string[]; allowOnline: boolean };
  scan: (ScanRow & { report: Report | null }) | null;
  /** Real per-avenue events from the CLI for a scan that is running now. */
  events: RunEvent[];
  triage: Record<string, { status: TriageStatus; note: string; updatedAt: string }>;
  history: (ScanRow & { fingerprints: string[] })[];
}

interface DbScan {
  id: string;
  root_label: string;
  kind: ScanRow["kind"];
  online: boolean;
  status: ScanRow["status"];
  started_at: string | Date;
  finished_at: string | Date | null;
  error: string | null;
  report: Report | string | null;
}

const iso = (d: string | Date) => new Date(d).toISOString();

function row(r: DbScan): ScanRow {
  return {
    id: r.id,
    rootLabel: r.root_label,
    kind: r.kind,
    online: r.online,
    status: r.status,
    startedAt: iso(r.started_at),
    finishedAt: r.finished_at ? iso(r.finished_at) : null,
    error: r.error,
  };
}

function parseReport(v: Report | string | null): Report | null {
  if (v === null) return null;
  return typeof v === "string" ? (JSON.parse(v) as Report) : v;
}

function fingerprintsOf(report: Report | null): string[] {
  if (!report) return [];
  const out: string[] = [];
  for (const av of Object.values(report.avenues)) {
    for (const c of av.checks) if (c.status === "ran") for (const f of c.findings) out.push(f.fingerprint);
  }
  return out;
}

/** Start a scan. Needs sign-in AND the user must be on the server's allow-list. */
export const startScan = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((d: { rootLabel: string; kind: "app" | "host" | "both"; online: boolean }) => {
    if (typeof d?.rootLabel !== "string" || d.rootLabel.length > 200) throw new Error("Invalid root");
    if (!["app", "host", "both"].includes(d.kind)) throw new Error("Invalid kind");
    return { rootLabel: d.rootLabel, kind: d.kind, online: d.online === true };
  })
  .handler(async ({ data, context }) => {
    const cfg = readConfig();
    if (!canScan(cfg, context.userId)) throw new Error("Scanning is not enabled for this account");
    const { startJob } = await import("./jobs.server");
    return { scanId: await startJob(cfg, context.userId, data) };
  });

/** Everything the viewer needs in one read: config facts, a scan, live events, triage, history. */
export const getReport = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .validator((d: { scanId?: string } | undefined) => {
    const scanId = d?.scanId;
    if (scanId !== undefined && !/^[0-9a-f-]{36}$/.test(scanId)) throw new Error("Invalid scan id");
    return { scanId };
  })
  .handler(async ({ data, context }): Promise<ReportView> => {
    const cfg = readConfig();
    const userId = context.userId;
    const { liveJob, readEvents, reapOrphans } = await import("./jobs.server");
    await reapOrphans(userId);
    const sql = await getSql();

    const scans = data.scanId
      ? await sql<DbScan>`select * from scans where user_id = ${userId} and id = ${data.scanId}`
      : await sql<DbScan>`select * from scans where user_id = ${userId} order by started_at desc limit 1`;
    const current = scans[0];
    const report = current ? parseReport(current.report) : null;

    const triageRows = await sql<{ fingerprint: string; status: TriageStatus; note: string; updated_at: string | Date }>`
      select fingerprint, status, note, updated_at from triage where user_id = ${userId}`;
    const triage: ReportView["triage"] = {};
    for (const t of triageRows) triage[t.fingerprint] = { status: t.status, note: t.note, updatedAt: iso(t.updated_at) };

    const hist = await sql<DbScan>`select * from scans where user_id = ${userId} and status = 'done' order by started_at desc limit 12`;
    const job = current ? liveJob(current.id, userId) : undefined;

    return {
      config: { userId, canScan: canScan(cfg, userId), roots: cfg.roots.map((r) => r.label), allowOnline: cfg.allowOnline },
      scan: current ? { ...row(current), report } : null,
      events: job ? await readEvents(job) : [],
      triage,
      history: hist.map((h) => ({ ...row(h), fingerprints: fingerprintsOf(parseReport(h.report)) })),
    };
  });

/** Record a human decision about a finding. Scoped to the caller; the scanner never writes this. */
export const setTriage = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((d: { fingerprint: string; status: TriageStatus; note: string }) => {
    if (!/^[0-9a-f]{32}$/.test(d?.fingerprint ?? "")) throw new Error("Invalid fingerprint");
    if (!["open", "accepted", "false_positive"].includes(d.status)) throw new Error("Invalid status");
    const note = String(d.note ?? "").slice(0, 500);
    if (d.status !== "open" && note.trim().length < 3) throw new Error("A note is required to accept a finding");
    return { fingerprint: d.fingerprint, status: d.status, note };
  })
  .handler(async ({ data, context }) => {
    const cfg = readConfig();
    if (!canScan(cfg, context.userId)) throw new Error("Triage is not enabled for this account");
    const sql = await getSql();
    await sql`
      insert into triage (user_id, fingerprint, status, note, updated_at)
      values (${context.userId}, ${data.fingerprint}, ${data.status}, ${data.note}, now())
      on conflict (user_id, fingerprint) do update set status = excluded.status, note = excluded.note, updated_at = now()`;
    return { ok: true as const };
  });
