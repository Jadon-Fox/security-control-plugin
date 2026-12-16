import { Button } from "@/components/ui/button";
import { downloadText, exportJson, exportMarkdown, exportSarif } from "@/lib/security/view";
import type { ReportView } from "@/server/scan";
import { FileCode2, FileJson, FileText } from "lucide-react";

export function ExportBar({ view }: { view: ReportView }) {
  const ready = view.scan?.status === "done" && view.scan.report !== null;
  const stamp = (view.scan?.startedAt ?? new Date().toISOString()).replace(/[:.]/g, "-").slice(0, 19);
  return (
    <div className="flex flex-wrap gap-2">
      <Button size="sm" variant="secondary" disabled={!ready} onClick={() => downloadText(`scc-${stamp}.json`, exportJson(view))}>
        <FileJson className="h-3.5 w-3.5" /> JSON
      </Button>
      <Button size="sm" variant="secondary" disabled={!ready} onClick={() => downloadText(`scc-${stamp}.sarif`, exportSarif(view))}>
        <FileCode2 className="h-3.5 w-3.5" /> SARIF 2.1.0
      </Button>
      <Button size="sm" variant="secondary" disabled={!ready} onClick={() => downloadText(`scc-${stamp}.md`, exportMarkdown(view), "text/markdown")}>
        <FileText className="h-3.5 w-3.5" /> Markdown
      </Button>
    </div>
  );
}
