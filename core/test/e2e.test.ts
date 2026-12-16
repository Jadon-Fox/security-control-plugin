// scc:allow-file (contains scanner fixtures)
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promises as fs } from "node:fs";
import http from "node:http";
import type { AddressInfo } from "node:net";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { Ajv } from "ajv";
import type { Check } from "../src/check.ts";
import { AVENUE_CODES, allFindings } from "../src/model.ts";
import type { RunEvent } from "../src/model.ts";
import { toMarkdown } from "../src/report-md.ts";
import { toText } from "../src/report-text.ts";
import { runProfile } from "../src/runner.ts";
import { toSarif } from "../src/sarif.ts";
import { summarize } from "../src/summary.ts";
import { makeTarget } from "../src/target.ts";

const pexec = promisify(execFile);
const HERE = path.dirname(fileURLToPath(import.meta.url));
const CLI = path.join(HERE, "../src/cli.ts");
const GH = "ghp_" + "K".repeat(36);

async function project(): Promise<string> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "scc-e2e-"));
  const files: Record<string, string> = {
    "src/api.ts": `export const f = createServerFn({ method: "GET" }).handler(async () => 1);\nconst t = "${GH}";\n`,
    "package.json": JSON.stringify({ dependencies: { x: "1" } }),
  };
  for (const [rel, body] of Object.entries(files)) {
    await fs.mkdir(path.dirname(path.join(dir, rel)), { recursive: true });
    await fs.writeFile(path.join(dir, rel), body);
  }
  return dir;
}

test("runner: every avenue is present, results are real, secrets never appear", async () => {
  const root = await project();
  const events: RunEvent[] = [];
  const report = await runProfile(makeTarget({ root, kind: "app" }), { onEvent: (e) => events.push(e) });
  for (const code of AVENUE_CODES) assert.ok(report.avenues[code], `avenue ${code} missing`);
  const rules = allFindings(report).map((f) => f.ruleId);
  assert.ok(rules.includes("AUTH-server-fn-no-middleware"));
  assert.ok(rules.includes("SECR-github-token"));
  assert.ok(rules.includes("SUPP-no-lockfile"));
  assert.ok(!JSON.stringify(report).includes(GH), "raw secret leaked into the report");
  // one started and one finished event per avenue, finished counts match the report
  assert.equal(events.filter((e) => e.state === "started").length, AVENUE_CODES.length);
  const fin = events.filter((e) => e.state === "finished");
  assert.equal(fin.length, AVENUE_CODES.length);
  for (const e of fin) {
    const n = report.avenues[e.avenue].checks.reduce((a, c) => a + (c.status === "ran" ? c.findings.length : 0), 0);
    assert.equal(e.findings, n, `${e.avenue} event count`);
  }
  // host checks are out-of-scope for an app target and reported as such
  const sysctl = report.avenues.SERV.checks.find((c) => c.checkId === "host.sysctl");
  assert.ok(sysctl?.status === "skipped" && sysctl.reason === "not-requested");
  assert.equal(report.host, undefined);
});

test("runner: a throwing check becomes an error, does not abort, and is not counted clean", async () => {
  const boom: Check = { id: "boom", avenue: "SECR", scope: "app", run: async () => { throw new Error(`failed with ${GH}`); } };
  const ok: Check = { id: "fine", avenue: "SECR", scope: "app", run: async () => ({ findings: [] }) };
  const report = await runProfile(makeTarget({ root: await project(), kind: "app" }), { checks: [boom, ok] });
  const outcomes = report.avenues.SECR.checks;
  assert.equal(outcomes.find((c) => c.checkId === "fine")?.status, "ran");
  const err = outcomes.find((c) => c.checkId === "boom");
  assert.ok(err?.status === "error");
  assert.ok(!err.error.includes(GH), "error text must be redacted");
  const s = summarize(report);
  assert.equal(s.checks.error, 1);
  assert.ok(s.coverage < 1);
});

