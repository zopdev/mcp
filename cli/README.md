# @zopdev/mcp

Connect your AI tools to the [ZopDev MCP server](https://zop.dev/learn/mcp-server) in one command.

```bash
npx @zopdev/mcp add
```

It finds the AI tools installed on your computer, adds the ZopDev server (`https://api.zop.dev/mcp-server`,
named `zopdev`) to each one, and starts each tool's own sign-in. You approve access on the ZopDev consent
screen in your browser. No token to copy.

## Commands

| Command | What it does |
|---|---|
| `npx @zopdev/mcp add` | Adds ZopDev to the tools you pick, then signs in |
| `npx @zopdev/mcp status` | Shows the tools where ZopDev is set up |
| `npx @zopdev/mcp remove` | Removes ZopDev from the tools you pick. Other servers stay |

## Options

| Option | Meaning |
|---|---|
| `--client <names>` | Only these tools, comma separated: `--client claude-code,cursor,codex` |
| `--yes`, `-y` | Do not ask. Use every detected tool |
| `--no-login` | Add only. Sign in later |
| `--token-env <VAR>` | Use a personal access token from this environment variable instead of signing in |
| `--url <url>` | Another server URL, for example a test stack |

## How each tool signs in

| Tool | Added with | Sign-in |
|---|---|---|
| Claude Code | `claude mcp add --transport http --scope user zopdev <url>` | `claude mcp login zopdev` runs for you |
| Codex | `~/.codex/config.toml` | `codex mcp login zopdev` runs for you |
| OpenCode | `~/.config/opencode/opencode.jsonc` | `opencode mcp auth zopdev` runs for you |
| Grok Build | `~/.grok/config.toml` | `grok mcp login zopdev` runs for you |
| Gemini CLI | `~/.gemini/settings.json` | Start Gemini CLI and run `/mcp auth zopdev` |
| Cursor, VS Code, Windsurf, Zed, Goose, GitHub Copilot CLI, and others | the tool's MCP config file | The tool asks you to sign in the first time it uses `zopdev` |

Claude (claude.ai and Claude Desktop) adds remote servers as a connector, not from a file:
**Settings → Connectors → Add custom connector**, URL `https://api.zop.dev/mcp-server`.

## Personal access token

For CI, shared machines or tools that cannot open a browser, create a token in ZopDev
(**Settings → API & MCP → Create Token**), put it in an environment variable, and pass the variable's name:

```bash
export ZOPDEV_MCP_TOKEN=zn_pat_...
npx @zopdev/mcp add --client cursor --token-env ZOPDEV_MCP_TOKEN
```

The token is written to the tool's config file as an `Authorization: Bearer` header. Codex is the
exception: its config stores only the variable's name (`bearer_token_env_var`), so keep the variable set
in the shell you start Codex from; this needs the `codex` command installed. The token is never accepted
on the command line, so it does not end up in your shell history.

## Requirements

Node.js 18 or later. Config files are written by [add-mcp](https://github.com/neon-solutions/add-mcp);
servers you already have are kept.
