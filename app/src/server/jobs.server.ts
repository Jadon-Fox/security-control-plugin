import { spawn, type ChildProcess } from "node:child_process";
import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import type { Report, RunEvent } from "@scc/model.ts";
import { redact } from "@scc/redact.ts";
import { getSql } from "@/lib/db";
import type { ScanConfig } from "./config.server";

interface Job {
  userId: string;
  dir: string;
  eventsFile: string;
  child: ChildProcess;
}

const g = globalThis as typeof globalThis & { __sccJobs__?: Map<string, Job> };
const jobs = (g.__sccJobs__ ??= new Map<string, Job>());

export function liveJob(scanId: string, userId: string): Job | undefined {
  const j = jobs.get(scanId);
  return j && j.userId === userId ? j : undefined;
}

export function hasRunningJob(): boolean {
  return jobs.size > 0;
}

export interface StartInput {
  rootLabel: string;
  kind: "app" | "host" | "both";
  online: boolean;
}

/** Start `scc` as a child process. argv only, no shell; the root comes from the server allow-list. */
export async function startJob(cfg: ScanConfig, userId: string, input: StartInput): Promise<string> {
  const root = cfg.roots.find((r) => r.label === input.rootLabel);
  if (!root) throw new Error("Unknown scan root");
  if (input.online && !cfg.allowOnline) throw new Error("Online checks are disabled on this server");
  if (jobs.size > 0) throw new Error("A scan is already running");

  const id = randomUUID();
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "scc-job-"));
  const reportFile = path.join(dir, "report.json");
  const eventsFile = path.join(dir, "events.ndjson");

  const args = [cfg.cli, "scan", "--root", root.path, "--kind", input.kind, "--format", "json", "--out", reportFile, "--events", eventsFile];
  if (input.online) args.push("--online");
  if (cfg.origin) args.push("--origin", cfg.origin);
  if (cfg.owned.length) args.push("--owned", cfg.owned.join(","));
  for (const l of cfg.logs) args.push("--log", l);

  const sql = await getSql();
  await sql`insert into scans (id, user_id, root_label, kind, online, status) values (${id}, ${userId}, ${root.label}, ${input.kind}, ${input.online}, 'running')`;

  const child = spawn(process.execPath, args, { stdio: ["ignore", "ignore", "pipe"], env: { PATH: process.env.PATH ?? "", HOME: process.env.HOME ?? "" } });
  jobs.set(id, { userId, dir, eventsFile, child });
  let stderr = "";
  child.stderr?.on("data", (d: Buffer) => { if (stderr.length < 4000) stderr += d.toString(); });

  const finish = async (code: number | null, spawnError?: Error) => {
    try {
      // Exit 3 means some check errored; the report is still complete and honest about it.
      if (!spawnError && (code === 0 || code === 1 || code === 3)) {
        const report = JSON.parse(await fs.readFile(reportFile, "utf8")) as Report;
        await sql`update scans set status = 'done', finished_at = now(), report = ${JSON.stringify(report)}::jsonb where id = ${id} and user_id = ${userId}`;
      } else {
        const why = spawnError ? spawnError.message : stderr.trim() || `scc exited with code ${code}`;
        await sql`update scans set status = 'error', finished_at = now(), error = ${redact(why).slice(0, 1000)} where id = ${id} and user_id = ${userId}`;
      }
    } catch (e) {
      const why = redact(e instanceof Error ? e.message : String(e)).slice(0, 1000);
      await sql`update scans set status = 'error', finished_at = now(), error = ${why} where id = ${id} and user_id = ${userId}`.catch(() => undefined);
    } finally {
      jobs.delete(id);
      await fs.rm(dir, { recursive: true, force: true });
    }
  };
  child.once("error", (e) => void finish(null, e));
  child.once("close", (code) => void finish(code));
  return id;
}

export async function readEvents(job: Job): Promise<RunEvent[]> {
  try {
    const text = await fs.readFile(job.eventsFile, "utf8");
    return text.split("\n").filter(Boolean).map((l) => JSON.parse(l) as RunEvent);
  } catch {
    return [];
  }
}

/** A scan left "running" by a restarted server has no process; mark it so the UI does not wait forever. */
export async function reapOrphans(userId: string): Promise<void> {
  const sql = await getSql();
  const running = await sql<{ id: string }>`select id from scans where user_id = ${userId} and status = 'running'`;
  for (const r of running) {
    if (!jobs.has(r.id)) {
      await sql`update scans set status = 'error', finished_at = now(), error = 'Interrupted: the server restarted before the scan finished' where id = ${r.id} and user_id = ${userId}`;
    }
  }
}