test("summary: suppression changes the score, coverage reports skipped checks", async () => {
  const report = await runProfile(makeTarget({ root: await project(), kind: "app" }));
  const all = summarize(report);
  const none = summarize(report, () => true);
  assert.equal(none.score, 100);
  assert.ok(all.score < 100);
  assert.ok(all.checks.skipped > 0 && all.coverage < 1);
});

test("SARIF validates against the official 2.1.0 schema and has fingerprints and locations", async () => {
  const root = await project();
  const report = await runProfile(makeTarget({ root, kind: "both" }));
  const sarif = toSarif(report, { toolVersion: "0.0.0-test", suppression: (f) => (f.ruleId === "SUPP-no-lockfile" ? { justification: "accepted in test" } : null) });
  const schema = JSON.parse(await fs.readFile(path.join(HERE, "fixtures/sarif-schema-2.1.0.json"), "utf8"));
  const ajv = new Ajv({ strict: false, allErrors: true });
  const validate = ajv.compile(schema);
  assert.ok(validate(sarif), JSON.stringify(validate.errors?.slice(0, 5)));
  const run = sarif.runs[0]!;
  assert.ok(run.results.length > 0);
  for (const r of run.results) {
    assert.match((r.partialFingerprints as Record<string, string>)["scc/v1"] ?? "", /^[0-9a-f]{32}$/);
    assert.equal(r.ruleIndex !== undefined && (run.tool.driver.rules[r.ruleIndex] as { id: string }).id, r.ruleId, "ruleIndex must point at its rule");
  }
  // one rule per ruleId, not one per finding
  const ids = (run.tool.driver.rules as { id: string }[]).map((r) => r.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(run.results.length >= ids.length);
  const file = run.results.find((r) => r.ruleId === "AUTH-server-fn-no-middleware");
  assert.equal((file?.locations[0] as { physicalLocation: { region: { startLine: number } } }).physicalLocation.region.startLine, 1);
  assert.ok(run.results.some((r) => "suppressions" in r), "suppression must be emitted");
  assert.ok(run.invocations[0]!.toolExecutionNotifications.some((n) => /skipped/.test((n as { message: { text: string } }).message.text)));
  assert.ok(!JSON.stringify(sarif).includes(GH));
});

test("markdown report lists findings and checks that did not run", async () => {
  const md = toMarkdown(await runProfile(makeTarget({ root: await project(), kind: "app" })));
  assert.match(md, /## Findings \(\d+\)/);
  assert.match(md, /AUTH-server-fn-no-middleware/);
  assert.match(md, /Checks that did not run/);
  assert.ok(!md.includes(GH));
});

async function scc(args: string[]): Promise<{ code: number; stdout: string; stderr: string }> {
  try {
    const r = await pexec("node", [CLI, ...args], { timeout: 60_000 });
    return { code: 0, stdout: r.stdout, stderr: r.stderr };
  } catch (e) {
    const x = e as { code: number; stdout: string; stderr: string };
    return { code: x.code, stdout: x.stdout, stderr: x.stderr };
  }
}

test("cli: json output, --fail-on exit code, events file", async () => {
  const root = await project();
  const events = path.join(root, "events.ndjson");
  const ok = await scc(["scan", "--root", root, "--kind", "app", "--format", "json", "--events", events]);
  assert.equal(ok.code, 0);
  assert.equal(JSON.parse(ok.stdout).schema, "scc.report/v2");
  const lines = (await fs.readFile(events, "utf8")).trim().split("\n").map((l) => JSON.parse(l) as RunEvent);
  assert.equal(lines.length, AVENUE_CODES.length * 2);
  const gate = await scc(["scan", "--root", root, "--kind", "app", "--fail-on", "high"]);
  assert.equal(gate.code, 1, gate.stderr);
  const clean = await fs.mkdtemp(path.join(os.tmpdir(), "scc-clean-"));
  assert.equal((await scc(["scan", "--root", clean, "--kind", "app", "--fail-on", "low"])).code, 0);
});

test("cli: refuses a non-owned origin (exit 4) and bad usage (exit 2)", async () => {
  const root = await project();
  const r = await scc(["scan", "--root", root, "--origin", "http://203.0.113.9:8080"]);
  assert.equal(r.code, 4);
  assert.match(r.stderr, /not in the owned-host list/);
  assert.equal((await scc(["scan", "--format", "xml"])).code, 2);
  assert.equal((await scc(["scan", "--port", "99999"])).code, 2);
  assert.equal((await scc(["wat"])).code, 2);
});

test("cli: probes an explicitly owned origin end to end", async () => {
  const srv = http.createServer((_q, res) => { res.writeHead(200, { "x-powered-by": "Thing 1.2" }); res.end("ok"); });
  await new Promise<void>((r) => srv.listen(0, "127.0.0.1", () => r()));
  const port = (srv.address() as AddressInfo).port;
  try {
    const out = await scc(["scan", "--root", await project(), "--kind", "app", "--origin", `http://127.0.0.1:${port}`, "--format", "json"]);
    assert.equal(out.code, 0, out.stderr);
    const rules = allFindings(JSON.parse(out.stdout)).map((f) => f.ruleId);
    assert.ok(rules.includes("NETW-header-content-security-policy"));
    assert.ok(rules.includes("NETW-disclosure-x-powered-by"));
  } finally {
    await new Promise((r) => srv.close(r));
  }
});

test("coverage: checks excluded by target kind do not count against coverage, skipped ones do", async () => {
  const root = await project();
  const hostOnly = summarize(await runProfile(makeTarget({ root, kind: "host" })));
  assert.ok(hostOnly.checks.notRequested > 0);
  const both = summarize(await runProfile(makeTarget({ root, kind: "both" })));
  assert.equal(both.checks.notRequested, 0);
  assert.ok(both.checks.total > hostOnly.checks.total);
  // nothing ran -> low coverage must be flagged even though the score is 100
  const nothing = summarize(await runProfile(makeTarget({ root, kind: "app" }), { checks: [] }));
  assert.equal(nothing.score, 100);
  assert.equal(nothing.lowCoverage, true);
});

test("text output warns when coverage is low and stays quiet when it is not", async () => {
  const root = await project();
  const low = toText(await runProfile(makeTarget({ root, kind: "app" }), { checks: [] }));
  assert.match(low, /LOW COVERAGE/);
  const allRun: Check[] = ["a", "b", "c"].map((id) => ({ id, avenue: "SECR", scope: "app", run: async () => ({ findings: [] }) }));
  const fine = toText(await runProfile(makeTarget({ root, kind: "app" }), { checks: allRun }));
  assert.doesNotMatch(fine, /LOW COVERAGE/);
  // a default scan skips origin/log/online/gitleaks checks, and says so
  const dflt = toText(await runProfile(makeTarget({ root, kind: "app" })));
  assert.match(dflt, /LOW COVERAGE/);
  assert.match(dflt, /skipped deps\.osv: .*--online/);
});

test("report survives a JSON round trip and still renders (the console stores and re-reads it)", async () => {
  const srv = http.createServer((_q, res) => { res.writeHead(200); res.end("ok"); });
  await new Promise<void>((r) => srv.listen(0, "127.0.0.1", () => r()));
  const port = (srv.address() as AddressInfo).port;
  try {
    const live = await runProfile(makeTarget({ root: await project(), kind: "app", origin: `http://127.0.0.1:${port}` }));
    const stored = JSON.parse(JSON.stringify(live));
    assert.equal(typeof stored.target.origin, "string");
    assert.match(toMarkdown(stored), new RegExp(`http://127\\.0\\.0\\.1:${port}`));
    assert.deepEqual(toSarif(stored), toSarif(live));
    assert.deepEqual(summarize(stored), summarize(live));
  } finally {
    await new Promise((r) => srv.close(r));
  }
});
