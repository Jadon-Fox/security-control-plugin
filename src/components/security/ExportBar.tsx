import { Button } from "@/components/ui/button";
import {
  downloadText,
  exportFindingsJson,
  exportFindingsSarif,
  exportMarkdownReport,
} from "@/lib/security/export";
import type { Finding } from "@/lib/security/avenues";
import { Download, FileCode2, FileJson, FileText } from "lucide-react";

type Props = {
  findings: Finding[];
  disabled?: boolean;
};

export function ExportBar({ findings, disabled }: Props) {
  const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        type="button"
        size="sm"
        variant="secondary"
        disabled={disabled || findings.length === 0}
        onClick={() =>
          downloadText(
            `security-findings-${stamp}.json`,
            exportFindingsJson(findings, { product: "security-command-center" }),
          )
        }
      >
        <FileJson className="h-3.5 w-3.5" />
        JSON
      </Button>
      <Button
        type="button"
        size="sm"
        variant="secondary"
        disabled={disabled || findings.length === 0}
        onClick={() =>
          downloadText(`security-findings-${stamp}.sarif.json`, exportFindingsSarif(findings))
        }
      >
        <FileCode2 className="h-3.5 w-3.5" />
        SARIF
      </Button>
      <Button
        type="button"
        size="sm"
        variant="secondary"
        disabled={disabled || findings.length === 0}
        onClick={() =>
          downloadText(
            `security-report-${stamp}.md`,
            exportMarkdownReport(findings),
            "text/markdown",
          )
        }
      >
        <FileText className="h-3.5 w-3.5" />
        Markdown
      </Button>
      <span className="hidden items-center gap-1 font-mono text-[10px] text-[var(--color-subtle)] sm:inline-flex">
        <Download className="h-3 w-3" />
        exports · GitHub Code Scanning compatible SARIF
      </span>
    </div>
  );
}
