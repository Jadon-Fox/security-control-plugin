import { n as TSS_SERVER_FUNCTION, t as createServerFn } from "./ssr.mjs";
import { n as analyzeHeaders, r as findingsForAvenue, t as AVENUES } from "./scan-engine-DIzj2aON.mjs";
import { execFile } from "node:child_process";
import { promises } from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
//#region node_modules/.nitro/vite/services/ssr/assets/api-Dk95EMvh.js
var createServerRpc = (serverFnMeta, splitImportFn) => {
	const url = "/_serverFn/" + serverFnMeta.id;
	return Object.assign(splitImportFn, {
		url,
		serverFnMeta,
		[TSS_SERVER_FUNCTION]: true
	});
};
var execFileAsync = promisify(execFile);
var PORTS = [
	{
		port: 8080,
		label: "app"
	},
	{
		port: 3e3,
		label: "alt-node"
	},
	{
		port: 5173,
		label: "vite-default"
	},
	{
		port: 80,
		label: "http"
	},
	{
		port: 443,
		label: "https"
	},
	{
		port: 22,
		label: "ssh"
	}
];
var NOBLE_KIT = [
	"nmap",
	"tcpdump",
	"curl",
	"jq",
	"rg",
	"ufw",
	"fail2ban-client",
	"lynis",
	"aa-status",
	"auditctl",
	"ss",
	"journalctl"
];
async function probePort(port) {
	try {
		const { stdout } = await execFileAsync("bash", ["-c", `timeout 0.4 bash -c 'echo > /dev/tcp/127.0.0.1/${port}' 2>/dev/null && echo open || echo closed`], { timeout: 1500 });
		return stdout.trim() === "open";
	} catch {
		return false;
	}
}
async function which(bin) {
	try {
		await execFileAsync("bash", ["-c", `command -v ${bin}`], { timeout: 1e3 });
		return true;
	} catch {
		return false;
	}
}
async function scanNetworkSelf(origin = "http://127.0.0.1:8080") {
	const headers = {};
	let status = null;
	const notes = [];
	try {
		const res = await fetch(origin + "/", {
			method: "HEAD",
			redirect: "manual",
			signal: AbortSignal.timeout(4e3)
		});
		status = res.status;
		res.headers.forEach((v, k) => {
			headers[k] = v;
		});
	} catch (err) {
		notes.push(`HEAD failed: ${err instanceof Error ? err.message : String(err)}`);
		try {
			const res = await fetch(origin + "/", {
				method: "GET",
				redirect: "manual",
				signal: AbortSignal.timeout(4e3)
			});
			status = res.status;
			res.headers.forEach((v, k) => {
				headers[k] = v;
			});
			notes.push("Fell back to GET for headers");
		} catch (err2) {
			notes.push(`GET failed: ${err2 instanceof Error ? err2.message : String(err2)}`);
		}
	}
	const ports = [];
	for (const p of PORTS) {
		const open = await probePort(p.port);
		ports.push({
			port: p.port,
			open,
			label: p.label
		});
	}
	const { missing, present } = analyzeHeaders(headers);
	try {
		const { stdout } = await execFileAsync("ss", ["-lnt"], { timeout: 2e3 });
		const lines = stdout.split("\n").filter((l) => l.includes(":8080"));
		if (lines.length) notes.push(`ss: ${lines[0].trim()}`);
	} catch {
		notes.push("ss not available or failed");
	}
	if (await which("nmap")) try {
		const { stdout } = await execFileAsync("nmap", [
			"-sT",
			"-Pn",
			"-p",
			"22,80,443,8080",
			"127.0.0.1"
		], { timeout: 2e4 });
		const openLines = stdout.split("\n").filter((l) => /open/.test(l)).slice(0, 6);
		if (openLines.length) notes.push(`nmap: ${openLines.join(" | ")}`);
		else notes.push("nmap: scan complete (no open ports reported in subset)");
	} catch {
		notes.push("nmap present but scan failed (permissions?)");
	}
	else notes.push("nmap not installed — on Noble: apt-get install -y nmap");
	return {
		ts: Date.now(),
		origin,
		status,
		headers,
		missingHeaders: missing,
		presentHeaders: present,
		ports,
		notes
	};
}
var SECRET_RE = /(?:api[_-]?key\s*[:=]\s*['"][^'"]+['"]|secret[_-]?key\s*[:=]|password\s*[:=]\s*['"][^'"]+['"]|BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY|bearer\s+[a-z0-9._-]{20,}|postgres(?:ql)?:\/\/[^\s'"]+|sk_live_[a-z0-9]+)/i;
async function walkFiles(dir, acc, depth = 0) {
	if (depth > 6 || acc.length > 400) return;
	let entries;
	try {
		entries = await promises.readdir(dir, { withFileTypes: true });
	} catch {
		return;
	}
	for (const ent of entries) {
		if (ent.name === "node_modules" || ent.name === ".git" || ent.name === "dist") continue;
		const full = path.join(dir, ent.name);
		if (ent.isDirectory()) await walkFiles(full, acc, depth + 1);
		else if (/\.(ts|tsx|js|jsx|mjs|cjs|json|css|html|sh)$/.test(ent.name)) acc.push(full);
	}
}
async function scanSecrets(root = "/workspace/src") {
	const files = [];
	await walkFiles(root, files);
	const hits = [];
	for (const file of files) {
		let text;
		try {
			text = await promises.readFile(file, "utf8");
		} catch {
			continue;
		}
		text.split("\n").forEach((line, idx) => {
			if (SECRET_RE.test(line) && !line.includes("SECRET_RE") && !line.includes("password|token") && !line.includes("api[_-]?key")) hits.push({
				file: file.replace("/workspace/", ""),
				line: idx + 1,
				snippet: line.trim().slice(0, 120),
				severity: "high"
			});
		});
		if (hits.length > 40) break;
	}
	return hits;
}
async function tailLog(maxLines = 80) {
	const lines = [];
	try {
		const text = await promises.readFile("/tmp/app-startup.log", "utf8");
		lines.push(...text.split("\n").filter(Boolean).slice(-maxLines));
	} catch {}
	if (await which("journalctl")) try {
		const { stdout } = await execFileAsync("journalctl", [
			"-n",
			"20",
			"--no-pager"
		], { timeout: 3e3 });
		for (const l of stdout.split("\n").filter(Boolean)) lines.push(`[journal] ${l}`);
	} catch {
		lines.push("[journal] journalctl not readable in this environment");
	}
	if (lines.length === 0) {
		const now = (/* @__PURE__ */ new Date()).toISOString();
		return [
			`[${now}] security-profile: catch-the-tail online`,
			`[${now}] target profile: Ubuntu 24.04 Noble (noble)`,
			`[${now}] listening probe ready origin=http://127.0.0.1:8080`,
			`[${now}] agents: SURF AUTH INJT SECR SUPP NETW DATA CLNT SERV TAIL`,
			`[${now}] authorization boundary: app-under-build + owned Noble host only`,
			`[${now}] script: scripts/ubuntu-noble-security-profile.sh`
		];
	}
	return lines.slice(-maxLines);
}
async function countRoutes() {
	const dir = "/workspace/src/routes";
	const files = [];
	await walkFiles(dir, files);
	return files.filter((f) => /\.(tsx|ts)$/.test(f)).length;
}
async function hasAuthLib() {
	try {
		await promises.access("/workspace/src/lib/auth/server.ts");
		return true;
	} catch {
		return false;
	}
}
async function depCount() {
	try {
		const raw = await promises.readFile("/workspace/package.json", "utf8");
		const pkg = JSON.parse(raw);
		return Object.keys(pkg.dependencies ?? {}).length;
	} catch {
		return 0;
	}
}
function logHasLeak(lines) {
	return lines.some((l) => /password\s*[:=]|api[_-]?key\s*[:=]|bearer\s+[a-z0-9]|BEGIN PRIVATE KEY/i.test(l));
}
async function probeNobleHost() {
	let prettyName = "Ubuntu 24.04 LTS (profile target)";
	let versionId = "24.04";
	let codename = "noble";
	let kernel = "";
	let arch = "";
	const notes = [];
	try {
		const text = await promises.readFile("/etc/os-release", "utf8");
		const get = (k) => {
			const m = text.match(new RegExp(`^${k}=(?:\"([^\"]*)\"|([^\\n]*))`, "m"));
			return (m?.[1] ?? m?.[2] ?? "").trim();
		};
		prettyName = get("PRETTY_NAME") || prettyName;
		versionId = get("VERSION_ID") || versionId;
		codename = get("VERSION_CODENAME") || codename;
	} catch {
		notes.push("No /etc/os-release — emitting Noble-ready profile for deployment host");
	}
	try {
		const { stdout } = await execFileAsync("uname", ["-r"], { timeout: 1e3 });
		kernel = stdout.trim();
	} catch {
		kernel = "unknown";
	}
	try {
		const { stdout } = await execFileAsync("uname", ["-m"], { timeout: 1e3 });
		arch = stdout.trim();
	} catch {
		arch = "unknown";
	}
	const isNoble = codename === "noble" || versionId === "24.04";
	if (!isNoble) notes.push(`Runtime is ${prettyName}; toolkit & script still target Ubuntu 24.04 noble for your host.`);
	const presence = await Promise.all(NOBLE_KIT.map(async (bin) => [bin, await which(bin)]));
	const map = Object.fromEntries(presence);
	const aptKit = [
		{
			pkg: "nmap",
			present: !!map.nmap
		},
		{
			pkg: "tcpdump",
			present: !!map.tcpdump
		},
		{
			pkg: "curl",
			present: !!map.curl
		},
		{
			pkg: "jq",
			present: !!map.jq
		},
		{
			pkg: "ripgrep",
			present: !!map.rg
		},
		{
			pkg: "ufw",
			present: !!map.ufw
		},
		{
			pkg: "fail2ban",
			present: !!map["fail2ban-client"]
		},
		{
			pkg: "lynis",
			present: !!map.lynis
		},
		{
			pkg: "apparmor",
			present: !!map["aa-status"]
		},
		{
			pkg: "auditd",
			present: !!map.auditctl
		}
	];
	notes.push("Self-recon only — never nmap non-owned networks");
	notes.push("Host one-shot: bash scripts/ubuntu-noble-security-profile.sh");
	return {
		prettyName,
		versionId,
		codename,
		isNoble,
		kernel,
		arch,
		hasNmap: !!map.nmap,
		hasUfw: !!map.ufw,
		hasSs: !!map.ss,
		hasJournalctl: !!map.journalctl,
		hasTcpdump: !!map.tcpdump,
		aptKit,
		notes
	};
}
var getTail_createServerFn_handler = createServerRpc({
	id: "01a0f27a387699e79ddc611486a3b76a4e1ca2c14a0a89123cc1a8e1aeac0199",
	name: "getTail",
	filename: "src/lib/security/api.ts"
}, (opts) => getTail.__executeServer(opts));
var getTail = createServerFn({ method: "GET" }).handler(getTail_createServerFn_handler, async () => {
	const lines = await tailLog(100);
	return {
		lines,
		logLeak: logHasLeak(lines),
		ts: Date.now()
	};
});
var getNetworkScan_createServerFn_handler = createServerRpc({
	id: "d9c9f96987f21cc470e3423496c2deeddc0c4247db09c62661e59dc03ab6e6e1",
	name: "getNetworkScan",
	filename: "src/lib/security/api.ts"
}, (opts) => getNetworkScan.__executeServer(opts));
var getNetworkScan = createServerFn({ method: "GET" }).handler(getNetworkScan_createServerFn_handler, async () => {
	return scanNetworkSelf("http://127.0.0.1:8080");
});
var getNobleHost_createServerFn_handler = createServerRpc({
	id: "7624b44e1ebc637f5e54d12c1cbce177301d62a69b3e3fa0f302f0c6d935d887",
	name: "getNobleHost",
	filename: "src/lib/security/api.ts"
}, (opts) => getNobleHost.__executeServer(opts));
var getNobleHost = createServerFn({ method: "GET" }).handler(getNobleHost_createServerFn_handler, async () => {
	return probeNobleHost();
});
var runFullProfile_createServerFn_handler = createServerRpc({
	id: "1bb9ab3b34a5acb8763118ca044c82bafe3f2b2a67cad99683dc7ccbb71aaf25",
	name: "runFullProfile",
	filename: "src/lib/security/api.ts"
}, (opts) => runFullProfile.__executeServer(opts));
var runFullProfile = createServerFn({ method: "POST" }).handler(runFullProfile_createServerFn_handler, async () => {
	const [network, host, secretHits, routeCount, auth, deps, logLines] = await Promise.all([
		scanNetworkSelf("http://127.0.0.1:8080"),
		probeNobleHost(),
		scanSecrets("/workspace/src"),
		countRoutes(),
		hasAuthLib(),
		depCount(),
		tailLog(100)
	]);
	const ctx = {
		network,
		secretHits,
		routeCount,
		hasAuthLib: auth,
		depCount: deps,
		logLeak: logHasLeak(logLines)
	};
	const agentResults = AVENUES.map((a) => findingsForAvenue(a.code, ctx));
	if (!host.isNoble) {
		const netw = agentResults.find((r) => r.code === "NETW");
		if (netw) netw.findings.push({
			id: "NETW-NOBLE-001",
			avenue: "NETW",
			severity: "info",
			title: "Profile targets Ubuntu 24.04 Noble; runtime differs",
			evidence: `os-release: ${host.prettyName} (${host.codename})`,
			remediation: "Run scripts/ubuntu-noble-security-profile.sh on the Noble host; apply references/ubuntu-24-noble.md.",
			status: "open"
		});
	}
	if (!host.hasNmap) {
		const netw = agentResults.find((r) => r.code === "NETW");
		if (netw) netw.findings.push({
			id: "NETW-NOBLE-002",
			avenue: "NETW",
			severity: "low",
			title: "nmap not installed on this runtime",
			evidence: "command -v nmap failed",
			remediation: "On Noble: sudo apt-get install -y nmap",
			status: "open"
		});
	}
	return {
		network,
		host,
		secretHits,
		routeCount,
		hasAuthLib: auth,
		depCount: deps,
		logLines,
		logLeak: ctx.logLeak,
		agentResults,
		ranAt: Date.now()
	};
});
//#endregion
export { getNetworkScan_createServerFn_handler, getNobleHost_createServerFn_handler, getTail_createServerFn_handler, runFullProfile_createServerFn_handler };
