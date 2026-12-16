// scc:allow-file (contains scanner fixtures or pattern definitions)
import assert from "node:assert/strict";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import type { ScanContext } from "../src/check.ts";
import { selectProfile } from "../src/hosts/profiles.ts";
import { checks as hostChecks, effectiveSshd, parseOsRelease, readHostFacts } from "../src/scanners/host.ts";
import { checks as logChecks, readTail } from "../src/scanners/logs.ts";
import { checks as staticChecks } from "../src/scanners/static.ts";
import { makeTarget } from "../src/target.ts";

async function tree(files: Record<string, string>): Promise<string> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "scc-host-"));
  for (const [rel, body] of Object.entries(files)) {
    const full = path.join(dir, rel);
    await fs.mkdir(path.dirname(full), { recursive: true });
    await fs.writeFile(full, body);
  }
  return dir;
}

function ctx(root: string, hostRoot = "/", over: Partial<ScanContext> = {}): ScanContext {
  return { target: makeTarget({ root }), online: false, now: () => "2026-01-01T00:00:00.000Z", logFiles: [], ports: [], expectedPorts: [], hostRoot, ...over };
}

const host = (id: string) => hostChecks.find((c) => c.id === id)!;
const stat = (id: string) => staticChecks.find((c) => c.id === id)!;

test("parseOsRelease and profile selection come from the host, not constants", () => {
  const os = parseOsRelease('PRETTY_NAME="Ubuntu 26.04 LTS"\nVERSION_ID="26.04"\nVERSION_CODENAME=something\n');
  assert.equal(os.VERSION_ID, "26.04");
  assert.equal(os.VERSION_CODENAME, "something");
  assert.equal(selectProfile("24.04"), "ubuntu-24.04");
  assert.equal(selectProfile("26.04"), "ubuntu-26.04");
  assert.equal(selectProfile("22.04"), "unknown");
});

test("readHostFacts reads os-release from hostRoot", async () => {
  const root = await tree({ "etc/os-release": 'PRETTY_NAME="Fixture OS"\nVERSION_ID="26.04"\nVERSION_CODENAME=fx\n' });
  const f = await readHostFacts({ hostRoot: root });
  assert.equal(f.prettyName, "Fixture OS");
  assert.equal(f.profile, "ubuntu-26.04");
  assert.equal(f.codename, "fx");
});

test("host.sysctl flags weak values and ignores unreadable keys", async () => {
  const root = await tree({
    "proc/sys/kernel/randomize_va_space": "0\n",
    "proc/sys/kernel/kptr_restrict": "1\n",
    "proc/sys/fs/suid_dumpable": "1\n",
  });
  const r = await host("host.sysctl").run(ctx("/tmp", root));
  assert.ok("findings" in r);
  assert.deepEqual(r.findings.map((f) => f.ruleId).sort(), ["SERV-sysctl-fs.suid_dumpable", "SERV-sysctl-kernel.randomize_va_space"]);
  const none = await host("host.sysctl").run(ctx("/tmp", await tree({ "x": "" })));
  assert.ok("skipped" in none, "an unreadable /proc/sys must be a skip, not a clean pass");
});

test("host.apparmor: disabled is a finding, absent module is a skip", async () => {
  const off = await host("host.apparmor").run(ctx("/tmp", await tree({ "sys/module/apparmor/parameters/enabled": "N\n" })));
  assert.ok("findings" in off && off.findings.length === 1);
  const on = await host("host.apparmor").run(ctx("/tmp", await tree({ "sys/module/apparmor/parameters/enabled": "Y\n" })));
  assert.ok("findings" in on && on.findings.length === 0);
  const absent = await host("host.apparmor").run(ctx("/tmp", await tree({ x: "" })));
  assert.ok("skipped" in absent);
});

test("sshd: first value wins and Include is expanded in place", async () => {
  const root = await tree({
    "etc/ssh/sshd_config": "Include /etc/ssh/sshd_config.d/*.conf\nPermitRootLogin yes\nPasswordAuthentication yes\nMatch User bob\n  PermitRootLogin yes\n",
    "etc/ssh/sshd_config.d/10-hardening.conf": "PermitRootLogin no\nPasswordAuthentication no\n",
  });
  const eff = await effectiveSshd({ hostRoot: root });
  assert.equal(eff?.get("permitrootlogin"), "no");
  assert.equal(eff?.get("passwordauthentication"), "no");
  const r = await host("host.sshd").run(ctx("/tmp", root));
  assert.ok("findings" in r && r.findings.length === 0, JSON.stringify(r));
});

test("sshd: risky settings are flagged; missing config is a skip", async () => {
  const bad = await tree({ "etc/ssh/sshd_config": "PermitRootLogin yes\nPermitEmptyPasswords yes\nMaxAuthTries 10\n" });
  const r = await host("host.sshd").run(ctx("/tmp", bad));
  assert.ok("findings" in r);
  assert.deepEqual(r.findings.map((f) => f.ruleId).sort(), ["AUTH-sshd-maxauthtries", "AUTH-sshd-passwordauthentication", "AUTH-sshd-permitemptypasswords", "AUTH-sshd-permitrootlogin"]);
  assert.equal(r.findings.find((f) => f.ruleId === "AUTH-sshd-permitemptypasswords")?.severity, "critical");
  const none = await host("host.sshd").run(ctx("/tmp", await tree({ x: "" })));
  assert.ok("skipped" in none);
});

