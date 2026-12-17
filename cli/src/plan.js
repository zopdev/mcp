// Pure decisions for the installer: what to run or write for each AI tool.
// No file system, no processes; cli.js carries them out.

export const SERVER_NAME = 'zopdev'
export const DEFAULT_URL = 'https://api.zop.dev/mcp-server'

const COMMANDS = new Set(['add', 'remove', 'status'])

// Tools whose CLI starts the OAuth sign-in for a configured server: [cli, verb]
// runs `<cli> mcp <verb> zopdev` and opens the browser on the consent page.
const LOGIN_OF = {
  'claude-code': ['claude', 'login'],
  codex: ['codex', 'login'],
  opencode: ['opencode', 'auth'],
  'grok-build': ['grok', 'login'],
}

export function parseArgs(argv) {
  const out = { command: '', clients: [], url: DEFAULT_URL, tokenEnv: '', yes: false, login: true, help: false }
  const args = [...argv]

  while (args.length) {
    const a = args.shift()
    if (a === '--help' || a === '-h') out.help = true
    else if (a === '--yes' || a === '-y') out.yes = true
    else if (a === '--no-login') out.login = false
    else if (a === '--client') out.clients.push(...splitList(takeValue(a, args)))
    else if (a === '--url') out.url = takeValue(a, args)
    else if (a === '--token-env') out.tokenEnv = takeValue(a, args)
    else if (a.startsWith('-')) throw new Error(`Unknown option "${a}". Run npx @zopdev/mcp --help.`)
    else if (!out.command) out.command = a
    else throw new Error(`Unexpected argument "${a}".`)
  }

  if (!out.command) out.help = true
  else if (!COMMANDS.has(out.command)) throw new Error(`Unknown command "${out.command}". Use add, remove or status.`)

  if (!isHttpUrl(out.url)) throw new Error('--url must be an http(s) URL, e.g. https://api.zop.dev/mcp-server')

  return out
}

function takeValue(flag, args) {
  const v = args.shift()
  if (v === undefined || v.startsWith('-')) throw new Error(`${flag} needs a value.`)

  return v
}

function splitList(v) {
  return v.split(',').map((s) => s.trim()).filter(Boolean)
}

function isHttpUrl(v) {
  try {
    const u = new URL(v)

    return u.protocol === 'https:' || u.protocol === 'http:'
  } catch {
    return false
  }
}

export function serverConfig({ url, token }) {
  const cfg = { type: 'http', url }
  if (token) cfg.headers = { Authorization: `Bearer ${token}` }

  return cfg
}

// addStep: Claude Code is added through `claude mcp add` (sign-in installs only:
// a token never goes on a command line, where the process list shows it).
// Codex with a token is added through `codex mcp add --bearer-token-env-var`,
// which stores only the variable's NAME in ~/.codex/config.toml; writing the
// file ourselves would put the token there in plain text. Without the Codex CLI
// it is skipped ('unavailable') with the command to run later.
export function addStep(agentType, { url, token, tokenEnv, has }) {
  if (agentType === 'claude-code' && !token && has('claude')) {
    return { kind: 'exec', cmd: 'claude', args: ['mcp', 'add', '--transport', 'http', '--scope', 'user', SERVER_NAME, url] }
  }

  if (agentType === 'codex' && token) {
    const args = ['mcp', 'add', SERVER_NAME, '--url', url, '--bearer-token-env-var', tokenEnv]
    if (has('codex')) return { kind: 'exec', cmd: 'codex', args }

    return {
      kind: 'unavailable',
      text: `Codex CLI not found, so the token is not written to its config. Install Codex, then run: codex ${args.join(' ')}`,
    }
  }

  return { kind: 'write' }
}

// loginStep: how the tool's own OAuth sign-in starts. null with a token.
export function loginStep(agentType, { has, token, displayName = agentType }) {
  if (token) return null

  const login = LOGIN_OF[agentType]
  if (login) {
    const [cli, verb] = login
    const args = ['mcp', verb, SERVER_NAME]
    if (has(cli)) return { kind: 'exec', cmd: cli, args }

    return { kind: 'hint', text: `Run: ${cli} ${args.join(' ')}` }
  }

  if (agentType === 'gemini-cli') return { kind: 'hint', text: `Start Gemini CLI and run: /mcp auth ${SERVER_NAME}` }

  return {
    kind: 'hint',
    text: `Open ${displayName}. The first time it uses ${SERVER_NAME} it asks you to sign in to ZopDev in your browser.`,
  }
}

export function removeStep(agentType, { has }) {
  if (agentType === 'claude-code' && has('claude')) {
    // `claude mcp remove` fails when the server is absent, so ask first and
    // report "not set up" like every other tool.
    return {
      kind: 'exec',
      cmd: 'claude',
      args: ['mcp', 'remove', '--scope', 'user', SERVER_NAME],
      check: { cmd: 'claude', args: ['mcp', 'get', SERVER_NAME] },
    }
  }

  return { kind: 'write' }
}

// claudeHasUserServer reads `claude mcp get`: exit 1 means absent; exit 0 names
// the scope. We add in user scope, so a server only in a project (local or
// project scope) is not ours to remove. An answer with no Scope line at all is
// taken as present, so a wording change in Claude Code still lets remove run.
export function claudeHasUserServer(status, output) {
  if (status !== 0) return false
  if (!/Scope:/.test(output)) return true

  return /Scope:\s*User/.test(output)
}

// selectAgents: the requested tools when given (detected or not), else every
// detected tool that can reach a remote (http) server.
export function selectAgents({ agents, detected, requested }) {
  const names = requested.length ? requested : detected
  const selected = []
  const unknown = []
  const unsupported = []

  for (const n of new Set(names)) {
    const a = agents[n]
    if (!a) unknown.push(n)
    else if (!a.supportedTransports.includes('http')) unsupported.push(n)
    else selected.push(n)
  }

  return { selected, unknown, unsupported }
}
