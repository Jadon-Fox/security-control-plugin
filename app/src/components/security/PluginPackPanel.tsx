import { useMemo, useState } from "react";
import { buildSecurityControlPluginPack, packAsTextArchive } from "@/lib/security/plugin-pack";
import { Button } from "@/components/ui/button";
import { copyText, downloadText } from "@/lib/security/export";
import { Check, Copy, Download, Package } from "lucide-react";

export function PluginPackPanel() {
  const [repoUrl, setRepoUrl] = useState("https://github.com/Jadon-Fox/security-control-plugin.git");
  const [sha, setSha] = useState("f45935761ba4535825f6e6aeb11f965ff51ab02b");
  const [copied, setCopied] = useState<string | null>(null);

  const pack = useMemo(
    () => buildSecurityControlPluginPack({ repoUrl, sha }),
    [repoUrl, sha],
  );

  const archive = useMemo(() => packAsTextArchive(pack), [pack]);

  const flash = (key: string) => {
    setCopied(key);
    window.setTimeout(() => setCopied(null), 1600);
  };

  return (
    <div className="space-y-4">
      <div className="relative overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 sm:p-6">
        <div className="pointer-events-none absolute inset-0 grid-scan opacity-30" />
        <div className="relative space-y-2">
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--color-subtle)]">
            <Package className="h-3.5 w-3.5 text-[var(--color-accent)]" />
            xAI Plugin Marketplace packager
          </div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Ship security-control as a Grok Build security plugin
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[var(--color-muted)]">
            Bundles skills (security-profile, github-control) — security only, no orch/LoRA,{" "}
            <span className="font-mono text-[var(--color-fg)]">.mcp.json</span> for GitHub MCP, and a
            marketplace.json entry with SHA pin. Open a PR to{" "}
            <span className="font-mono text-[var(--color-fg)]">xai-org/plugin-marketplace</span>.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="block space-y-1.5">
          <span className="text-[11px] uppercase tracking-wider text-[var(--color-subtle)]">
            Remote repo URL
          </span>
          <input
            value={repoUrl}
            onChange={(e) => setRepoUrl(e.target.value)}
            className="h-11 w-full rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-bg)] px-3 font-mono text-sm text-[var(--color-fg)] outline-none focus:ring-2 focus:ring-[var(--color-accent)]/40"
          />
        </label>
        <label className="block space-y-1.5">
          <span className="text-[11px] uppercase tracking-wider text-[var(--color-subtle)]">
            Pin SHA (40 hex)
          </span>
          <input
            value={sha}
            onChange={(e) => setSha(e.target.value.trim())}
            className="h-11 w-full rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-bg)] px-3 font-mono text-sm text-[var(--color-fg)] outline-none focus:ring-2 focus:ring-[var(--color-accent)]/40"
          />
        </label>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          variant="accent"
          onClick={() => {
            downloadText(`${pack.name}-plugin-pack.txt`, archive, "text/plain");
          }}
        >
          <Download className="h-3.5 w-3.5" />
          Download pack archive
        </Button>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          onClick={async () => {
            if (await copyText(JSON.stringify(pack.marketplaceEntry, null, 2))) flash("entry");
          }}
        >
          {copied === "entry" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          Copy marketplace entry
        </Button>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          onClick={async () => {
            const mcp = pack.files.find((f) => f.path === ".mcp.json")?.content ?? "";
            if (await copyText(mcp)) flash("mcp");
          }}
        >
          {copied === "mcp" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          Copy .mcp.json
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
          <h2 className="text-sm font-medium">Files in pack</h2>
          <ul className="mt-3 space-y-1.5">
            {pack.files.map((f) => (
              <li
                key={f.path}
                className="flex items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-[var(--color-border)]/80 bg-[var(--color-bg)] px-2.5 py-2 font-mono text-[11px]"
              >
                <span className="truncate text-[var(--color-accent)]">{f.path}</span>
                <span className="shrink-0 text-[var(--color-subtle)] tabular">
                  {f.content.length} B
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
          <h2 className="text-sm font-medium">Install path</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-4 text-sm leading-relaxed text-[var(--color-muted)]">
            <li>Public repo with LICENSE + declared credentials/network endpoints</li>
            <li>Push release commit; set pin SHA above</li>
            <li>
              PR entry into{" "}
              <span className="font-mono text-[var(--color-fg)]">
                xai-org/plugin-marketplace
              </span>{" "}
              <span className="font-mono">.grok-plugin/marketplace.json</span>
            </li>
            <li>
              Run marketplace validators:{" "}
              <span className="font-mono text-[var(--color-fg)]">
                generate-plugin-index.py
              </span>{" "}
              +{" "}
              <span className="font-mono text-[var(--color-fg)]">validate-catalog.py</span>
            </li>
            <li>
              After merge:{" "}
              <span className="font-mono text-[var(--color-fg)]">
                grok plugin install security-control --trust
              </span>
            </li>
          </ol>
          <div className="mt-4 space-y-1.5">
            {pack.installCommands.map((c) => (
              <div
                key={c}
                className="rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 py-2 font-mono text-[11px] text-[var(--color-muted)]"
              >
                $ {c}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
