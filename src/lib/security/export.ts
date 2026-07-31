import type { Finding } from "./avenues";
import { scoreProfile } from "./scan-engine";

export function exportFindingsJson(findings: Finding[], meta?: Record<string, unknown>) {
  const scored = scoreProfile(findings);
  return JSON.stringify(
    {
      schema: "security-profile-findings/v1",
      exportedAt: new Date().toISOString(),
      score: scored,
      findings,
      ...meta,
    },
    null,
    2,
  );
}

/** Minimal SARIF 2.1.0 for GitHub Code Scanning import */
export function exportFindingsSarif(findings: Finding[]) {
  const rules = new Map<string, { id: string; name: string; severity: string }>();
  for (const f of findings) {
    if (!rules.has(f.id)) {
      rules.set(f.id, {
        id: f.id,
        name: f.title,
        severity: f.severity === "critical" || f.severity === "high" ? "error" : "warning",
      });
    }
  }
  const sarif = {
    $schema: "https://json.schemastore.org/sarif-2.1.0.json",
    version: "2.1.0",
    runs: [
      {
        tool: {
          driver: {
            name: "security-profile",
            informationUri: "https://github.com/xai-org/plugin-marketplace",
            rules: [...rules.values()].map((r) => ({
              id: r.id,
              name: r.name,
              shortDescription: { text: r.name },
              defaultConfiguration: { level: r.severity },
            })),
          },
        },
        results: findings.map((f) => ({
          ruleId: f.id,
          level:
            f.severity === "critical" || f.severity === "high"
              ? "error"
              : f.severity === "medium"
                ? "warning"
                : "note",
          message: { text: `${f.title} — ${f.evidence}` },
          properties: {
            avenue: f.avenue,
            remediation: f.remediation,
            status: f.status,
          },
        })),
      },
    ],
  };
  return JSON.stringify(sarif, null, 2);
}

export function exportMarkdownReport(findings: Finding[], title = "Security Profile Report") {
  const scored = scoreProfile(findings);
  const lines: string[] = [
    `# ${title}`,
    "",
    `**Score:** ${scored.score} (${scored.grade}) · **Open critical:** ${scored.openCritical} · **Open high:** ${scored.openHigh}`,
    `**Exported:** ${new Date().toISOString()}`,
    "",
    "## Findings",
    "",
  ];
  for (const f of findings) {
    lines.push(
      `### ${f.id} · ${f.severity.toUpperCase()} · ${f.status}`,
      "",
      `**${f.title}**`,
      "",
      `- Avenue: \`${f.avenue}\``,
      `- Evidence: ${f.evidence}`,
      `- Remediation: ${f.remediation}`,
      "",
    );
  }
  return lines.join("\n");
}

export function downloadText(filename: string, content: string, mime = "application/json") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
