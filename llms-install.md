# Installing the zopdev MCP server

These steps are for an AI agent, such as Cline, that sets up MCP servers for a user.

zopdev is a **hosted remote MCP server**. There is nothing to clone, build, install or run:
add the server URL to the client's MCP settings, then sign in.

- Server URL: `https://api.zop.dev/mcp-server`
- Transport: Streamable HTTP
- Server name to use: `zopdev`

**Before you start:** MCP is off by default for each zopdev organisation. Ask the user to have
an organisation admin turn it on in zopdev under **Settings → Organisation → MCP Server**.

## 1. Add the server

In Cline, add this entry to the MCP settings file (MCP Servers icon → **Configure** →
**Configure MCP Servers**). Keep the `type`: without it, Cline uses the legacy SSE transport.

```json
{
  "mcpServers": {
    "zopdev": {
      "type": "streamableHttp",
      "url": "https://api.zop.dev/mcp-server",
      "disabled": false,
      "autoApprove": []
    }
  }
}
```

Leave `autoApprove` empty, so the user approves each tool call.

## 2. Sign in

The server needs the user's own zopdev account. Use one of these:

- **OAuth (preferred):** if the client offers a browser sign-in for the server, ask the user to
  complete it. No token is needed.
- **Personal access token:** if the client cannot sign in through the browser, ask the user to
  create a token in zopdev under **Settings → API & MCP → Create Token**
  (https://zop.dev/zopnight/app/settings/api-mcp). The token starts with `zn_pat_` and is shown
  only once. Add it to the entry:

  ```json
  "headers": { "Authorization": "Bearer zn_pat_..." }
  ```

Never invent a token, and never ask for cloud provider keys: zopdev does not need them here.

## 3. Check the connection

Ask zopdev to list the user's cloud accounts. A reply with real data means the setup works.
Do not use "list organisations" as the check: it answers even when MCP is off for the
organisation.

- A `401` error means the sign-in or the token is missing or wrong. Sign in again or fix the token.
- "MCP access is turned off for this organisation" means an organisation admin must turn on
  MCP in **Settings → Organisation → MCP Server**. Signing in again does not help.

The user needs a zopdev account (https://zop.dev). Tools are read-only unless the user's
organisation allows changes. Full guide: https://github.com/zopdev/mcp#readme
