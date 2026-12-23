<!-- AI agents: the "For AI agents" section below has everything you need: how to set up this server, the three tools it lists, how to call them, and what each error means. -->

<p align="center"><img src="assets/logo.png" alt="zopdev" width="96" height="96"></p>

<h1 align="center">zopdev MCP</h1>

<p align="center"><b>Ask your AI assistant about your cloud. Cut cost, deploy services and control AI spend on AWS, GCP, Azure and Kubernetes.</b></p>

<p align="center">
<a href="https://registry.modelcontextprotocol.io/?q=zopdev"><img src="https://img.shields.io/badge/MCP_Registry-dev.zop%2Fzopdev--mcp-1240e0?style=flat-square" alt="MCP Registry"></a>
<a href="#safe-by-default"><img src="https://img.shields.io/badge/sign_in-OAuth-1a7f37?style=flat-square" alt="Sign in: OAuth"></a>
<a href="https://github.com/zopdev/mcp/releases"><img src="https://img.shields.io/github/v/release/zopdev/mcp?style=flat-square&label=release&color=0d1117" alt="Release"></a>
<a href="https://github.com/zopdev/mcp/actions/workflows/validate.yml"><img src="https://github.com/zopdev/mcp/actions/workflows/validate.yml/badge.svg" alt="Checks"></a>
<a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-57606a?style=flat-square" alt="License: Apache-2.0"></a>
</p>

<p align="center"><a href="#get-started">Get started</a> · <a href="#connect-your-assistant">Connect your assistant</a> · <a href="#for-ai-agents">For AI agents</a> · <a href="https://zop.dev/developer-docs/integrations/mcp-server/overview">Docs</a></p>

<p align="center"><img src="assets/how-it-works.svg" alt="Your AI assistant sends your question to zopdev MCP. zopdev MCP checks your access and reads or acts on your cloud." width="860"></p>

<p align="center"><b>3 tools in your assistant. Hundreds of zopdev actions behind them.</b><br><sub>Your assistant finds the right action for each question and can run only what your role allows. <a href="#how-it-works-3-tools-hundreds-of-actions">How it works</a></sub></p>

<h3 align="center">Works with</h3>

<p align="center">
<a href="#user-content-claude-code"><img src="assets/clients/claude.svg" alt="Claude" width="96"></a>
<a href="#user-content-chatgpt"><img src="assets/clients/chatgpt.svg" alt="ChatGPT" width="96"></a>
<a href="#user-content-codex"><img src="assets/clients/codex.svg" alt="Codex" width="96"></a>
<a href="#user-content-cursor"><img src="assets/clients/cursor.svg" alt="Cursor" width="96"></a>
<a href="#user-content-vs-code"><img src="assets/clients/copilot.svg" alt="GitHub Copilot in VS Code" width="96"></a>
<a href="#user-content-gemini-cli"><img src="assets/clients/gemini.svg" alt="Gemini CLI" width="96"></a>
<a href="#user-content-grok-build"><img src="assets/clients/grok.svg" alt="Grok Build" width="96"></a>
<br>
<a href="#user-content-antigravity"><img src="assets/clients/antigravity.svg" alt="Antigravity" width="96"></a>
<a href="#user-content-kiro"><img src="assets/clients/kiro.svg" alt="Kiro" width="96"></a>
<a href="#user-content-devin"><img src="assets/clients/devin.svg" alt="Devin" width="96"></a>
<a href="#user-content-zed"><img src="assets/clients/zed.svg" alt="Zed" width="96"></a>
<a href="#user-content-opencode"><img src="assets/clients/opencode.svg" alt="OpenCode" width="96"></a>
<a href="#user-content-cline"><img src="assets/clients/cline.svg" alt="Cline" width="96"></a>
</p>

<p align="center"><sub>Listed on the <a href="https://registry.modelcontextprotocol.io/?q=zopdev">Official MCP Registry</a> · <a href="https://glama.ai/mcp/servers/zopdev/mcp">Glama</a> · <a href="https://www.claudepluginhub.com/plugins/zopdev-zopdev">ClaudePluginHub</a></sub></p>

## Ask things like

- *Which non-production databases ran all weekend?*
- *What is our Azure spend this month, by service?*
- *Show savings over $500 a month that we can apply without stopping anything.*
- *Deploy the latest build of the payments service to staging.*

More ready-to-use prompts: **[PROMPTS.md](PROMPTS.md)**.

## Built for

<img src="assets/use-cases.svg" alt="Developers: deploy and roll back services, find why a deploy failed, read pod logs and manifests, stop non-prod at night on a schedule. FinOps teams: find idle and oversized resources, see spend by team, tag and service, apply savings with the evidence, track budgets before they overrun. Engineering leaders: track AI and LLM spend by team, compare cost across clouds, see who changed what and when, keep access read-only by default." width="860">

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

