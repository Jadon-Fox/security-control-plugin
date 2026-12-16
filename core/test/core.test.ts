// scc:allow-file (contains scanner fixtures or pattern definitions)
import assert from "node:assert/strict";
import { test } from "node:test";
import { run } from "../src/exec.ts";
import type { AllowedBin } from "../src/exec.ts";
import { fingerprint } from "../src/fingerprint.ts";
import { containsSecret, redact } from "../src/redact.ts";
import { assertOwned, AuthorizationError, isWithin, makeTarget } from "../src/target.ts";

const FAKE = {
  aws: "AKIAIOSFODNN7EXAMPLE",
  gh: "ghp_" + "a".repeat(36),
  stripe: "sk_live_" + "b".repeat(24),
  url: "postgres://admin:hunter2pass@db.internal:5432/app",
  assign: `const apiKey = "s3cr3t-value-123456";`,
  jwt: "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.dBjftJeZ4CVPmB92K27uhbUJU1p1r_wW1gFWFOEjXk",
};

test("redact removes every known secret shape", () => {
  for (const [name, raw] of Object.entries(FAKE)) {
    const out = redact(`line: ${raw} end`);
    assert.ok(out.includes("[redacted:"), `${name} not redacted: ${out}`);
    assert.ok(!out.includes(raw.slice(8, 24)), `${name} leaked a fragment: ${out}`);
  }
});

test("redact leaves ordinary text alone", () => {
  const s = "GET /health 200 in 4ms; password policy: 12+ chars";
  assert.equal(redact(s), s);
  assert.equal(containsSecret(s), false);
});

test("redact is idempotent", () => {
  const once = redact(FAKE.url);
  assert.equal(redact(once), once);
});

test("assertOwned allows loopback and refuses everything else", () => {
  const t = { owned: ["127.0.0.1", "::1", "localhost"] };
  for (const ok of ["127.0.0.1", "localhost", "LOCALHOST", "[::1]"]) assert.doesNotThrow(() => assertOwned(t, ok));
  for (const bad of ["10.0.0.5", "8.8.8.8", "example.com", "127.0.0.2", ""]) {
    assert.throws(() => assertOwned(t, bad), AuthorizationError, bad);
  }
});

test("makeTarget refuses a non-owned origin and accepts an explicitly owned one", () => {
  assert.throws(() => makeTarget({ root: "/tmp", origin: "http://203.0.113.9:8080" }), AuthorizationError);
  const t = makeTarget({ root: "/tmp", origin: "http://dl380:8080", owned: ["dl380"] });
  assert.equal(t.origin?.hostname, "dl380");
});

test("isWithin rejects traversal and siblings", () => {
  assert.ok(isWithin("/srv/app", "/srv/app"));
  assert.ok(isWithin("/srv/app", "/srv/app/src/x.ts"));
  assert.ok(!isWithin("/srv/app", "/srv/app/../etc/passwd"));
  assert.ok(!isWithin("/srv/app", "/srv/app-evil"));
  assert.ok(!isWithin("/srv/app", "/etc"));
});

test("fingerprint is stable, rule-scoped and subject-scoped", () => {
  assert.equal(fingerprint("SECR-aws", "src/a.ts"), fingerprint("SECR-aws", "src/a.ts"));
  assert.notEqual(fingerprint("SECR-aws", "src/a.ts"), fingerprint("SECR-aws", "src/b.ts"));
  assert.notEqual(fingerprint("SECR-aws", "src/a.ts"), fingerprint("SECR-jwt", "src/a.ts"));
  assert.match(fingerprint("x", "y"), /^[0-9a-f]{32}$/);
});

test("exec refuses a binary that is not allow-listed", async () => {
  await assert.rejects(run("rm" as unknown as AllowedBin, ["-rf", "/"]), /not allowed/);
});

test("exec restricts sudo and ls to --version", async () => {
  await assert.rejects(run("sudo", ["-n", "true"]), /--version/);
  await assert.rejects(run("ls", ["/"]), /--version/);
});

test("exec passes arguments literally (no shell)", async () => {
  const r = await run("uname", ["-s; echo injected"]);
  assert.ok(!r.stdout.includes("injected"));
});

test("exec reports a missing binary instead of throwing", async () => {
  const r = await run("gitleaks", ["version"]);
  assert.equal(typeof r.missing, "boolean");
  if (r.missing) assert.equal(r.code, null);
});
