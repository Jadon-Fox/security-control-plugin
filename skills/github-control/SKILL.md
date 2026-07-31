---
name: github-control
description: >
  GitHub control for Security Command Center and security review PRs:
  PR/body templates, tip SHA packaging. Uses GitHub MCP with least-privilege PAT.
  Triggers: GitHub PR, security review tip, MCP GitHub, second-look security.
metadata:
  short-description: "GitHub MCP · security PR templates"
---

# GitHub control (security)

## Auth

| Env | Scope (least privilege) |
| --- | --- |
| `GITHUB_PERSONAL_ACCESS_TOKEN` | `repo` (or fine-grained: contents + PRs on target repos only) |

Never log the token. Never commit it.

## Defaults

| Field | Value |
| --- | --- |
| Owner/repo | `Jadon-Fox/tundra-giant-crystal-storm` |
| Default branch | `main` |
| Plugin source | `Jadon-Fox/security-control-plugin` |

## MCP tools (preferred)

- PR read/diff/files/check_runs
- create_pull_request / review write when user authorized
- push_files only when user authorized a patch

## Security review body checklist

1. Scope: owned/loopback only  
2. Findings table with severity + evidence  
3. Secrets modes (no secret values in PR)  
4. Residual risk + next steps  

## Boundary

- Do not open public PRs that dump secrets or private host audit dumps without consent.
- Prefer feature branches + PR over force-push to `main`.
- This skill is **not** for training_orchestrator LoRA / ONE_PRODUCT product locks.