<a href="https://cursor.com/en/install-mcp?name=zopdev&config=eyJ1cmwiOiJodHRwczovL2FwaS56b3AuZGV2L21jcC1zZXJ2ZXIifQ%3D%3D"><img src="https://cursor.com/deeplink/mcp-install-dark.svg" alt="Add to Cursor" height="32"></a>&nbsp;
<a href="https://vscode.dev/redirect/mcp/install?name=zopdev&config=%7B%22type%22%3A%22http%22%2C%22url%22%3A%22https%3A%2F%2Fapi.zop.dev%2Fmcp-server%22%7D"><img src="assets/buttons/vscode.svg" alt="Install in VS Code" height="32"></a>&nbsp;
<a href="https://kiro.dev/launch/mcp/add?name=zopdev&config=%7B%22url%22%3A%22https%3A%2F%2Fapi.zop.dev%2Fmcp-server%22%7D"><img src="https://kiro.dev/images/add-to-kiro.svg" alt="Add to Kiro" height="32"></a>

**Or open your assistant below:**

<details>
<summary><img src="assets/clients/icons/claude.svg" alt="" width="20" height="20" align="top"> <b>Claude Code</b></summary>
<a name="claude-code"></a>

```bash
# 1. Add the server
claude mcp add --transport http --scope user zopdev https://api.zop.dev/mcp-server

# 2. Sign in
claude mcp login zopdev
```
</details>

<details>
<summary><img src="assets/clients/icons/claude.svg" alt="" width="20" height="20" align="top"> <b>Claude (web and desktop)</b></summary>
<a name="claude"></a>

1. Open **Settings → Connectors**.
2. Select **Add custom connector**.
3. Enter `https://api.zop.dev/mcp-server`.
4. Sign in when asked.
</details>

<details>
<summary><img src="assets/clients/icons/chatgpt.svg" alt="" width="20" height="20" align="top"> <b>ChatGPT</b></summary>
<a name="chatgpt"></a>

