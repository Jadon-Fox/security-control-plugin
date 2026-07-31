# security-control

Grok Build **security** plugin for authorized host/app self-recon on Ubuntu 24.04 Noble.

## Skills

| Skill | Role |
| --- | --- |
| **security-profile** | Noble host pack + 10 parallel avenues (SURF…TAIL). Owned/loopback only. |

## Not in this plugin

- GitHub MCP (use **grok.com** GitHub connector)
- Training orchestrator / ONE_PRODUCT / LoRA
- Offensive scanning of third-party hosts

## Install (local path)

```bash
grok plugin install /absolute/path/to/security-control-plugin --trust
```

Or set `skills.paths` / plugins path to this tree and enable `security-control`.

## Install (marketplace, after catalog merge)

```bash
grok plugin install security-control --trust
```

## Related

Security Command Center UI: https://github.com/Jadon-Fox/tundra-giant-crystal-storm

## License

MIT — see [LICENSE](./LICENSE).
