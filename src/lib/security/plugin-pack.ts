/** Marketplace-ready security-control plugin scaffold */

export type PluginPack = {
  name: string;
  description: string;
  files: { path: string; content: string }[];
  marketplaceEntry: Record<string, unknown>;
  installCommands: string[];
};

export function buildSecurityControlPluginPack(opts?: {
  repoUrl?: string;
  sha?: string;
  author?: string;
}): PluginPack {
  const name = "security-control";
  const repoUrl =
    opts?.repoUrl ?? "https://github.com/Jadon-Fox/security-control-plugin.git";
  const sha =
    opts?.sha ?? "f45935761ba4535825f6e6aeb11f965ff51ab02b";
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

  const skillGithub = `---
name: github-control
description: >
  GitHub control for Security Command Center and security review PRs:
  PR/body templates, tip SHA packaging. Uses GitHub MCP with least-privilege PAT.
metadata:
  short-description: "GitHub MCP · security PR templates"
---

# GitHub control (security)

Use official GitHub MCP for PRs/files. Defaults: Jadon-Fox/tundra-giant-crystal-storm.
Not for training_orchestrator LoRA product locks.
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
      version: "0.2.0",
      description:
        "Authorized Ubuntu 24.04 Noble security profile (10 parallel agents) and GitHub MCP for Grok Build. Self-recon only.",
      author: { name: author, url: "https://github.com/Jadon-Fox" },
      homepage: "https://github.com/Jadon-Fox/security-control-plugin",
      license: "MIT",
      keywords: ["security", "security-profile", "noble", "ufw", "nmap", "github", "mcp"],
    },
    null,
    2,
  );

  const readme = `# security-control

Grok Build **security** plugin: security-profile skill + GitHub MCP.

## Not included
Training orchestrator / ONE_PRODUCT / LoRA locks.

## Credentials

| Env | Purpose | Scope |
| --- | --- | --- |
| \`GITHUB_PERSONAL_ACCESS_TOKEN\` | GitHub MCP | contents + PRs (least privilege) |

## Network
- \`api.github.com\` via MCP only

## Install (local)

\`\`\`toml
[plugins]
paths = ["/absolute/path/to/security-control-plugin"]
\`\`\`

## Marketplace pin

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
      "Authorized Ubuntu 24.04 Noble security profile (10 parallel agents) and GitHub MCP for Grok Build. Self-recon only.",
    category: "security",
    source: {
      source: "url",
      url: repoUrl,
      sha,
    },
    homepage: "https://github.com/Jadon-Fox/security-control-plugin",
    keywords: ["security", "security-profile", "noble", "ufw", "nmap", "github", "mcp"],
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
      "grok mcp doctor",
    ],
  };
}

/** @deprecated use buildSecurityControlPluginPack */
export const buildOrchControlPluginPack = buildSecurityControlPluginPack;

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
