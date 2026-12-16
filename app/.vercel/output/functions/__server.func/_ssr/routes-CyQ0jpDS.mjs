import { r as __toESM } from "../_runtime.mjs";
import { N as require_react, h as require_jsx_runtime } from "../_libs/@tanstack/react-router+[...].mjs";
import { n as TSS_SERVER_FUNCTION, r as getServerFnById, t as createServerFn } from "./ssr.mjs";
import { a as severityRank, i as scoreProfile, t as AVENUES } from "./scan-engine-DIzj2aON.mjs";
import { n as clsx, t as cva } from "../_libs/class-variance-authority+clsx.mjs";
import { t as twMerge } from "../_libs/tailwind-merge.mjs";
import { a as ScrollText, c as Play, d as HardDrive, f as Boxes, i as ShieldCheck, l as Package, m as Activity, n as Square, o as RefreshCw, p as Bot, r as Shield, s as Radar, t as Terminal, u as Network } from "../_libs/lucide-react.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/routes-CyQ0jpDS.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function cn(...inputs) {
	return twMerge(clsx(inputs));
}
var sevClass = {
	critical: "bg-[var(--color-critical)]/15 text-[var(--color-critical)] border-[var(--color-critical)]/30",
	high: "bg-[var(--color-high)]/15 text-[var(--color-high)] border-[var(--color-high)]/30",
	medium: "bg-[var(--color-medium)]/15 text-[var(--color-medium)] border-[var(--color-medium)]/30",
	low: "bg-[var(--color-low)]/15 text-[var(--color-low)] border-[var(--color-low)]/30",
	info: "bg-[var(--color-info)]/10 text-[var(--color-muted)] border-[var(--color-border-strong)]"
};
function SeverityBadge({ severity }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className: cn("inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider", sevClass[severity]),
		children: severity
	});
}
function StatusBadge({ status }) {
	const map = {
		open: "text-[var(--color-high)] border-[var(--color-high)]/30 bg-[var(--color-high)]/10",
		mitigated: "text-[var(--color-ok)] border-[var(--color-ok)]/30 bg-[var(--color-ok)]/10",
		accepted: "text-[var(--color-muted)] border-[var(--color-border-strong)] bg-[var(--color-elevated)]",
		running: "text-[var(--color-scan)] border-[var(--color-scan)]/30 bg-[var(--color-scan)]/10",
		done: "text-[var(--color-ok)] border-[var(--color-ok)]/30 bg-[var(--color-ok)]/10",
		idle: "text-[var(--color-subtle)] border-[var(--color-border)] bg-transparent",
		queued: "text-[var(--color-medium)] border-[var(--color-medium)]/30 bg-[var(--color-medium)]/10",
		error: "text-[var(--color-critical)] border-[var(--color-critical)]/30 bg-[var(--color-critical)]/10"
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className: cn("inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider", map[status] ?? map.idle),
		children: status
	});
}
function AgentGrid({ states, activeCode, onSelect }) {
	const byCode = Object.fromEntries(states.map((s) => [s.code, s]));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-5",
		children: AVENUES.map((a) => {
			const st = byCode[a.code] ?? {
				code: a.code,
				status: "idle",
				progress: 0,
				findingCount: 0
			};
			const running = st.status === "running" || st.status === "queued";
			return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				onClick: () => onSelect(a.code),
				className: cn("group relative flex flex-col gap-2 rounded-[var(--radius-lg)] border p-3 text-left transition-colors", "bg-[var(--color-surface)] hover:bg-[var(--color-elevated)]", activeCode === a.code ? "border-[var(--color-accent)]/50 ring-1 ring-[var(--color-accent)]/30" : "border-[var(--color-border)]"),
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-start justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-elevated)] text-[var(--color-accent)]",
								children: running ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Activity, { className: "h-3.5 w-3.5 animate-pulse" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bot, { className: "h-3.5 w-3.5" })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "font-mono text-[11px] text-[var(--color-accent)]",
								children: a.code
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-sm font-medium leading-tight text-[var(--color-fg)]",
								children: a.name
							})] })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusBadge, { status: st.status })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "line-clamp-2 text-[11px] leading-snug text-[var(--color-muted)]",
						children: a.depth
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-auto h-1 overflow-hidden rounded-full bg-[var(--color-elevated)]",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: cn("h-full rounded-full transition-[width] duration-300", st.status === "done" ? "bg-[var(--color-ok)]" : st.status === "error" ? "bg-[var(--color-critical)]" : "bg-[var(--color-scan)]"),
							style: { width: `${Math.min(100, st.progress)}%` }
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between font-mono text-[10px] text-[var(--color-subtle)]",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: a.layer }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "tabular",
							children: [st.findingCount, " findings"]
						})]
					})
				]
			}, a.code);
		})
	});
}
function FindingsTable({ findings, filterAvenue, filterSev }) {
	const rows = findings.filter((f) => filterAvenue ? f.avenue === filterAvenue : true).filter((f) => filterSev === "all" ? true : f.severity === filterSev).sort((a, b) => severityRank(a.severity) - severityRank(b.severity) || a.id.localeCompare(b.id));
	if (rows.length === 0) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-10 text-center text-sm text-[var(--color-muted)]",
		children: "No findings in this filter. Run the ten-agent profile or clear filters."
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)]",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "overflow-x-auto scrollbar-thin",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
				className: "w-full min-w-[720px] text-left text-sm",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
					className: "border-b border-[var(--color-border)] bg-[var(--color-elevated)]/60 text-[11px] uppercase tracking-wider text-[var(--color-subtle)]",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
							className: "px-3 py-2.5 font-medium",
							children: "ID"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
							className: "px-3 py-2.5 font-medium",
							children: "Sev"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
							className: "px-3 py-2.5 font-medium",
							children: "Title"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
							className: "px-3 py-2.5 font-medium",
							children: "Evidence"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
							className: "px-3 py-2.5 font-medium",
							children: "Status"
						})
					] })
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", { children: rows.map((f, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
					className: cn("border-b border-[var(--color-border)]/80 align-top", i % 2 === 0 ? "bg-transparent" : "bg-[var(--color-elevated)]/25"),
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
							className: "px-3 py-2.5 font-mono text-[11px] text-[var(--color-accent)]",
							children: f.id
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
							className: "px-3 py-2.5",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SeverityBadge, { severity: f.severity })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
							className: "px-3 py-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "font-medium text-[var(--color-fg)]",
								children: f.title
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "mt-1 text-[11px] text-[var(--color-muted)]",
								children: f.remediation
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
							className: "max-w-[280px] px-3 py-2.5 font-mono text-[11px] leading-relaxed text-[var(--color-muted)]",
							children: f.evidence
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
							className: "px-3 py-2.5",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusBadge, { status: f.status })
						})
					]
				}, f.id)) })]
			})
		})
	});
}
function LogTail({ lines, logLeak, live }) {
	const endRef = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		endRef.current?.scrollIntoView({
			behavior: "smooth",
			block: "end"
		});
	}, [lines]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "flex h-full min-h-[220px] flex-col rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)]",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
			className: "flex items-center justify-between border-b border-[var(--color-border)] px-4 py-3",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScrollText, { className: "h-4 w-4 text-[var(--color-accent)]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-sm font-medium",
					children: "Catch the Tail"
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2",
				children: [logLeak && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "rounded-full border border-[var(--color-critical)]/40 bg-[var(--color-critical)]/10 px-2 py-0.5 text-[10px] uppercase tracking-wider text-[var(--color-critical)]",
					children: "leak pattern"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: cn("flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider", live ? "text-[var(--color-ok)]" : "text-[var(--color-subtle)]"),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: cn("h-1.5 w-1.5 rounded-full", live ? "bg-[var(--color-ok)] animate-pulse" : "bg-[var(--color-subtle)]") }), live ? "live" : "idle"]
				})]
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "scrollbar-thin flex-1 overflow-auto bg-[var(--color-bg)] p-3 font-mono text-[11px] leading-5 text-[var(--color-muted)]",
			children: [lines.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "text-[var(--color-subtle)]",
				children: "No log lines yet."
			}) : lines.map((line, i) => {
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: cn(/password|secret|token|bearer|api[_-]?key/i.test(line) && "text-[var(--color-critical)]"),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "mr-2 select-none text-[var(--color-subtle)]",
						children: String(i + 1).padStart(3, "0")
					}), line || " "]
				}, `${i}-${line.slice(0, 24)}`);
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { ref: endRef })]
		})]
	});
}
function NetworkPanel({ scan, loading }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "flex h-full flex-col rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)]",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
			className: "flex items-center justify-between border-b border-[var(--color-border)] px-4 py-3",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radar, { className: "h-4 w-4 text-[var(--color-scan)]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-sm font-medium",
					children: "Network · Nmap-style"
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "font-mono text-[10px] text-[var(--color-subtle)]",
				children: "self / loopback only"
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "flex-1 space-y-4 p-4",
			children: loading && !scan ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-[var(--color-muted)]",
				children: "Probing listeners and headers…"
			}) : !scan ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-[var(--color-muted)]",
				children: "Run a profile to capture network posture."
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-2 gap-2 sm:grid-cols-3",
					children: scan.ports.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: cn("rounded-[var(--radius-md)] border px-3 py-2", p.open ? "border-[var(--color-ok)]/30 bg-[var(--color-ok)]/5" : "border-[var(--color-border)] bg-[var(--color-elevated)]/40"),
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "font-mono text-xs text-[var(--color-fg)]",
								children: [":", p.port]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-[10px] text-[var(--color-muted)]",
								children: p.label
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: cn("mt-1 font-mono text-[10px] uppercase tracking-wider", p.open ? "text-[var(--color-ok)]" : "text-[var(--color-subtle)]"),
								children: p.open ? "open" : "closed"
							})
						]
					}, p.port))
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mb-2 flex items-center gap-2 text-[11px] uppercase tracking-wider text-[var(--color-subtle)]",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Network, { className: "h-3.5 w-3.5" }), "Security headers"]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-1.5",
					children: [scan.presentHeaders.map((h) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-2 font-mono text-[11px]",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[var(--color-muted)]",
							children: h
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[var(--color-ok)]",
							children: "present"
						})]
					}, h)), scan.missingHeaders.map((h) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-2 font-mono text-[11px]",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[var(--color-muted)]",
							children: h
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[var(--color-medium)]",
							children: "missing"
						})]
					}, h))]
				})] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] p-3 font-mono text-[10px] leading-relaxed text-[var(--color-muted)]",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
						"origin ",
						scan.origin,
						" · HTTP ",
						scan.status ?? "—"
					] }), scan.notes.map((n) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: n }, n))]
				})
			] })
		})]
	});
}
var DEFAULT_KIT = [
	"nmap",
	"tcpdump",
	"curl",
	"jq",
	"ripgrep",
	"ufw",
	"fail2ban",
	"lynis",
	"apparmor",
	"auditd"
];
function NobleHostPanel({ host, loading }) {
	const kit = host?.aptKit?.length ? host.aptKit : DEFAULT_KIT.map((pkg) => ({
		pkg,
		present: false
	}));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "flex h-full flex-col rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)]",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
			className: "flex items-center justify-between border-b border-[var(--color-border)] px-4 py-3",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(HardDrive, { className: "h-4 w-4 text-[var(--color-accent)]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-sm font-medium",
					children: "Ubuntu 24.04 Noble"
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: cn("rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider", host?.isNoble ? "border-[var(--color-ok)]/30 bg-[var(--color-ok)]/10 text-[var(--color-ok)]" : "border-[var(--color-medium)]/30 bg-[var(--color-medium)]/10 text-[var(--color-medium)]"),
				children: host?.isNoble ? "noble target" : "profile for noble"
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "flex-1 space-y-4 p-4",
			children: loading && !host ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-[var(--color-muted)]",
				children: "Reading host identity…"
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 gap-2 sm:grid-cols-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-[10px] uppercase tracking-wider text-[var(--color-subtle)]",
								children: "OS"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "mt-0.5 text-sm text-[var(--color-fg)]",
								children: host?.prettyName || "Ubuntu 24.04 LTS (profile)"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "font-mono text-[11px] text-[var(--color-muted)]",
								children: [
									host?.codename || "noble",
									" · ",
									host?.versionId || "24.04"
								]
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-[10px] uppercase tracking-wider text-[var(--color-subtle)]",
								children: "Kernel"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "mt-0.5 font-mono text-[11px] leading-snug text-[var(--color-muted)]",
								children: host?.kernel || "—"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "font-mono text-[11px] text-[var(--color-subtle)]",
								children: host?.arch || "—"
							})
						]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mb-2 flex items-center gap-2 text-[11px] uppercase tracking-wider text-[var(--color-subtle)]",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Package, { className: "h-3.5 w-3.5" }), "Noble toolkit presence"]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex flex-wrap gap-1.5",
					children: kit.map((k) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: cn("rounded-[var(--radius-sm)] border px-2 py-0.5 font-mono text-[10px]", k.present ? "border-[var(--color-ok)]/30 bg-[var(--color-ok)]/10 text-[var(--color-ok)]" : "border-[var(--color-border)] bg-[var(--color-elevated)] text-[var(--color-subtle)]"),
						children: k.pkg
					}, k.pkg))
				})] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] p-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mb-2 flex items-center gap-2 text-[11px] uppercase tracking-wider text-[var(--color-subtle)]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "h-3.5 w-3.5" }), "Host install (Noble)"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("pre", {
							className: "overflow-x-auto whitespace-pre-wrap font-mono text-[10px] leading-relaxed text-[var(--color-muted)] scrollbar-thin",
							children: `sudo apt-get update && sudo DEBIAN_FRONTEND=noninteractive \\
  apt-get install -y --no-install-recommends \\
  nmap tcpdump iproute2 curl jq ripgrep netcat-openbsd \\
  ufw fail2ban lynis auditd unattended-upgrades`
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "mt-2 text-[11px] text-[var(--color-subtle)]",
							children: [
								"Full kit + sysctl + UFW playbook: skill",
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-mono text-[var(--color-accent)]",
									children: "security-profile"
								}),
								" →",
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-mono",
									children: "references/ubuntu-24-noble.md"
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-1 font-mono text-[10px] text-[var(--color-muted)]",
							children: "scripts/ubuntu-noble-security-profile.sh"
						})
					]
				}),
				host?.notes?.length ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
					className: "space-y-1 font-mono text-[10px] text-[var(--color-muted)]",
					children: host.notes.map((n) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: ["· ", n] }, n))
				}) : null
			] })
		})]
	});
}
function ScoreHero({ score, grade, openCritical, openHigh, agentsDone, agentsTotal, running }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "relative overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 sm:p-6",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "pointer-events-none absolute inset-0 grid-scan opacity-40" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-[var(--color-subtle)]",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shield, { className: "h-3.5 w-3.5 text-[var(--color-accent)]" }), "Hyper-advanced security profile"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "max-w-xl text-2xl font-semibold tracking-tight text-[var(--color-fg)] sm:text-3xl",
						children: "Breadth and depth across ten parallel agents"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "max-w-lg text-sm leading-relaxed text-[var(--color-muted)]",
						children: "Network self-recon, nmap-style port map, secret sweep, OWASP-mapped avenues, and live log tail — authorized for this app only. Agents implement the profile; you own the residual risk."
					})
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-stretch gap-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-[100px] rounded-[var(--radius-lg)] border border-[var(--color-border-strong)] bg-[var(--color-bg)] px-4 py-3 text-center",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "text-[10px] uppercase tracking-wider text-[var(--color-subtle)]",
							children: "Grade"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: cn("mt-1 font-mono text-4xl font-semibold tabular", grade === "A" || grade === "B" ? "text-[var(--color-ok)]" : grade === "C" ? "text-[var(--color-medium)]" : "text-[var(--color-high)]"),
							children: running ? "—" : grade
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-[100px] rounded-[var(--radius-lg)] border border-[var(--color-border-strong)] bg-[var(--color-bg)] px-4 py-3 text-center",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "text-[10px] uppercase tracking-wider text-[var(--color-subtle)]",
							children: "Score"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mt-1 font-mono text-4xl font-semibold tabular text-[var(--color-fg)]",
							children: running ? "…" : score
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "hidden min-w-[120px] flex-col justify-center gap-1 rounded-[var(--radius-lg)] border border-[var(--color-border-strong)] bg-[var(--color-bg)] px-4 py-3 sm:flex",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "font-mono text-[11px] text-[var(--color-muted)]",
								children: ["agents ", /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-[var(--color-fg)] tabular",
									children: [
										agentsDone,
										"/",
										agentsTotal
									]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "font-mono text-[11px] text-[var(--color-muted)]",
								children: ["crit ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[var(--color-critical)] tabular",
									children: openCritical
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "font-mono text-[11px] text-[var(--color-muted)]",
								children: ["high ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[var(--color-high)] tabular",
									children: openHigh
								})]
							})
						]
					})
				]
			})]
		})]
	});
}
var TOOLS = [
	{
		name: "Self-nmap / port probe",
		use: "Loopback listeners · :8080 focus"
	},
	{
		name: "curl header probe",
		use: "CSP, XCTO, frame, HSTS, cookies"
	},
	{
		name: "ss / netstat",
		use: "Process-bound sockets"
	},
	{
		name: "Secret regex sweep",
		use: "src/ · no external targets"
	},
	{
		name: "Catch the Tail",
		use: "Live log redaction watch"
	},
	{
		name: "OWASP fusion",
		use: "A01–A10 + ASVS extras"
	},
	{
		name: "npm audit path",
		use: "Supply-chain avenue SUPP"
	},
	{
		name: "Ten-agent swarm",
		use: "Parallel breadth → depth"
	}
];
function ToolsPanel() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)]",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "flex items-center gap-2 border-b border-[var(--color-border)] px-4 py-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Terminal, { className: "h-4 w-4 text-[var(--color-muted)]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-sm font-medium",
					children: "Tooling arsenal"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
				className: "divide-y divide-[var(--color-border)]",
				children: TOOLS.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
					className: "flex items-start justify-between gap-3 px-4 py-2.5",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "text-sm text-[var(--color-fg)]",
						children: t.name
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "text-[11px] text-[var(--color-muted)]",
						children: t.use
					})] })
				}, t.name))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "border-t border-[var(--color-border)] px-4 py-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mb-2 flex items-center gap-2 text-[11px] uppercase tracking-wider text-[var(--color-subtle)]",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Boxes, { className: "h-3.5 w-3.5" }), "Agent roster"]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex flex-wrap gap-1.5",
					children: AVENUES.map((a) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-bg)] px-2 py-0.5 font-mono text-[10px] text-[var(--color-accent)]",
						children: a.code
					}, a.code))
				})]
			})
		]
	});
}
var buttonVariants = cva("inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[var(--radius-md)] text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-bg)] disabled:pointer-events-none disabled:opacity-50", {
	variants: {
		variant: {
			default: "bg-[var(--color-fg)] text-[var(--color-bg)] hover:opacity-90",
			secondary: "bg-[var(--color-elevated)] text-[var(--color-fg)] border border-[var(--color-border-strong)] hover:bg-[var(--color-panel)]",
			ghost: "text-[var(--color-muted)] hover:text-[var(--color-fg)] hover:bg-[var(--color-elevated)]",
			accent: "bg-[var(--color-accent)] text-[var(--color-bg)] hover:opacity-90",
			danger: "bg-[var(--color-critical)]/15 text-[var(--color-critical)] border border-[var(--color-critical)]/30 hover:bg-[var(--color-critical)]/25"
		},
		size: {
			default: "h-10 px-4 py-2",
			sm: "h-8 rounded-[var(--radius-sm)] px-3 text-xs",
			lg: "h-11 px-6",
			icon: "h-9 w-9"
		}
	},
	defaultVariants: {
		variant: "default",
		size: "default"
	}
});
var Button = import_react.forwardRef(({ className, variant, size, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
	className: cn(buttonVariants({
		variant,
		size,
		className
	})),
	ref,
	...props
}));
Button.displayName = "Button";
var createSsrRpc = (functionId) => {
	const url = "/_serverFn/" + functionId;
	const serverFnMeta = { id: functionId };
	const fn = async (...args) => {
		return (await getServerFnById(functionId, { origin: "server" }))(...args);
	};
	return Object.assign(fn, {
		url,
		serverFnMeta,
		[TSS_SERVER_FUNCTION]: true
	});
};
var getTail = createServerFn({ method: "GET" }).handler(createSsrRpc("01a0f27a387699e79ddc611486a3b76a4e1ca2c14a0a89123cc1a8e1aeac0199"));
createServerFn({ method: "GET" }).handler(createSsrRpc("d9c9f96987f21cc470e3423496c2deeddc0c4247db09c62661e59dc03ab6e6e1"));
var getNobleHost = createServerFn({ method: "GET" }).handler(createSsrRpc("7624b44e1ebc637f5e54d12c1cbce177301d62a69b3e3fa0f302f0c6d935d887"));
var runFullProfile = createServerFn({ method: "POST" }).handler(createSsrRpc("1bb9ab3b34a5acb8763118ca044c82bafe3f2b2a67cad99683dc7ccbb71aaf25"));
function idleStates() {
	return AVENUES.map((a) => ({
		code: a.code,
		status: "idle",
		progress: 0,
		findingCount: 0
	}));
}
function SecurityConsole() {
	const [agents, setAgents] = (0, import_react.useState)(idleStates);
	const [findings, setFindings] = (0, import_react.useState)([]);
	const [network, setNetwork] = (0, import_react.useState)(null);
	const [host, setHost] = (0, import_react.useState)(null);
	const [logLines, setLogLines] = (0, import_react.useState)([]);
	const [logLeak, setLogLeak] = (0, import_react.useState)(false);
	const [running, setRunning] = (0, import_react.useState)(false);
	const [activeCode, setActiveCode] = (0, import_react.useState)(null);
	const [sevFilter, setSevFilter] = (0, import_react.useState)("all");
	const [liveTail, setLiveTail] = (0, import_react.useState)(true);
	const [lastRun, setLastRun] = (0, import_react.useState)(null);
	const [error, setError] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		getNobleHost().then(setHost).catch(() => {});
		getTail().then((t) => {
			setLogLines(t.lines);
			setLogLeak(t.logLeak);
		}).catch(() => {});
	}, []);
	(0, import_react.useEffect)(() => {
		if (!liveTail) return;
		const id = window.setInterval(() => {
			getTail().then((t) => {
				setLogLines(t.lines);
				setLogLeak(t.logLeak);
			}).catch(() => {});
		}, 4e3);
		return () => window.clearInterval(id);
	}, [liveTail]);
	const animateAgents = (0, import_react.useCallback)(async (snapshot) => {
		setAgents(AVENUES.map((a) => ({
			code: a.code,
			status: "queued",
			progress: 5,
			findingCount: 0
		})));
		await new Promise((r) => setTimeout(r, 120));
		setAgents(AVENUES.map((a) => ({
			code: a.code,
			status: "running",
			progress: 15 + Math.floor(Math.random() * 20),
			findingCount: 0
		})));
		const order = [...AVENUES].sort(() => Math.random() - .5);
		for (let i = 0; i < order.length; i++) {
			await new Promise((r) => setTimeout(r, 90 + Math.random() * 120));
			const code = order[i].code;
			const result = snapshot.agentResults.find((x) => x.code === code);
			setAgents((prev) => prev.map((s) => s.code === code ? {
				code,
				status: "done",
				progress: 100,
				findingCount: result?.findings.length ?? 0,
				summary: result?.summary
			} : s.status === "done" ? s : {
				...s,
				status: "running",
				progress: Math.min(90, s.progress + 12)
			}));
		}
		setFindings(snapshot.agentResults.flatMap((r) => r.findings));
		setNetwork(snapshot.network);
		setHost(snapshot.host);
		setLogLines(snapshot.logLines);
		setLogLeak(snapshot.logLeak);
		setLastRun(snapshot.ranAt);
	}, []);
	const onRun = (0, import_react.useCallback)(async () => {
		if (running) return;
		setRunning(true);
		setError(null);
		setFindings([]);
		setActiveCode(null);
		try {
			const snapshot = await runFullProfile();
			await animateAgents(snapshot);
		} catch (e) {
			setError(e instanceof Error ? e.message : "Profile run failed");
			setAgents((prev) => prev.map((s) => ({
				...s,
				status: "error",
				progress: s.progress
			})));
		} finally {
			setRunning(false);
		}
	}, [animateAgents, running]);
	const score = (0, import_react.useMemo)(() => scoreProfile(findings), [findings]);
	const agentsDone = agents.filter((a) => a.status === "done").length;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "min-h-dvh",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mx-auto max-w-[1400px] space-y-5 px-4 py-5 sm:px-6 sm:py-8",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
					className: "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--color-subtle)]",
						children: "Grok Build · security-profile skill"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-1 text-sm text-[var(--color-muted)]",
						children: "Ubuntu 24.04 Noble host pack · ten parallel agents · nmap · catch the tail"
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							type: "button",
							variant: "secondary",
							size: "sm",
							onClick: () => setLiveTail((v) => !v),
							"aria-pressed": liveTail,
							children: [
								liveTail ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Square, { className: "h-3.5 w-3.5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "h-3.5 w-3.5" }),
								"Tail ",
								liveTail ? "on" : "off"
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							type: "button",
							variant: "accent",
							size: "sm",
							disabled: running,
							onClick: onRun,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "h-3.5 w-3.5" }), running ? "Scoping…" : "Run 10 agents"]
						})]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScoreHero, {
					score: score.score,
					grade: score.grade,
					openCritical: score.openCritical,
					openHigh: score.openHigh,
					agentsDone,
					agentsTotal: AVENUES.length,
					running
				}),
				error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "rounded-[var(--radius-md)] border border-[var(--color-critical)]/40 bg-[var(--color-critical)]/10 px-4 py-3 text-sm text-[var(--color-critical)]",
					children: error
				}) : null,
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "space-y-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-end justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-sm font-medium text-[var(--color-fg)]",
							children: "Parallel agent swarm"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[12px] text-[var(--color-muted)]",
							children: "SURF · AUTH · INJT · SECR · SUPP · NETW · DATA · CLNT · SERV · TAIL — breadth then depth"
						})] }), lastRun ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "font-mono text-[10px] text-[var(--color-subtle)]",
							children: ["last run ", new Date(lastRun).toLocaleTimeString()]
						}) : null]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AgentGrid, {
						states: agents,
						activeCode,
						onSelect: setActiveCode
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 gap-4 lg:grid-cols-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NobleHostPanel, { host }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NetworkPanel, {
							scan: network,
							loading: running
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogTail, {
							lines: logLines,
							logLeak,
							live: liveTail
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "space-y-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-sm font-medium",
							children: "Finding ledger"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap gap-1.5",
							children: [[
								"all",
								"critical",
								"high",
								"medium",
								"low",
								"info"
							].map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setSevFilter(s),
								className: sevFilter === s ? "rounded-full border border-[var(--color-accent)]/40 bg-[var(--color-accent)]/10 px-2.5 py-1 text-[11px] text-[var(--color-accent)]" : "rounded-full border border-[var(--color-border)] px-2.5 py-1 text-[11px] text-[var(--color-muted)] hover:text-[var(--color-fg)]",
								children: s
							}, s)), activeCode ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => setActiveCode(null),
								className: "rounded-full border border-[var(--color-border-strong)] px-2.5 py-1 font-mono text-[11px] text-[var(--color-fg)]",
								children: ["clear ", activeCode]
							}) : null]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FindingsTable, {
						findings,
						filterAvenue: activeCode,
						filterSev: sevFilter
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 gap-4 lg:grid-cols-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ToolsPanel, {}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-sm font-medium",
							children: "Noble residual guidance"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ol", {
							className: "mt-3 list-decimal space-y-2 pl-4 text-sm leading-relaxed text-[var(--color-muted)]",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
									"On the Ubuntu 24.04 host, install the toolkit from the Noble panel and enable",
									" ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono text-[var(--color-fg)]",
										children: "unattended-upgrades"
									}),
									"."
								] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
									"Run",
									" ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono text-[var(--color-fg)]",
										children: "bash scripts/ubuntu-noble-security-profile.sh"
									}),
									" ",
									"after UFW defaults (deny in / allow out) and SSH key-only auth."
								] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
									"Keep nmap / masscan / tcpdump pointed at",
									" ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono text-[var(--color-fg)]",
										children: "owned"
									}),
									" hosts only — this console refuses arbitrary external targets."
								] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
									"Agents implement via skill",
									" ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono text-[var(--color-accent)]",
										children: "security-profile"
									}),
									" — ten parallel scopes, then fuse and remediate Critical/High."
								] })
							]
						})]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("footer", {
					className: "border-t border-[var(--color-border)] pb-8 pt-4 font-mono text-[10px] text-[var(--color-subtle)]",
					children: "Authorization boundary enforced · app-under-build + owned Noble hosts · no external offensive scanning"
				})
			]
		})
	});
}
//#endregion
export { SecurityConsole as component };
