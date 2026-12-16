// scc:allow-file (contains scanner fixtures or pattern definitions)
import assert from "node:assert/strict";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { test } from "node:test";
import type { ScanContext } from "../src/check.ts";
import { makeTarget, AuthorizationError } from "../src/target.ts";
import { checks as headerChecks } from "../src/scanners/headers.ts";
import { checks as portChecks, isWildcard, parseNmapGrepable, parseSs } from "../src/scanners/ports.ts";

function ctxFor(origin: string | undefined, over: Partial<ScanContext> = {}): ScanContext {
  return {
    target: makeTarget({ root: "/tmp", origin }),
    online: false,
    now: () => "2026-01-01T00:00:00.000Z",
    logFiles: [],
    ports: [22, 80, 8080],
    expectedPorts: [],
    hostRoot: "/",
    ...over,
  };
}

function serve(headers: Record<string, string | string[]>): Promise<{ url: string; close: () => Promise<void> }> {
  return new Promise((resolve) => {
    const srv = http.createServer((_req, res) => {
      res.writeHead(200, headers);
      res.end("ok");
    });
    srv.listen(0, "127.0.0.1", () => {
      const { port } = srv.address() as AddressInfo;
      resolve({ url: `http://127.0.0.1:${port}`, close: () => new Promise((r) => srv.close(() => r())) });
    });
  });
}

const headersCheck = headerChecks[0]!;

test("headers: a bare server yields verified findings for each missing header", async () => {
  const s = await serve({ "x-powered-by": "Express 4.18.2" });
  try {
    const r = await headersCheck.run(ctxFor(s.url));
    assert.ok("findings" in r);
    const ids = r.findings.map((f) => f.ruleId);
    for (const id of [
      "NETW-header-content-security-policy",
      "NETW-header-x-content-type-options",
      "NETW-header-referrer-policy",
      "NETW-header-permissions-policy",
      "CLNT-frame-protection",
      "NETW-disclosure-x-powered-by",
    ]) assert.ok(ids.includes(id), `missing ${id}; got ${ids.join(",")}`);
    assert.ok(!ids.includes("NETW-header-strict-transport-security"), "HSTS must not be required over http");
    assert.ok(r.findings.every((f) => f.confidence === "verified"));
  } finally {
    await s.close();
  }
});

test("headers: a hardened server yields no header findings", async () => {
  const s = await serve({
    "content-security-policy": "default-src 'self'; frame-ancestors 'none'",
    "x-content-type-options": "nosniff",
    "referrer-policy": "no-referrer",
    "permissions-policy": "camera=()",
  });
  try {
    const r = await headersCheck.run(ctxFor(s.url));
    assert.ok("findings" in r);
    assert.deepEqual(r.findings.map((f) => f.ruleId), []);
  } finally {
    await s.close();
  }
});

test("headers: CORS wildcard with credentials is high; weak cookie is flagged", async () => {
  const s = await serve({
    "access-control-allow-origin": "*",
    "access-control-allow-credentials": "true",
    "set-cookie": ["sid=abc123; Path=/"],
  });
  try {
    const r = await headersCheck.run(ctxFor(s.url));
    assert.ok("findings" in r);
    const cors = r.findings.find((f) => f.ruleId === "NETW-cors-wildcard");
    assert.equal(cors?.severity, "high");
    const cookie = r.findings.find((f) => f.ruleId === "CLNT-cookie-flags");
    assert.match(cookie?.title ?? "", /HttpOnly/);
    assert.ok(!JSON.stringify(cookie).includes("abc123"), "cookie value must not appear in evidence");
  } finally {
    await s.close();
  }
});

test("headers: refuses a non-owned origin before any request", () => {
  assert.throws(() => ctxFor("http://203.0.113.7:8080"), AuthorizationError);
});

test("headers: no origin is a skip, not a pass", async () => {
  const r = await headersCheck.run(ctxFor(undefined));
  assert.ok("skipped" in r);
  assert.equal(r.skipped.reason, "out-of-scope");
});

test("ss parser reads v4, v6, wildcard and %iface addresses", () => {
  const sample = [
    "LISTEN 0 4096 127.0.0.53%lo:53 0.0.0.0:*",
    "LISTEN 0 128 0.0.0.0:22 0.0.0.0:*",
    "LISTEN 0 128 [::]:22 [::]:*",
    "LISTEN 0 511 *:8080 *:*",
    "LISTEN 0 5 [::1]:631 [::]:*",
  ].join("\n");
  const l = parseSs(sample);
  assert.deepEqual(l.map((x) => [x.address, x.port]), [["127.0.0.53", 53], ["0.0.0.0", 22], ["::", 22], ["*", 8080], ["::1", 631]]);
  assert.deepEqual(l.filter((x) => isWildcard(x.address)).map((x) => x.port), [22, 22, 8080]);
});

test("nmap greppable parser returns only open ports", () => {
  const out = "Host: 127.0.0.1 ()\tPorts: 22/closed/tcp//ssh///, 8080/open/tcp//http-proxy///, 80/filtered/tcp//http///\n";
  assert.deepEqual(parseNmapGrepable(out), [8080]);
});

test("ports.listeners: reports a wildcard listener we open, once", async () => {
  const srv = http.createServer();
  await new Promise<void>((r) => srv.listen(0, "0.0.0.0", () => r()));
  const port = (srv.address() as AddressInfo).port;
  try {
    const res = await portChecks[0]!.run(ctxFor(undefined));
    if ("skipped" in res) return; // ss unavailable: nothing to assert
    const hits = res.findings.filter((f) => f.fingerprint && f.title.includes(`port ${port} `));
    assert.equal(hits.length, 1, "wildcard listener must be reported exactly once");
    const expected = await portChecks[0]!.run(ctxFor(undefined, { expectedPorts: [port] }));
    assert.ok("findings" in expected && !expected.findings.some((f) => f.title.includes(`port ${port} `)));
  } finally {
    await new Promise((r) => srv.close(r));
  }
});

test("ports.nmap: sees a real open loopback port (skips if nmap absent)", async () => {
  const srv = http.createServer();
  await new Promise<void>((r) => srv.listen(0, "127.0.0.1", () => r()));
  const port = (srv.address() as AddressInfo).port;
  try {
    const res = await portChecks[1]!.run(ctxFor(undefined, { ports: [port] }));
    if ("skipped" in res) {
      assert.equal(res.skipped.reason, "tool-missing");
      return;
    }
    assert.ok(res.findings.some((f) => f.title.includes(`Port ${port} `)), JSON.stringify(res.findings.map((f) => f.title)));
  } finally {
    await new Promise((r) => srv.close(r));
  }
});
