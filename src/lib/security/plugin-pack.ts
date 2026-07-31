/** Marketplace-ready plugin scaffold for Grok Build Plugin Marketplace */

export type PluginPack = {
  name: string;
  description: string;
  files: { path: string; content: string }[];
  marketplaceEntry: Record<string, unknown>;
  installCommands: string[];
};

export function buildOrchControlPluginPack(opts?: {
  repoUrl?: string;
  sha?: string;
  author?: string;
}): PluginPack {
  const name = "security-control";
  const repoUrl = opts?.repoUrl ?? "https://github.com/Jadon-Fox/orch-control-plugin.git";
  const sha = opts?.sha ?? "190a9ec4674c9f43a3dcdb752e3bd0194fad304f";
  const author = opts?.author ?? "Jadon Fox";

  const skillSecurity = `---
name: security-profile
description: >
  Hyper-advanced security profile: ten parallel agents (SURF…TAIL), Ubuntu 24.04
  Noble host pack, nmap self-recon, catch-the-tail log hygiene. Authorized targets only.
metadata:
  short-description: "10 agents · Noble · nmap/tail · AppSec"
---

# Security Profile

Authorized self-recon only. Spawn ten parallel agents, fuse findings, remediate Critical/High.
`;

  const skillOneProduct = `---
name: one-product-lock
description: >
  ONE_PRODUCT combined A+B LoRA lock: HARD_BLOCK product_lora without B, honesty
  gates, runner refuse ORCH_LORA_TRAIN_B=0, board one_combined_A_B. Triggers on
  product LoRA, multi-site, train B, honesty gate, F4/F6b.
metadata:
  short-description: "ONE_PRODUCT A+B forever · honesty gates"
---

# ONE_PRODUCT LoRA lock

Product path always trains A+B (AdaLomo all sites). Never dual A-only product.
Re-apply lock after F6b product_lora imply (parse-order P1).
`;

  const skillGithub = `---
name: github-control
description: >
  GitHub control surface for orch review tips, honesty-gate status comments,
  PR second-look packaging. Uses GitHub MCP + structured review templates.
metadata:
  short-description: "GitHub PR/review control for orch"
---

# GitHub control

Use official GitHub MCP for PRs/files. Domain tools: honesty gate status, tip SHA review body.
`;

  const mcpJson = JSON.stringify(
    {
      mcpServers: {
        github: {
          command: "npx",
          args: ["-y", "@modelcontextprotocol/server-github"],
          env: {
            GITHUB_PERSONAL_ACCESS_TOKEN: "${GITHUB_PERSONAL_ACCESS_TOKEN}",
          },
        },
      },
    },
    null,
    2,
  );

  const pluginJson = JSON.stringify(
    {
      name,
      version: "0.1.0",
      description:
        "Authorized security profile (Noble · 10 agents) + ONE_PRODUCT honesty gates + GitHub MCP for Grok Build",
      author,
      license: "MIT",
    },
    null,
    2,
  );

  const readme = `# security-control

Grok Build plugin: security profile skill, ONE_PRODUCT lock skill, GitHub MCP wiring.

## Credentials

| Env | Purpose | Scope |
| --- | --- | --- |
| \`GITHUB_PERSONAL_ACCESS_TOKEN\` | GitHub MCP | repo, pull_requests (least privilege) |

## Network

- \`api.github.com\` via MCP only
- No arbitrary shell / exfil

## Install (local)

\`\`\`bash
# ~/.grok/config.toml
[plugins]
paths = ["/absolute/path/to/orch-control-plugin"]
\`\`\`

## Marketplace

Remote pin after public release:

\`\`\`json
{
  "name": "security-control",
  "source": {
    "source": "url",
    "url": "${repoUrl}",
    "sha": "${sha}"
  }
}
\`\`\`
`;

  const marketplaceEntry = {
    name,
    description:
      "Authorized Ubuntu 24.04 Noble security profile (10 agents) + ONE_PRODUCT gates + GitHub MCP for Grok Build.",
    category: "development",
    source: {
      source: "url",
      url: repoUrl,
      sha,
    },
    homepage: repoUrl.replace(/\.git$/, ""),
    keywords: ["security", "security-profile", "noble", "one-product", "github", "mcp"],
    author,
  };

  return {
    name,
    description: marketplaceEntry.description as string,
    files: [
      { path: "plugin.json", content: pluginJson + "\n" },
      { path: ".mcp.json", content: mcpJson + "\n" },
      { path: "README.md", content: readme },
      { path: "skills/security-profile/SKILL.md", content: skillSecurity },
      { path: "skills/one-product-lock/SKILL.md", content: skillOneProduct },
      { path: "skills/github-control/SKILL.md", content: skillGithub },
      {
        path: "marketplace.entry.json",
        content: JSON.stringify(marketplaceEntry, null, 2) + "\n",
      },
    ],
    marketplaceEntry,
    installCommands: [
      "grok plugin install security-control --trust",
      "export GITHUB_PERSONAL_ACCESS_TOKEN=ghp_…",
      "grok inspect",
      "grok mcp doctor github",
    ],
  };
}

export function packAsTextArchive(pack: PluginPack): string {
  const parts: string[] = [
    `# ${pack.name} plugin pack`,
    `# ${pack.description}`,
    `# Generated ${new Date().toISOString()}`,
    "",
  ];
  for (const f of pack.files) {
    parts.push(`===== FILE: ${f.path} =====`, f.content, "");
  }
  parts.push("===== INSTALL =====", ...pack.installCommands.map((c) => `$ ${c}`), "");
  return parts.join("\n");
}
