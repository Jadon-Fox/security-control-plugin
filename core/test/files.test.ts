// scc:allow-file (contains scanner fixtures or pattern definitions)
import assert from "node:assert/strict";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import type { ScanContext } from "../src/check.ts";
import { makeTarget } from "../src/target.ts";
import { checks as depChecks, parseNpmAudit, parseOsv } from "../src/scanners/deps.ts";
import { checks as secretChecks, parseGitleaks } from "../src/scanners/secrets.ts";

const AWS = "AKIA" + "IOSFODNN7EXAMPLE";
const GH = "ghp_" + "Z".repeat(36);

async function project(files: Record<string, string>): Promise<string> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "scc-test-"));
  for (const [rel, body] of Object.entries(files)) {
    const full = path.join(dir, rel);
    await fs.mkdir(path.dirname(full), { recursive: true });
    await fs.writeFile(full, body);
  }
  return dir;
}

function ctx(root: string, over: Partial<ScanContext> = {}): ScanContext {
  return { target: makeTarget({ root }), online: false, now: () => "2026-01-01T00:00:00.000Z", logFiles: [], ports: [], expectedPorts: [], hostRoot: "/", ...over };
}

const byId = (id: string) => secretChecks.find((c) => c.id === id)!;
const dep = (id: string) => depChecks.find((c) => c.id === id)!;

test("secrets.builtin finds secrets, honours scc:allow, never echoes the secret", async () => {
  const root = await project({
    "src/a.ts": `const k = "${AWS}";\nconst t = "${GH}";\nconst ok = "${AWS}"; // scc:allow\n`,
    "node_modules/x/index.js": `const k = "${AWS}";`,
    "src/clean.ts": "export const x = 1;\n",
  });
  const r = await byId("secrets.builtin").run(ctx(root));
  assert.ok("findings" in r);
  const rules = r.findings.map((f) => f.ruleId).sort();
  assert.deepEqual(rules, ["SECR-aws-access-key", "SECR-github-token"]);
  const blob = JSON.stringify(r);
  assert.ok(!blob.includes(AWS) && !blob.includes(GH), "raw secret leaked into the result");
  assert.ok(r.findings.every((f) => f.evidence[0]?.file === "src/a.ts"));
  assert.ok(!JSON.stringify(r).includes("node_modules"), "must not scan node_modules");
});

test("secrets fingerprints survive a line shift", async () => {
  const a = await project({ "src/a.ts": `const k = "${AWS}";\n` });
  const b = await project({ "src/a.ts": `// added\n// lines\nconst k = "${AWS}";\n` });
  const fa = await byId("secrets.builtin").run(ctx(a));
  const fb = await byId("secrets.builtin").run(ctx(b));
  assert.ok("findings" in fa && "findings" in fb);
  assert.equal(fa.findings[0]?.fingerprint, fb.findings[0]?.fingerprint);
  assert.notEqual(fa.findings[0]?.evidence[0]?.line, fb.findings[0]?.evidence[0]?.line);
});

test("secrets.env-files flags an unignored .env and downgrades an ignored one", async () => {
  const bad = await project({ ".env": "A=1\n", ".env.example": "A=\n" });
  const r1 = await byId("secrets.env-files").run(ctx(bad));
  assert.ok("findings" in r1);
  assert.equal(r1.findings.length, 1);
  assert.equal(r1.findings[0]?.severity, "medium");
  const good = await project({ ".env": "A=1\n", ".gitignore": ".env\n" });
  const r2 = await byId("secrets.env-files").run(ctx(good));
  assert.ok("findings" in r2);
  assert.equal(r2.findings[0]?.severity, "low");
});

test("secrets.client-env flags secret-named VITE_ variables only", async () => {
  const root = await project({
    "src/c.ts": "const a = import.meta.env.VITE_STRIPE_SECRET_KEY;\nconst b = import.meta.env.VITE_APP_NAME;\n",
  });
  const r = await byId("secrets.client-env").run(ctx(root));
  assert.ok("findings" in r);
  assert.deepEqual(r.findings.map((f) => f.title), ["VITE_STRIPE_SECRET_KEY is exposed to the browser bundle"]);
});

test("secrets.gitleaks is a skip, not a pass, when gitleaks is absent", async () => {
  const r = await byId("secrets.gitleaks").run(ctx(await project({ "a.txt": "x" })));
  if ("findings" in r) return; // gitleaks installed here: covered by the parser test
  assert.equal(r.skipped.reason, "tool-missing");
});

