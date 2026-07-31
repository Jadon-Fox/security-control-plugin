# security-control

Grok Build **security** plugin: **security-profile** (Noble · 10 agents), plus ONE_PRODUCT honesty lock and GitHub MCP control.

## Install (local path)

```toml
# ~/.grok/config.toml
[plugins]
paths = ["/absolute/path/to/orch-control-plugin"]  # git clone; plugin name is security-control
```

```bash
export GITHUB_PERSONAL_ACCESS_TOKEN=ghp_…   # least privilege
grok inspect
grok mcp doctor github
```

## Install (marketplace, after catalog merge)

```bash
grok plugin install security-control --trust
```

## Credentials

| Env | Purpose | Scope |
| --- | --- | --- |
| `GITHUB_PERSONAL_ACCESS_TOKEN` | GitHub MCP tools | repo contents + pull requests on target repos only |

## Network endpoints

- `api.github.com` (GitHub REST via MCP)
- `registry.npmjs.org` (npx package resolve for `@modelcontextprotocol/server-github`)

No other outbound endpoints are required by this plugin.

## What this is / is not

| Is | Is not |
| --- | --- |
| Skills + MCP wiring for Grok Build | The full Security Command Center React app |
| Defensive / authorized security profile guidance | Offensive scanning of third-party hosts |
| ONE_PRODUCT honesty policy for orch | CUDA training binaries |

SCC app lives at: https://github.com/Jadon-Fox/tundra-giant-crystal-storm  
Orch product lock lives at: https://github.com/Jadon-Fox/training_orchestrator  

## Security review notes

- No `curl | bash`, no binary downloads, no reading `~/.ssh` / `.env`
- Skills enforce authorization boundaries (owned/loopback targets only)
- MCP limited to GitHub API via official server package

## License

MIT — see [LICENSE](./LICENSE).
