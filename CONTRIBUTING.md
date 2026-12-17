# Contributing

Thanks for helping. Issues and pull requests are welcome.

## What lives here, and what does not

The zopdev MCP server is hosted at `https://api.zop.dev/mcp-server`. Its source code is not in this repository.
This repository holds only the public pieces around it:

| Path | What it is | Who changes it |
|---|---|---|
| `README.md` | Setup guide and reference | People, by pull request. The tool table between the `TOOLS` markers and the `**Tools**` row are written by the release bot. |
| `server.json` | The [MCP Registry](https://registry.modelcontextprotocol.io) entry `dev.zop/zopdev-mcp` | People for the text; the release bot for `version` |
| `.mcp.json`, `.claude-plugin/`, `.codex-plugin/`, `.agents/plugins/` | Claude Code and Codex plugin and marketplace files | People; the release bot for `version` |
| `.cursor-plugin/`, `mcp.json` | The Cursor and Grok Build plugin. `mcp.json` holds only the server `url` (their documented remote-server form; `.mcp.json` keeps `type: http` for Claude Code) | People; the release bot for `version` |
| `gemini-extension.json` | The Gemini CLI extension, listed in the [extension gallery](https://geminicli.com/extensions/browse/) through the `gemini-cli-extension` topic | People; the release bot for `version` |
| `.antigravity-plugin/`, `mcp_config.json` | The Antigravity plugin, for the Antigravity Marketplace and `agy plugin install` | People; the release bot for `version` |
| `llms-install.md` | Setup steps an AI agent such as Cline follows to install the server, checked by the [Cline MCP Marketplace](https://github.com/cline/mcp-marketplace) review | People |
| `glama.json` | Ownership of the [Glama](https://glama.ai/mcp/servers/zopdev/mcp) listing: GitHub users in `maintainers` can claim and edit it | People |
| `openai/` | The ChatGPT/Codex directory package (uploaded as a ZIP) | People; the release bot for `version` |
| `scripts/`, `.github/workflows/validate.yml` | The checks every pull request runs | People |

Do not edit a `version` field or the generated tool table by hand. They follow the server's releases, and the
checks fail when the versions disagree.

`server.json` on `main` is published to the MCP Registry with every server release, and a published version can
never be changed. Treat a change to it with care: its `name` and its remote URL must never change.

## Listing text

Every directory and client shows text from these files. Keep one brand, one copy set and one homepage
everywhere; `npm run validate` fails when a file drifts or a text breaks its limit.

| Text | Value | Limit and source | Files |
|---|---|---|---|
| Name | `zopdev`, always lowercase | — | `server.json` `title`; every `displayName`, `developerName`, `author.name`, `owner.name` |
| Short (30) | `Provision, deploy and cut cost` | 30: OpenAI plugin listing, `interface.shortDescription` | both `.codex-plugin/plugin.json` files |
| One-liner (100) | `server.json` `description` | 100: MCP registry `server.schema.json`, `description` `maxLength` | `server.json`; also the GitHub repository description and directory forms |
| Description (≤160) | the `description` of every plugin manifest, identical in all | 120–160 recommended: Antigravity plugin reference | `.claude-plugin/` (manifest and marketplace entry), `.codex-plugin/`, `.cursor-plugin/`, `gemini-extension.json`, `.antigravity-plugin/`, `openai/` |
| Long | `interface.longDescription` | 4,000: OpenAI plugin listing | both `.codex-plugin/plugin.json` files, same text with the client named |
| Homepage | `https://zop.dev/developer-docs/integrations/mcp-server/overview` | — | every manifest `homepage` |
| Keywords | one lowercase kebab-case list, identical in all | 25: OpenAI plugin listing | `keywords` in the Claude, Codex, Cursor, Antigravity and `openai/` manifests |
| Starter prompts | the three `openai/` `defaultPrompt` entries | 3 entries, 128 characters each: OpenAI; 3: Antigravity | `defaultPrompt` in both Codex manifests, Antigravity `suggestedPrompts` |
| Category | `Developer Tools` (Claude marketplace: `developer-tools`) | — | both Codex manifests, `.agents/plugins/marketplace.json`, `.claude-plugin/marketplace.json` |
| Logo | `assets/logo.png` (400 x 400 PNG), the only logo | OpenAI needs a PNG; Cursor and Antigravity take PNG too | every manifest `logo`; `openai/assets/logo.png` is a byte-identical copy because the ZIP is built from `openai/` alone |

Product names stay as they are: ZopNight and ZopDay.

Which files a client reads, from its own documentation:

- Claude Code: `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` and `.mcp.json` (`type: http`).
- Codex: `.codex-plugin/plugin.json`, `.agents/plugins/marketplace.json` and `.mcp.json`.
- Cursor and Grok Build: `.cursor-plugin/plugin.json` and `mcp.json` (the `url` alone). `displayName`, `category` and
  `tags` are not `plugin.json` fields there.
- Gemini CLI: `gemini-extension.json` (`type: http` with `url` and `oauth.enabled`; its validator reports `httpUrl` as
  deprecated).
- Antigravity: `.antigravity-plugin/plugin.json` and `mcp_config.json` (`url`; it does not support `httpUrl`). Do not add
  a root `plugin.json`: Antigravity would shadow it, and its Agent Plugins `$schema` switches the package to
  `mcp.json`.

## Reporting a problem

- **A security problem:** follow [SECURITY.md](SECURITY.md). Do not open a public issue.
- **A problem with the hosted server, your sign-in, your data or your access:** email [support@zop.dev](mailto:support@zop.dev).
  Do not open a public issue for it, and never paste a token, a key or customer data into an issue.
- **A wrong step in the README, or a client that needs its own setup:** open an [issue](https://github.com/zopdev/mcp/issues/new/choose).

## Sending a pull request

1. Keep one change per pull request.
2. Run the checks (Node 20 or later, no install needed):

   ```bash
   npm test                 # tests for the checks themselves
   npm run validate         # manifests, README and the OpenAI package
   npm run validate:live    # optional: compare with the deployed server
   npm run build:openai     # optional: build dist/zopdev-openai-<version>.zip
   ```

   To build the ZIP that is uploaded to OpenAI, give the demo video link at build time. It is written into
   the ZIP's `plugin.json` only and never into this public repository (the check refuses it there):

   ```bash
   OPENAI_DEMO_RECORDING_URL=https://… node scripts/build-openai-zip.mjs --submission
   ```

3. If you change a setup command or a link, try it yourself and say how in the pull request.
4. Pull requests are squash-merged. Use a title like `docs: add Zed setup steps`.

CI also runs `mcp-publisher validate server.json` (the same version the release uses) and
`claude plugin validate .`.

## Releases

Every server release dispatches `sync-from-release.yml`. It sets the version in every manifest, rewrites the tool
table, runs the checks, commits, and creates a `vX.Y.Z` tag and GitHub Release with the OpenAI package attached.
