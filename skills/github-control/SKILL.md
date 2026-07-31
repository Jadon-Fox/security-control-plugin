---
name: github-control
description: >
  GitHub control for Security Command Center and orch second-look reviews:
  PR/body templates, honesty-gate comments, tip SHA packaging. Uses GitHub MCP
  with least-privilege PAT. Triggers: GitHub PR, second-look, review tip, MCP GitHub.
metadata:
  short-description: "GitHub MCP · PR second-look · honesty comments"
---

# GitHub control

## Auth

| Env | Scope (least privilege) |
| --- | --- |
| `GITHUB_PERSONAL_ACCESS_TOKEN` | `repo` (or fine-grained: contents + PRs on target repos only) |

Never log the token. Never commit it. Never expand to `admin:org` unless required.

## Primary SCC repo defaults

| Field | Value |
| --- | --- |
| Owner/repo | `Jadon-Fox/tundra-giant-crystal-storm` |
| Default branch | `main` |
| Related orch | `Jadon-Fox/training_orchestrator` |

## MCP tools (preferred)

Use official GitHub MCP (`@modelcontextprotocol/server-github` or github/github-mcp-server):

- PR read/diff/files/check_runs
- create_pull_request / review write
- push_files only when user authorized a patch

## Second-look body (ONE_PRODUCT)

When reviewing product LoRA lock tips, include:

1. Honesty gate status (GREEN/RED) for `test_one_product_lock`, B1, B3  
2. P1 parse-order residual if F6b imply is after lock  
3. Binary marker status (rebuild required)  
4. Verdict: conditional APPROVE vs forever-hard  

## Security boundary

- Do not open public PRs that dump secrets or private host audit dumps without consent.
- Prefer feature branches + PR over force-push to `main`.
