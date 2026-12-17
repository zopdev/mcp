# Contributing to zopdev MCP

Thank you for helping. Issues and pull requests are welcome.

Please follow our [Code of Conduct](CODE_OF_CONDUCT.md) in every issue, pull request and discussion.

## Before you start

The zopdev MCP server is hosted at `https://api.zop.dev/mcp-server`. **Its source code is not in this repository.**

This repository holds the public files around the server:

- the README and the setup steps for each AI assistant
- the listing files that AI clients and directories read (plugins, extensions, the MCP Registry entry)
- the checks that keep those files correct

Good first contributions:

- a setup step in the README that is wrong or out of date
- setup steps for an AI assistant that is not listed yet
- a typo, a broken link or an unclear sentence

## Report a problem

- **Security problem:** follow [SECURITY.md](SECURITY.md). Do not open a public issue.
- **Problem with the hosted server, your sign-in, your data or your access:** email [support@zop.dev](mailto:support@zop.dev).
- **Wrong setup step, or an assistant that needs its own steps:** open an [issue](https://github.com/zopdev/mcp/issues/new/choose).

Never paste a token, a key or customer data into an issue or a pull request.

## Send a pull request

1. Fork the repository and create a branch.
2. Make **one change** per pull request.
3. Run the checks. You need Node 20 or later. There is nothing to install.

   ```bash
   npm test           # tests for the checks themselves
   npm run validate   # manifests, README and the OpenAI package
   ```

4. If you change a setup command or a link, try it yourself. In the pull request, say which tool and version you used.
5. Use a short title such as `docs: add Zed setup steps`. Pull requests are squash-merged.

Every pull request also runs `mcp-publisher validate server.json` and `claude plugin validate .` in CI.

## Rules for the listing files

- **Do not edit a `version` field or the tool table by hand.** The release bot writes them. This covers the table
  between the `TOOLS` markers in the README and its `**Tools**` row.
- **Never change the `name` or the server URL in `server.json`.** A published registry version can never be changed.
- **Keep one brand everywhere:** `zopdev`, always lowercase. Product names stay as they are: ZopNight and ZopDay.
- **Use the one logo:** `assets/logo.png`. `openai/assets/logo.png` is an exact copy, because the OpenAI package is
  built from `openai/` alone.

## Listing text

Directories and AI clients show text from these files. `npm run validate` fails when one file differs from the others
or when a text is longer than its limit.

- **Name:** `zopdev`, in every name, author and owner field.
- **Short description**, 30 characters at most (OpenAI): `Provision, deploy and cut cost`, in both Codex manifests.
- **One-liner**, 100 characters at most (MCP Registry): the `description` in `server.json`. Also used for the GitHub
  repository description and directory forms.
- **Description**, 160 characters at most: the same text in every plugin manifest.
- **Long description**, 4,000 characters at most (OpenAI): `longDescription` in both Codex manifests, with the client
  named.
- **Homepage:** `https://zop.dev/developer-docs/integrations/mcp-server/overview`, in every manifest.
- **Keywords**, 25 at most: one lowercase list, the same in every manifest that has keywords.
- **Starter prompts:** the three `openai/` prompts, 128 characters each. The Codex and Antigravity manifests use the
  same three.
- **Category:** `Developer Tools` (`developer-tools` in the Claude marketplace).

<details>
<summary><b>Which file each AI client reads</b></summary>

- **Claude Code:** `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` and `.mcp.json` (`type: http`).
- **Codex:** `.codex-plugin/plugin.json`, `.agents/plugins/marketplace.json` and `.mcp.json`.
- **Cursor and Grok Build:** `.cursor-plugin/plugin.json` and `mcp.json`, which holds only the server `url`.
  `displayName`, `category` and `tags` are not fields of their `plugin.json`.
- **Gemini CLI:** `gemini-extension.json`, with `type: http`, `url` and `oauth.enabled`. Its validator reports
  `httpUrl` as deprecated. The `gemini-cli-extension` topic lists the repository in the
  [extension gallery](https://geminicli.com/extensions/browse/).
- **Antigravity:** `.antigravity-plugin/plugin.json` and `mcp_config.json` (`url`; it does not support `httpUrl`). Do
  not add a root `plugin.json`: Antigravity would use it in place of ours.
- **Cline:** `llms-install.md`, the steps an AI agent follows to install the server.
- **ChatGPT and Codex directory:** `openai/`, uploaded as a ZIP.
- **Glama:** `glama.json`. The GitHub users in `maintainers` can manage the
  [Glama listing](https://glama.ai/mcp/servers/zopdev/mcp).

</details>

<details>
<summary><b>Build the OpenAI package</b></summary>

```bash
npm run build:openai   # builds dist/zopdev-openai-<version>.zip
```

For the ZIP that is uploaded to OpenAI, give the demo video link at build time. It goes into the ZIP's `plugin.json`
only, never into this public repository; the check refuses it here.

```bash
OPENAI_DEMO_RECORDING_URL=https://… node scripts/build-openai-zip.mjs --submission
```

</details>

## Releases

You do not need to do anything for a release. Each server release runs `sync-from-release.yml`. It:

1. sets the new version in every manifest
2. rewrites the tool table in the README
3. runs the checks and commits
4. creates a `vX.Y.Z` tag and a GitHub Release with the OpenAI package attached

## License

This repository is licensed under [Apache-2.0](LICENSE). By sending a pull request, you agree that your
contribution is licensed under the same license.

## Questions

Open an [issue](https://github.com/zopdev/mcp/issues/new/choose), or email [support@zop.dev](mailto:support@zop.dev)
for anything about your own organisation.