test("parseGitleaks ignores Secret and Match fields", () => {
  const json = JSON.stringify([{ RuleID: "aws-access-token", Description: "AWS key", File: "src/a.ts", StartLine: 3, Secret: AWS, Match: AWS }]);
  const out = parseGitleaks(json);
  assert.deepEqual(out, [{ ruleId: "aws-access-token", description: "AWS key", file: "src/a.ts", line: 3 }]);
  assert.ok(!JSON.stringify(out).includes(AWS));
  assert.deepEqual(parseGitleaks("null"), []);
});

test("deps.lockfile: insecure source, missing integrity, scripts, no lockfile", async () => {
  const lock = {
    lockfileVersion: 3,
    packages: {
      "": { name: "app" },
      "node_modules/leftpad": { version: "1.0.0", resolved: "http://registry.npmjs.org/leftpad/-/leftpad-1.0.0.tgz", integrity: "sha512-x" },
      "node_modules/nohash": { version: "1.0.0", resolved: "https://registry.npmjs.org/nohash/-/nohash-1.0.0.tgz" },
      "node_modules/fromgit": { version: "1.0.0", resolved: "git+ssh://git@github.com/o/r.git#abc", integrity: "sha512-y" },
      "node_modules/native": { version: "2.0.0", resolved: "https://registry.npmjs.org/native/-/native-2.0.0.tgz", integrity: "sha512-z", hasInstallScript: true },
    },
  };
  const root = await project({
    "package.json": JSON.stringify({ dependencies: { leftpad: "1" } }),
    "package-lock.json": JSON.stringify(lock),
    "svc/package.json": JSON.stringify({ dependencies: { express: "4" } }),
  });
  const r = await dep("deps.lockfile").run(ctx(root));
  assert.ok("findings" in r);
  const ids = r.findings.map((f) => f.ruleId).sort();
  assert.deepEqual(ids, ["SUPP-insecure-source", "SUPP-install-scripts", "SUPP-no-integrity", "SUPP-no-lockfile", "SUPP-non-registry-source"]);
  assert.equal(r.findings.find((f) => f.ruleId === "SUPP-no-lockfile")?.evidence[0]?.file, "svc/package.json");
});

test("deps.osv and deps.npm-audit refuse to touch the network unless online", async () => {
  const root = await project({ "package.json": "{}" });
  for (const id of ["deps.osv", "deps.npm-audit"]) {
    const r = await dep(id).run(ctx(root, { online: false }));
    assert.ok("skipped" in r, id);
    assert.equal(r.skipped.reason, "out-of-scope");
    assert.match(r.skipped.detail, /--online/);
  }
});

test("parseOsv maps groups to severities and aliases", () => {
  const json = JSON.stringify({
    results: [{
      source: { path: "/p/package-lock.json" },
      packages: [{
        package: { name: "lodash", version: "4.17.20", ecosystem: "npm" },
        vulnerabilities: [{ id: "GHSA-aaaa", aliases: ["CVE-2021-23337"] }, { id: "GHSA-bbbb", aliases: ["CVE-2020-8203"] }],
        groups: [{ ids: ["GHSA-aaaa"], max_severity: "7.2" }, { ids: ["GHSA-bbbb"] }],
      }],
    }],
  });
  const hits = parseOsv(json);
  assert.equal(hits.length, 2);
  assert.deepEqual([hits[0]?.score, hits[1]?.score], [7.2, null]);
  assert.deepEqual(hits[0]?.aliases, ["CVE-2021-23337"]);
  assert.deepEqual(parseOsv("{}"), []);
});

test("parseNpmAudit maps npm's severities", () => {
  const json = JSON.stringify({ vulnerabilities: {
    minimist: { severity: "critical", range: "<1.2.6", fixAvailable: true, via: [{ title: "Prototype Pollution" }, "other"] },
    semver: { severity: "moderate", range: "<7.5.2", fixAvailable: false, via: [] },
  } });
  const out = parseNpmAudit(json);
  assert.deepEqual(out.map((v) => [v.name, v.severity, v.fixable]), [["minimist", "critical", true], ["semver", "medium", false]]);
  assert.deepEqual(out[0]?.direct, ["Prototype Pollution"]);
});