1. Open [chatgpt.com/plugins](https://chatgpt.com/plugins).
2. Select **+**, then **Add custom MCP server**.
3. Enter `https://api.zop.dev/mcp-server` and choose **OAuth**.
4. Sign in when asked.

Needs ChatGPT Business, Enterprise or Edu.
</details>

<details>
<summary><img src="assets/clients/icons/codex.svg" alt="" width="20" height="20" align="top"> <b>Codex</b></summary>
<a name="codex"></a>

```bash
# Codex opens the sign-in by itself
codex mcp add zopdev --url https://api.zop.dev/mcp-server
```
</details>

<details>
<summary><img src="assets/clients/icons/cursor.svg" alt="" width="20" height="20" align="top"> <b>Cursor</b></summary>
<a name="cursor"></a>

1. Select the **Add to Cursor** button above.
2. Sign in when asked.

Or add this to `~/.cursor/mcp.json`:
```json
{ "mcpServers": { "zopdev": { "url": "https://api.zop.dev/mcp-server" } } }
```
</details>

<details>
<summary><img src="assets/clients/icons/copilot.svg" alt="" width="20" height="20" align="top"> <b>VS Code (GitHub Copilot)</b></summary>
<a name="vs-code"></a>

1. Select the **Install in VS Code** button above.
2. Sign in when asked.

Or add this to `.vscode/mcp.json`:
```json
{ "servers": { "zopdev": { "type": "http", "url": "https://api.zop.dev/mcp-server" } } }
```
</details>

<details>
<summary><img src="assets/clients/icons/gemini.svg" alt="" width="20" height="20" align="top"> <b>Gemini CLI</b></summary>
<a name="gemini-cli"></a>

```bash
# 1. Add the server
gemini mcp add --scope user --transport http zopdev https://api.zop.dev/mcp-server
```

2. Start Gemini CLI and run `/mcp auth zopdev`.
</details>

<details>
<summary><img src="assets/clients/icons/grok.svg" alt="" width="20" height="20" align="top"> <b>Grok Build</b></summary>
<a name="grok-build"></a>

```bash
# 1. Add the server
grok mcp add --transport http zopdev https://api.zop.dev/mcp-server
```

2. Start `grok` and open `/mcps`.
3. Select `zopdev` and press `i` to sign in.
</details>

<details>
<summary><img src="assets/clients/icons/antigravity.svg" alt="" width="20" height="20" align="top"> <b>Antigravity</b></summary>
<a name="antigravity"></a>

```bash
# 1. Install the plugin
agy plugin install https://github.com/zopdev/mcp
```

2. Start `agy` and open `/plugin`.
3. Expand **zopdev** and choose **Sign in**.
</details>

<details>
<summary><img src="assets/clients/icons/kiro.svg" alt="" width="20" height="20" align="top"> <b>Kiro</b></summary>
<a name="kiro"></a>

1. Select the **Add to Kiro** button above.
2. Sign in when asked.
</details>

<details>
<summary><img src="assets/clients/icons/devin.svg" alt="" width="20" height="20" align="top"> <b>Devin</b></summary>
<a name="devin"></a>

```bash
# Devin opens the sign-in by itself
devin mcp add zopdev --url https://api.zop.dev/mcp-server -s user
```

In Devin Desktop, open **Customize → MCPs** and choose **Authenticate** if asked.
</details>

<details>
<summary><img src="assets/clients/icons/zed.svg" alt="" width="20" height="20" align="top"> <b>Zed</b></summary>
<a name="zed"></a>

1. Open **Settings → AI → MCP Servers**.
2. Select **Add Server → Add Remote Server**.
3. Enter `https://api.zop.dev/mcp-server` and sign in.
</details>

<details>
<summary><img src="assets/clients/icons/opencode.svg" alt="" width="20" height="20" align="top"> <b>OpenCode</b></summary>
<a name="opencode"></a>

```bash
# 1. Add the server (on OpenCode 1, leave out --global)
opencode mcp add zopdev --global --url https://api.zop.dev/mcp-server

# 2. Sign in
opencode mcp auth zopdev
```
</details>

<details>
<summary><img src="assets/clients/icons/cline.svg" alt="" width="20" height="20" align="top"> <b>Cline</b></summary>
<a name="cline"></a>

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

## How it works: 3 tools, hundreds of actions

Your assistant does not see hundreds of tools. It sees three, and they lead to every zopdev action:

- **`zop_search`** finds the actions for a task, from plain words. It returns only the actions you are allowed to use.
- **`zop_read`** runs one action that reads data.
- **`zop_write`** runs one action that makes a change, if your organisation allows changes.

You do not call these yourself. You ask a question, and your assistant does this:

1. **You ask:** *"What did we spend on AWS last month?"*
2. **It searches:** `zop_search` with your words returns the cost action and the inputs it takes.
3. **It runs:** `zop_read` runs that action and returns your data.

**Why three and not hundreds?** A long tool list fills the assistant's memory before you ask anything, and many
assistants limit how many tools they load. Three tools keep it fast and leave room for your conversation. Every
action is still there, and zopdev checks your access on each one.

<details>
<summary>See every tool category</summary>

<!-- TOOLS:START — generated. Do not edit by hand; CI rewrites this block on each mcp-server release. -->

| Category | Tools | Read | Write | What it covers |
|---|---:|---:|---:|---|
| **Introspect** | 4 | 4 | 0 | what your own token can do |
| **Explore** | 25 | 21 | 4 | organisations, cloud accounts, resources, teams, discovery status |
| **Cost** | 59 | 48 | 11 | cost and savings summaries, breakdowns, trends, budgets, billing sync |
| **Optimize** | 22 | 10 | 12 | recommendations and their savings, schedules, overrides, resource groups |
| **Operate** | 57 | 25 | 32 | start/stop history, actions, scheduler events, provisioning jobs |
| **Govern** | 104 | 43 | 61 | tagging policies, smart tags, roles, users, audit logs, notifications |
| **Ship** | 101 | 43 | 58 | projects, environments, Services, infrastructure, deploy status |
| **Diagnose** | 15 | 15 | 0 | metrics, error detail, state behind a failed deploy or job |
| **Total** | **387** | **209** | **178** | |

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
| **Tools** | 387 — 209 read, 178 write |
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

## For AI agents

If you are an AI agent that reads this page to set up or use zopdev for a user, this section is the full context.

**Set up**

- Server: `https://api.zop.dev/mcp-server`, Streamable HTTP. It is hosted: there is nothing to clone, build or run.
- Sign-in: OAuth 2.1. The client opens the browser and the user signs in. There is no API key to copy.
- No browser? The user creates a personal access token in zopdev under **Settings → API & MCP**. Send it as
  `Authorization: Bearer zn_pat_...`. Never invent a token, and never ask for cloud provider keys.
- MCP is off by default. An organisation admin turns it on in **Settings → Organisation → MCP Server**.
- Step-by-step setup written for agents: [llms-install.md](llms-install.md).
- Check the connection by listing the user's cloud accounts. A reply with real data means it works.

**Use the three tools**

The server lists three tools. Every zopdev action is reached through them.

1. Call `zop_search` with the user's task in plain words:

   ```json
   { "query": "AWS spend last month by service", "also": ["cost breakdown by service"], "limit": 5 }
   ```

   `query` is required. `also` takes up to two other phrasings. `limit` is 5 by default, 25 at most.
   Each result has the action's `name`, `kind` (`read` or `write`), `runWith` (the tool that runs it),
   `description`, `inputSchema` and `relevance` (0 to 1: how much of the task it covers). When the first result
   has required arguments, it also has `exampleArgs`, where a value in `<angle brackets>` is one to fill in.
2. Call the tool that `runWith` names, with the action and its arguments:

   ```json
   { "tool": "<name from zop_search>", "args": { } }
   ```

   Fill `args` from the action's `inputSchema`.

Good to know:

- `zop_search` returns only the actions the user may run. If nothing matches, it returns the tool categories, so you
  can search again with other words.
- `zop_read` runs only read actions. `zop_write` runs only write actions, and only if the organisation allows
  changes. A wrong match is refused with a plain reason.
- If the user's token covers one organisation, you can leave out `org_id`: zopdev fills it in.
- Errors come back as tool results with a plain reason, such as "MCP access is turned off for this organisation".
- Confirm with the user before you call `zop_write`. Every call is in the organisation's audit log.
- A client that needs every action as its own tool can connect to `https://api.zop.dev/mcp-server?codemode=false`.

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
