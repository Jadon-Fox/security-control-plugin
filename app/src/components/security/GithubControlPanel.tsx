import { useState } from "react";
import { Button } from "@/components/ui/button";
import { copyText } from "@/lib/security/export";
import { Check, Copy, Github } from "lucide-react";

const REVIEW_BODY = `## Second-look: ONE_PRODUCT multi-site LoRA lock

**Tip:** \`b1c6032\` on \`feat/orch-product-lora-review-20260729\`

### Verdict
Conditional APPROVE for design/lock snap. Source + runners + honesty gates GREEN.
**Not forever-hard** until P1 parse-order fix + rebuilt binary markers.

### Honesty
- \`test_one_product_lock.sh\` GREEN
- \`test_board_emits_lora_train_b_field.sh\` GREEN
- \`test_lora_b_sites_contract.sh\` GREEN (5 B sites)

### P1 (block forever seal)
F6b \`--lora_save\` / \`--lora_load\` implies \`product_lora\` **after** ONE_PRODUCT lock.
Re-apply lock at end of \`parse_cli\`.

### Residual
- Nested flock env asymmetry (F4/F6b vs multisite)
- No product binary on tip (marker checks N/A)
- Board hardcodes A+B claims — correct only when lock is end-of-parse

### Recommended
1. P1 fix
2. Rebuild + re-run honesty + smoke
3. Optional: strengthen F6b nested exports
`;

export function GithubControlPanel() {
  const [owner, setOwner] = useState("Jadon-Fox");
  const [repo, setRepo] = useState("tundra-giant-crystal-storm");
  const [branch, setBranch] = useState("main");
  const [tip, setTip] = useState("653c8a8");
  const [copied, setCopied] = useState(false);

  const tipUrl = `https://github.com/${owner}/${repo}/tree/${branch}`;
  const compareUrl = `https://github.com/${owner}/${repo}/compare/${branch}?expand=1`;

  return (
    <div className="space-y-4">
      <div className="relative overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 sm:p-6">
        <div className="pointer-events-none absolute inset-0 grid-scan opacity-30" />
        <div className="relative space-y-2">
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--color-subtle)]">
            <Github className="h-3.5 w-3.5 text-[var(--color-accent)]" />
            GitHub control surface
          </div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Review tips, PR bodies, MCP wiring
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[var(--color-muted)]">
            Templates for second-look reviews and honesty-gate commentary. Wire live GitHub MCP via
            the Plugin pack surface (
            <span className="font-mono text-[var(--color-fg)]">GITHUB_PERSONAL_ACCESS_TOKEN</span>
            ). Primary SCC repo defaults to{" "}
            <span className="font-mono text-[var(--color-fg)]">Jadon-Fox/tundra-giant-crystal-storm</span>.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Owner" value={owner} onChange={setOwner} />
        <Field label="Repo" value={repo} onChange={setRepo} />
        <Field label="Branch" value={branch} onChange={setBranch} />
        <Field label="Tip SHA" value={tip} onChange={setTip} />
      </div>

      <div className="flex flex-wrap gap-2">
        <a
          href={tipUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-8 items-center rounded-[var(--radius-sm)] border border-[var(--color-border-strong)] bg-[var(--color-elevated)] px-3 text-xs text-[var(--color-fg)] hover:bg-[var(--color-panel)]"
        >
          Open branch tip
        </a>
        <a
          href={compareUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-8 items-center rounded-[var(--radius-sm)] border border-[var(--color-border-strong)] bg-[var(--color-elevated)] px-3 text-xs text-[var(--color-fg)] hover:bg-[var(--color-panel)]"
        >
          Open compare / PR draft
        </a>
        <Button
          type="button"
          size="sm"
          variant="accent"
          onClick={async () => {
            if (await copyText(REVIEW_BODY)) {
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1600);
            }
          }}
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? "Review body copied" : "Copy second-look PR body"}
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
          <h2 className="text-sm font-medium">MCP tool map</h2>
          <ul className="mt-3 space-y-2 text-sm text-[var(--color-muted)]">
            <li>
              <span className="font-mono text-[var(--color-accent)]">pull_request_read</span> — get /
              get_diff / get_files / get_check_runs
            </li>
            <li>
              <span className="font-mono text-[var(--color-accent)]">create_pull_request</span> — open
              review PR from tip branch
            </li>
            <li>
              <span className="font-mono text-[var(--color-accent)]">pull_request_review_write</span> —
              COMMENT / REQUEST_CHANGES with honesty gates
            </li>
            <li>
              <span className="font-mono text-[var(--color-accent)]">push_files</span> — land P1 patch
              commit when authorized
            </li>
          </ul>
        </div>
        <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
          <h2 className="text-sm font-medium">Honesty verify commands</h2>
          <pre className="mt-3 overflow-auto rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] p-3 font-mono text-[11px] leading-relaxed text-[var(--color-muted)] scrollbar-thin">{`gh auth status
git -C /home/jfox/tundra-giant-crystal-storm rev-parse HEAD
git -C /home/jfox/tundra-giant-crystal-storm status -sb
gh api repos/Jadon-Fox/tundra-giant-crystal-storm/commits/main --jq '.sha[0:7]+" "+.commit.message'

# ONE_PRODUCT (training_orchestrator, when in scope):
# ROOT=/path/to/training_orchestrator
# bash $ROOT/scripts/test_one_product_lock.sh
`}</pre>
          <p className="mt-2 text-[12px] text-[var(--color-subtle)]">
            Tip reference: <span className="font-mono text-[var(--color-fg)]">{tip}</span>
          </p>
        </div>
      </div>

      <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
        <h2 className="text-sm font-medium">Second-look body preview</h2>
        <pre className="mt-3 max-h-72 overflow-auto whitespace-pre-wrap rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] p-3 font-mono text-[11px] leading-relaxed text-[var(--color-muted)] scrollbar-thin">
          {REVIEW_BODY}
        </pre>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-[11px] uppercase tracking-wider text-[var(--color-subtle)]">{label}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-11 w-full rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-bg)] px-3 font-mono text-sm text-[var(--color-fg)] outline-none focus:ring-2 focus:ring-[var(--color-accent)]/40"
      />
    </label>
  );
}
