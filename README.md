<div align="center">

<img src="assets/logo.png" alt="zopdev" width="96" height="96">

# zopdev MCP

**Ask your AI assistant about your cloud. Cut cost, deploy services and control AI spend on AWS, GCP, Azure and Kubernetes.**

[![MCP Registry](https://img.shields.io/badge/MCP_Registry-dev.zop%2Fzopdev--mcp-1240e0?style=flat-square)](https://registry.modelcontextprotocol.io/?q=zopdev)
[![Sign in: OAuth](https://img.shields.io/badge/sign_in-OAuth-1a7f37?style=flat-square)](#safe-by-default)
[![Release](https://img.shields.io/github/v/release/zopdev/mcp?style=flat-square&label=release&color=0d1117)](https://github.com/zopdev/mcp/releases)
[![Checks](https://github.com/zopdev/mcp/actions/workflows/validate.yml/badge.svg)](https://github.com/zopdev/mcp/actions/workflows/validate.yml)
[![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-57606a?style=flat-square)](LICENSE)

[Get started](#get-started) · [Connect your assistant](#connect-your-assistant) · [Docs](https://zop.dev/developer-docs/integrations/mcp-server/overview)

<br>

<img src="assets/how-it-works.svg" alt="Your AI assistant sends your question to zopdev MCP. zopdev MCP checks your access and reads or acts on your cloud." width="860">

### Works with

<a href="#claude-code"><img src="assets/clients/claude.svg" alt="Claude" width="96"></a>
<a href="#chatgpt"><img src="assets/clients/chatgpt.svg" alt="ChatGPT" width="96"></a>
<a href="#codex"><img src="assets/clients/codex.svg" alt="Codex" width="96"></a>
<a href="#cursor"><img src="assets/clients/cursor.svg" alt="Cursor" width="96"></a>
<a href="#vs-code"><img src="assets/clients/copilot.svg" alt="GitHub Copilot in VS Code" width="96"></a>
<a href="#gemini-cli"><img src="assets/clients/gemini.svg" alt="Gemini CLI" width="96"></a>
<a href="#grok-build"><img src="assets/clients/grok.svg" alt="Grok Build" width="96"></a>
<br>
<a href="#antigravity"><img src="assets/clients/antigravity.svg" alt="Antigravity" width="96"></a>
<a href="#kiro"><img src="assets/clients/kiro.svg" alt="Kiro" width="96"></a>
<a href="#devin"><img src="assets/clients/devin.svg" alt="Devin" width="96"></a>
<a href="#zed"><img src="assets/clients/zed.svg" alt="Zed" width="96"></a>
<a href="#opencode"><img src="assets/clients/opencode.svg" alt="OpenCode" width="96"></a>
<a href="#cline"><img src="assets/clients/cline.svg" alt="Cline" width="96"></a>

<sub>Listed on the <a href="https://registry.modelcontextprotocol.io/?q=zopdev">Official MCP Registry</a> · <a href="https://glama.ai/mcp/servers/zopdev/mcp">Glama</a> · <a href="https://www.claudepluginhub.com/plugins/zopdev-zopdev">ClaudePluginHub</a></sub>

</div>

## Ask things like

- *Which non-production databases ran all weekend?*
- *What is our Azure spend this month, by service?*
- *Show savings over $500 a month that we can apply without stopping anything.*
- *Deploy the latest build of the payments service to staging.*

More ready-to-use prompts: **[PROMPTS.md](PROMPTS.md)**.

## Built for

<img src="assets/use-cases.svg" alt="FinOps teams: find idle resources, see spend by team and tag, apply savings safely. Platform engineers: deploy and roll back, check service health, schedule non-prod off at night. Engineering leaders: track AI and LLM spend, set budgets per team, get answers without a dashboard." width="860">

## Get started

There is nothing to install. The server is hosted at:

```
https://api.zop.dev/mcp-server
```

1. **An admin turns on MCP** in zopdev: **Settings → Organisation → MCP Server**. It is off by default.
2. **Add the URL to your assistant.** See the steps for your assistant below.
3. **Sign in** with your zopdev account when the browser opens. There is no key to copy.

To test it, ask: **"List my cloud accounts"**. You should see the cloud accounts connected to your zopdev organisation. If you see "MCP access is turned off", step 1 is not done yet.

## Connect your assistant

**One click:**

[![Add to Cursor](https://cursor.com/deeplink/mcp-install-dark.svg)](https://cursor.com/en/install-mcp?name=zopdev&config=eyJ1cmwiOiJodHRwczovL2FwaS56b3AuZGV2L21jcC1zZXJ2ZXIifQ%3D%3D)
[![Install in VS Code](https://img.shields.io/badge/VS_Code-Install_Server-0098FF?style=flat-square&logo=visualstudiocode&logoColor=white)](https://vscode.dev/redirect/mcp/install?name=zopdev&config=%7B%22type%22%3A%22http%22%2C%22url%22%3A%22https%3A%2F%2Fapi.zop.dev%2Fmcp-server%22%7D)
[![Add to Kiro](https://kiro.dev/images/add-to-kiro.svg)](https://kiro.dev/launch/mcp/add?name=zopdev&config=%7B%22url%22%3A%22https%3A%2F%2Fapi.zop.dev%2Fmcp-server%22%7D)

**Or open your assistant below:**

<a name="claude-code"></a>
<details>
<summary><b>Claude Code</b></summary>

1. Add the server:
   ```bash
   claude mcp add --transport http --scope user zopdev https://api.zop.dev/mcp-server
   ```
2. Sign in:
   ```bash
   claude mcp login zopdev
   ```
</details>

<a name="claude"></a>
<details>
<summary><b>Claude (web and desktop)</b></summary>

1. Open **Settings → Connectors**.
2. Select **Add custom connector**.
3. Enter `https://api.zop.dev/mcp-server`.
4. Sign in when asked.
</details>

<a name="chatgpt"></a>
<details>
<summary><b>ChatGPT</b></summary>

1. Open [chatgpt.com/plugins](https://chatgpt.com/plugins).
2. Select **+**, then **Add custom MCP server**.
3. Enter `https://api.zop.dev/mcp-server` and choose **OAuth**.
4. Sign in when asked.

Needs ChatGPT Business, Enterprise or Edu.
</details>

<a name="codex"></a>
<details>
<summary><b>Codex</b></summary>

1. Add the server. Codex opens the sign-in by itself:
   ```bash
   codex mcp add zopdev --url https://api.zop.dev/mcp-server
   ```
</details>

<a name="cursor"></a>
<details>
<summary><b>Cursor</b></summary>

1. Select the **Add to Cursor** button above.
2. Sign in when asked.

Or add this to `~/.cursor/mcp.json`:
```json
{ "mcpServers": { "zopdev": { "url": "https://api.zop.dev/mcp-server" } } }
```
</details>

<a name="vs-code"></a>
<details>
<summary><b>VS Code (GitHub Copilot)</b></summary>

1. Select the **Install in VS Code** button above.
2. Sign in when asked.

Or add this to `.vscode/mcp.json`:
```json
{ "servers": { "zopdev": { "type": "http", "url": "https://api.zop.dev/mcp-server" } } }
```
</details>

<a name="gemini-cli"></a>
<details>
<summary><b>Gemini CLI</b></summary>

1. Add the server:
   ```bash
   gemini mcp add --scope user --transport http zopdev https://api.zop.dev/mcp-server
   ```
2. Start Gemini CLI and run `/mcp auth zopdev`.
</details>

<a name="grok-build"></a>
<details>
<summary><b>Grok Build</b></summary>

1. Add the server:
   ```bash
   grok mcp add --transport http zopdev https://api.zop.dev/mcp-server
   ```
2. Start `grok` and open `/mcps`.
3. Select `zopdev` and press `i` to sign in.
</details>

<a name="antigravity"></a>
<details>
<summary><b>Antigravity</b></summary>

1. Install the plugin:
   ```bash
   agy plugin install https://github.com/zopdev/mcp
   ```
2. Start `agy` and open `/plugin`.
3. Expand **zopdev** and choose **Sign in**.
</details>

<a name="kiro"></a>
<details>
<summary><b>Kiro</b></summary>

1. Select the **Add to Kiro** button above.
2. Sign in when asked.
</details>

<a name="devin"></a>
<details>
<summary><b>Devin</b></summary>

1. Add the server. Devin opens the sign-in:
   ```bash
   devin mcp add zopdev --url https://api.zop.dev/mcp-server -s user
   ```
2. In Devin Desktop, open **Customize → MCPs** and choose **Authenticate** if asked.
</details>

<a name="zed"></a>
<details>
<summary><b>Zed</b></summary>

1. Open **Settings → AI → MCP Servers**.
2. Select **Add Server → Add Remote Server**.
3. Enter `https://api.zop.dev/mcp-server` and sign in.
</details>

<a name="opencode"></a>
<details>
<summary><b>OpenCode</b></summary>

1. Add the server:
   ```bash
   opencode mcp add zopdev --global --url https://api.zop.dev/mcp-server
   ```
2. Sign in:
   ```bash
   opencode mcp auth zopdev
   ```
On OpenCode 1, leave out `--global`.
</details>

<a name="cline"></a>
<details>
<summary><b>Cline</b></summary>

1. Open **MCP Servers → Remote Servers**.
2. Enter `https://api.zop.dev/mcp-server`.
3. Choose **Streamable HTTP** and sign in.
</details>

Any other assistant that supports remote MCP servers works with the same URL.

<details>
<summary><b>Install as a plugin</b> (Claude Code, Codex, Grok Build, Gemini CLI)</summary>

```bash
# Claude Code
/plugin marketplace add zopdev/mcp
/plugin install zopdev@zopdev

# Codex
codex plugin marketplace add zopdev/mcp
codex plugin add zopdev@zopdev

# Grok Build
grok plugin install zopdev/mcp

# Gemini CLI
gemini extensions install https://github.com/zopdev/mcp
```

The plugin adds the same server. It has no code and needs no API key.
</details>

<details>
<summary><b>Use a token instead</b> (CI and scripts)</summary>

Create a personal access token in **[Settings → API & MCP](https://zop.dev/zopnight/app/settings/api-mcp)**. Then send it as a header:

```bash
claude mcp add --transport http --scope user zopdev https://api.zop.dev/mcp-server \
  -H "Authorization: Bearer YOUR_TOKEN"
```

A token can do only what you can do.
</details>

## What your assistant gets

Three simple tools. Behind them are hundreds of zopdev actions for cost, savings, schedules, budgets, Kubernetes, deploys and AI spend.

- **`zop_search`** finds the right action. It shows only the actions you are allowed to use.
- **`zop_read`** reads data.
- **`zop_write`** makes a change, if your organisation allows changes.

<details>
<summary>See every tool category</summary>

<!-- TOOLS:START — generated. Do not edit by hand; CI rewrites this block on each mcp-server release. -->

| Category | Tools | Read | Write | What it covers |
|---|---:|---:|---:|---|
| **Introspect** | 4 | 4 | 0 | what your own token can do |
| **Explore** | 24 | 20 | 4 | organisations, cloud accounts, resources, teams, discovery status |
| **Cost** | 59 | 48 | 11 | cost and savings summaries, breakdowns, trends, budgets, billing sync |
| **Optimize** | 22 | 10 | 12 | recommendations and their savings, schedules, overrides, resource groups |
| **Operate** | 57 | 25 | 32 | start/stop history, actions, scheduler events, provisioning jobs |
| **Govern** | 104 | 43 | 61 | tagging policies, smart tags, roles, users, audit logs, notifications |
| **Ship** | 96 | 42 | 54 | projects, environments, Services, infrastructure, deploy status |
| **Diagnose** | 15 | 15 | 0 | metrics, error detail, state behind a failed deploy or job |
| **Total** | **381** | **207** | **174** | |

<!-- TOOLS:END -->

To list each tool on its own, connect to `https://api.zop.dev/mcp-server?codemode=false`.
</details>

<details>
<summary><b>For developers: protocol, auth and endpoints</b></summary>

| | |
|---|---|
| **Endpoint** | `https://api.zop.dev/mcp-server` |
| **Transport** | Streamable HTTP (JSON-RPC 2.0 over HTTP POST) |
| **Auth** | OAuth 2.1 with PKCE, or a personal access token |
| **Tools** | 381 — 207 read, 174 write |
| **MCP versions** | `2024-11-05`, `2025-03-26`, `2025-06-18` (default) |

OAuth follows RFC 7591 (dynamic client registration), RFC 9728 (protected resource metadata), RFC 8414 (server metadata), RFC 7009 (revocation) and RFC 8707 (resource indicators), and accepts Client ID Metadata Documents. The endpoints sit at the host root:

```
https://api.zop.dev/.well-known/oauth-protected-resource
https://api.zop.dev/.well-known/oauth-authorization-server
https://api.zop.dev/oauth/register
https://api.zop.dev/oauth/authorize
https://api.zop.dev/oauth/token
https://api.zop.dev/oauth/revoke
```
</details>

## Safe by default

- **Read-only at the start.** An admin decides if your assistant can make changes.
- **Your role applies.** The assistant can do only what you can do in zopdev.
- **No cloud keys.** The assistant can never read your cloud credentials.
- **Your chats are not stored.** zopdev never stores what you send to your AI assistant.
- **Every call is logged** in your zopdev audit log.

> [!WARNING]
> If you allow changes, resource names and tags from outside your organisation can reach the assistant. Give it only the access it needs.

Found a security problem? See [SECURITY.md](SECURITY.md).

## Need help?

- **"MCP access is turned off"**: an admin must turn on MCP in **Settings → Organisation → MCP Server**.
- **Claude Code or Gemini CLI cannot connect**: add `--transport http` to the command.
- **No sign-in page opens**: your assistant cannot open a browser. Use a token.
- **A tool is missing**: your role or your token does not allow it.

More help: [developer docs](https://zop.dev/developer-docs/integrations/mcp-server/overview) · [support@zop.dev](mailto:support@zop.dev)

---

<div align="center">

[Website](https://zop.dev) · [Privacy](https://zop.dev/legal/privacy-policy) · [Terms](https://zop.dev/legal/website-terms-of-service) · [Prompts](PROMPTS.md) · [Contributing](CONTRIBUTING.md) · [Code of conduct](CODE_OF_CONDUCT.md)

Apache-2.0 · The server is hosted by zopdev. This repository holds the listing files for each AI assistant.

</div>
