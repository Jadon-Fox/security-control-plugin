import { createServerFn } from "@tanstack/react-start";
import { AVENUES } from "./avenues";
import { findingsForAvenue, type NetworkScan, type SecretHit } from "./scan-engine";
import type { NobleHostInfo } from "./types";
import {
  countRoutes,
  depCount,
  hasAuthLib,
  logHasLeak,
  probeNobleHost,
  scanNetworkSelf,
  scanSecrets,
  tailLog,
} from "./recon.server";

export type ProfileSnapshot = {
  network: NetworkScan;
  host: NobleHostInfo;
  secretHits: SecretHit[];
  routeCount: number;
  hasAuthLib: boolean;
  depCount: number;
  logLines: string[];
  logLeak: boolean;
  agentResults: ReturnType<typeof findingsForAvenue>[];
  ranAt: number;
};

export const getTail = createServerFn({ method: "GET" }).handler(async () => {
  const lines = await tailLog(100);
  return { lines, logLeak: logHasLeak(lines), ts: Date.now() };
});

export const getNetworkScan = createServerFn({ method: "GET" }).handler(async () => {
  return scanNetworkSelf("http://127.0.0.1:8080");
});

export const getNobleHost = createServerFn({ method: "GET" }).handler(async () => {
  return probeNobleHost();
});

export const runFullProfile = createServerFn({ method: "POST" }).handler(async () => {
  const [network, host, secretHits, routeCount, auth, deps, logLines] = await Promise.all([
    scanNetworkSelf("http://127.0.0.1:8080"),
    probeNobleHost(),
    scanSecrets("/workspace/src"),
    countRoutes(),
    hasAuthLib(),
    depCount(),
    tailLog(100),
  ]);

  const ctx = {
    network,
    secretHits,
    routeCount,
    hasAuthLib: auth,
    depCount: deps,
    logLeak: logHasLeak(logLines),
  };

  const agentResults = AVENUES.map((a) => findingsForAvenue(a.code, ctx));

  if (!host.isNoble) {
    const netw = agentResults.find((r) => r.code === "NETW");
    if (netw) {
      netw.findings.push({
        id: "NETW-NOBLE-001",
        avenue: "NETW",
        severity: "info",
        title: "Profile targets Ubuntu 24.04 Noble; runtime differs",
        evidence: `os-release: ${host.prettyName} (${host.codename})`,
        remediation:
          "Run scripts/ubuntu-noble-security-profile.sh on the Noble host; apply references/ubuntu-24-noble.md.",
        status: "open",
      });
    }
  }

  if (!host.hasNmap) {
    const netw = agentResults.find((r) => r.code === "NETW");
    if (netw) {
      netw.findings.push({
        id: "NETW-NOBLE-002",
        avenue: "NETW",
        severity: "low",
        title: "nmap not installed on this runtime",
        evidence: "command -v nmap failed",
        remediation: "On Noble: sudo apt-get install -y nmap",
        status: "open",
      });
    }
  }

  const snapshot: ProfileSnapshot = {
    network,
    host,
    secretHits,
    routeCount,
    hasAuthLib: auth,
    depCount: deps,
    logLines,
    logLeak: ctx.logLeak,
    agentResults,
    ranAt: Date.now(),
  };

  return snapshot;
});