test("host.updates: auto-upgrades off and reboot pending", async () => {
  const root = await tree({ "etc/apt/apt.conf.d/20auto-upgrades": 'APT::Periodic::Unattended-Upgrade "0";\n', "var/run/reboot-required": "" });
  const r = await host("host.updates").run(ctx("/tmp", root));
  assert.ok("findings" in r);
  assert.deepEqual(r.findings.map((f) => f.ruleId).sort(), ["SUPP-reboot-required", "SUPP-unattended-upgrades-off"]);
});

test("logs.secrets finds a credential, redacts it, and skips when nothing is configured", async () => {
  const secret = "ghp_" + "Q".repeat(36);
  const root = await tree({ "app.log": `starting\nlogin token ${secret}\nok\n` });
  const file = path.join(root, "app.log");
  const r = await logChecks[0]!.run(ctx("/tmp", "/", { logFiles: [file] }));
  assert.ok("findings" in r && r.findings.length === 1);
  assert.ok(!JSON.stringify(r).includes(secret));
  const tail = await readTail({ logFiles: [file] });
  assert.ok(!JSON.stringify(tail).includes(secret), "tail must be redacted");
  const none = await logChecks[0]!.run(ctx("/tmp"));
  assert.ok("skipped" in none);
});

// Regression: the exact shape the old console shipped. It must be flagged.
test("static.server-fn-auth flags the old unauthenticated shape and accepts auth middleware", async () => {
  const root = await tree({
    "src/api.ts": [
      'export const getTail = createServerFn({ method: "GET" }).handler(async () => 1);',
      'export const runFullProfile = createServerFn({ method: "POST" }).handler(async () => 2);',
      'export const okFn = createServerFn({ method: "GET" }).middleware([authMiddleware]).handler(async () => 3);',
      'export const odd = createServerFn({ method: "GET" }).middleware([loggingMiddleware]).handler(async () => 4);',
      '// scc:allow\nexport const pub = createServerFn({ method: "GET" }).handler(async () => 5);',
    ].join("\n"),
  });
  const r = await stat("static.server-fn-auth").run(ctx(root));
  assert.ok("findings" in r);
  const byRule = r.findings.map((f) => f.ruleId);
  assert.equal(byRule.filter((x) => x === "AUTH-server-fn-no-middleware").length, 2);
  assert.equal(byRule.filter((x) => x === "AUTH-server-fn-unrecognized-middleware").length, 1);
  assert.equal(r.findings.length, 3, "authMiddleware and scc:allow must not be flagged");
  assert.equal(r.findings[0]?.evidence[0]?.line, 1);
});

test("static injection and client patterns", async () => {
  const root = await tree({
    "src/x.tsx": [
      "const a = eval(userInput);",
      "const b = <div dangerouslySetInnerHTML={{ __html: h }} />;",
      "exec(`ls ${dir}`);",
      "db.query(`select * from t where id = ${id}`);",
      "localStorage.setItem('auth_token', t);",
      "window.parent.postMessage(data, '*');",
      "const safe = eval2(1); // not eval(",
    ].join("\n"),
  });
  const inj = await stat("static.injection").run(ctx(root));
  const cli = await stat("static.client").run(ctx(root));
  assert.ok("findings" in inj && "findings" in cli);
  assert.deepEqual(inj.findings.map((f) => f.ruleId).sort(), ["INJT-command-injection", "INJT-dangerously-set-inner-html", "INJT-eval", "INJT-sql-interpolation"]);
  assert.deepEqual(cli.findings.map((f) => f.ruleId).sort(), ["CLNT-postmessage-wildcard", "CLNT-token-in-localstorage"]);
});

test("static.errors: empty catch and stack-to-client", async () => {
  const root = await tree({ "src/e.ts": "try { a(); } catch {}\nreturn json({ error: e.stack });\ntry { b(); } catch (e) { log(e); }\n" });
  const r = await stat("static.errors").run(ctx(root));
  assert.ok("findings" in r);
  assert.deepEqual(r.findings.map((f) => f.ruleId).sort(), ["SERV-empty-catch", "SERV-stack-to-client"]);
});

test("static.api-routes flags an API route with no auth, passes one that checks a session", async () => {
  const root = await tree({
    "src/routes/api/open.ts": "export const GET = () => new Response('hi');",
    "src/routes/api/safe.ts": "const s = await getSession(); export const GET = () => new Response('hi');",
  });
  const r = await stat("static.api-routes").run(ctx(root));
  assert.ok("findings" in r);
  assert.deepEqual(r.findings.map((f) => f.evidence[0]?.file), ["src/routes/api/open.ts"]);
});

test("static.sql-scope flags a user-owned table queried without user_id", async () => {
  const root = await tree({
    "migrations/0002.sql": "create table todos (id serial primary key, user_id text not null, title text);\ncreate table settings (id serial primary key, name text);",
    "src/q.ts": [
      "await sql`select * from todos`;",
      "await sql`select * from todos where user_id = ${uid}`;",
      "await sql`select * from settings`;",
    ].join("\n"),
  });
  const r = await stat("static.sql-scope").run(ctx(root));
  assert.ok("findings" in r);
  assert.equal(r.findings.length, 1);
  assert.equal(r.findings[0]?.evidence[0]?.line, 1);
});
