# Security policy

## Reporting a vulnerability

Email [support@zop.dev](mailto:support@zop.dev) with "Security" in the subject. Do not open a public issue,
pull request or discussion for a security problem.

Tell us:

- what is affected: the hosted server at `https://api.zop.dev/mcp-server`, its OAuth endpoints, or a file in this
  repository
- the steps to reproduce it, and what an attacker can do with it
- the client and version you used, if it matters

Never send a working token, a key or customer data. If a token was exposed, revoke it in the zopdev console first.

## Scope

- **The hosted MCP server and its OAuth endpoints** (`https://api.zop.dev/mcp-server`, `https://api.zop.dev/oauth`).
  Its source code is not in this repository, but report problems with it to support@zop.dev all the same.
- **The files in this repository:** the client manifests, plugins, `server.json` and the setup steps in the README.

Problems in an MCP client itself (Claude, ChatGPT, Cursor and others) go to that client's vendor.
