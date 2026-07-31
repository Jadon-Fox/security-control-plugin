# security-control

Grok Build **security** plugin for authorized host/app self-recon.

## Skills

| Skill | Role |
| --- | --- |
| **security-profile** | Ubuntu 24.04 Noble pack + 10 parallel avenues (SURF…TAIL). Owned/loopback only. |
| **github-control** | Least-privilege GitHub MCP templates for security review PRs. |

## Not in this plugin

- Training orchestrator / ONE_PRODUCT / LoRA locks — **out of scope** (lives in `training_orchestrator` if at all)
- Offensive scanning of third-party hosts

## Install (local path)

```toml
# ~/.grok/config.toml
[plugins]
paths = ["/absolute/path/to/security-control-plugin"]
```

```bash
export GITHUB_PERSONAL_ACCESS_TOKEN=ghp_…   # least privilege: contents + PRs
grok plugin install /absolute/path/to/security-control-plugin --trust
grok inspect
grok mcp doctor
```

## Install (marketplace, after catalog merge)

```bash
grok plugin install security-control --trust
```

## Credentials

| Env | Purpose | Scope |
| --- | --- | --- |
| `GITHUB_PERSONAL_ACCESS_TOKEN` | GitHub MCP | repo contents + pull requests on target repos only |

## Network

- `api.github.com`
- `registry.npmjs.org` (npx for `@modelcontextprotocol/server-github`)

No curl|bash, no secret exfil, no reading `~/.ssh` / `.env`.

## Related app

Security Command Center UI: https://github.com/Jadon-Fox/tundra-giant-crystal-storm

## License

MIT — see [LICENSE](./LICENSE).
