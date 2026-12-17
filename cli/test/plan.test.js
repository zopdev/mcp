import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  DEFAULT_URL,
  SERVER_NAME,
  addStep,
  loginStep,
  parseArgs,
  claudeHasUserServer,
  removeStep,
  selectAgents,
  serverConfig,
} from '../src/plan.js'

test('parseArgs: defaults', () => {
  assert.deepEqual(parseArgs(['add']), {
    command: 'add',
    clients: [],
    url: DEFAULT_URL,
    tokenEnv: '',
    yes: false,
    login: true,
    help: false,
  })
})

test('parseArgs: every flag', () => {
  const got = parseArgs([
    'add', '--client', 'cursor,claude-code', '--client', 'codex', '--url', 'http://localhost:4090/mcp-server',
    '--token-env', 'ZOPDEV_MCP_TOKEN', '--yes', '--no-login',
  ])
  assert.deepEqual(got.clients, ['cursor', 'claude-code', 'codex'])
  assert.equal(got.url, 'http://localhost:4090/mcp-server')
  assert.equal(got.tokenEnv, 'ZOPDEV_MCP_TOKEN')
  assert.equal(got.yes, true)
  assert.equal(got.login, false)
})

test('parseArgs: no command means help', () => {
  assert.equal(parseArgs([]).help, true)
  assert.equal(parseArgs(['--help']).help, true)
})

test('parseArgs: unknown command and bad url are refused', () => {
  assert.throws(() => parseArgs(['install']), /Unknown command "install"/)
  assert.throws(() => parseArgs(['add', '--url', 'not a url']), /--url must be an http\(s\) URL/)
  assert.throws(() => parseArgs(['add', '--url', 'ftp://x/mcp']), /--url must be an http\(s\) URL/)
  assert.throws(() => parseArgs(['add', '--bogus']), /Unknown option/)
})

test('parseArgs: a token on the command line is refused (shell history)', () => {
  assert.throws(() => parseArgs(['add', '--token', 'zn_pat_x']), /Unknown option/)
})

test('serverConfig: URL only for sign-in, Authorization header for a token', () => {
  assert.deepEqual(serverConfig({ url: DEFAULT_URL }), { type: 'http', url: DEFAULT_URL })
  assert.deepEqual(serverConfig({ url: DEFAULT_URL, token: 'zn_pat_1' }), {
    type: 'http',
    url: DEFAULT_URL,
    headers: { Authorization: 'Bearer zn_pat_1' },
  })
})

test('addStep: Claude Code uses its own CLI for sign-in installs', () => {
  assert.deepEqual(addStep('claude-code', { url: DEFAULT_URL, has: () => true }), {
    kind: 'exec',
    cmd: 'claude',
    args: ['mcp', 'add', '--transport', 'http', '--scope', 'user', SERVER_NAME, DEFAULT_URL],
  })
})

test('addStep: Claude Code writes the file when the CLI is missing or a token is used', () => {
  assert.deepEqual(addStep('claude-code', { url: DEFAULT_URL, has: () => false }), { kind: 'write' })
  assert.deepEqual(addStep('claude-code', { url: DEFAULT_URL, token: 't', has: () => true }), { kind: 'write' })
})

test('addStep: Codex with a token uses its CLI with the env var name, never the token', () => {
  assert.deepEqual(addStep('codex', { url: DEFAULT_URL, token: 'zn_pat_x', tokenEnv: 'ZT', has: () => true }), {
    kind: 'exec',
    cmd: 'codex',
    args: ['mcp', 'add', SERVER_NAME, '--url', DEFAULT_URL, '--bearer-token-env-var', 'ZT'],
  })
  const missing = addStep('codex', { url: DEFAULT_URL, token: 'zn_pat_x', tokenEnv: 'ZT', has: () => false })
  assert.equal(missing.kind, 'unavailable')
  assert.match(missing.text, /codex mcp add zopdev --url .* --bearer-token-env-var ZT/)
  assert.doesNotMatch(missing.text, /zn_pat_x/)
})

test('addStep: every other tool writes its config file', () => {
  for (const a of ['cursor', 'vscode', 'codex', 'gemini-cli', 'windsurf', 'goose', 'zed']) {
    assert.deepEqual(addStep(a, { url: DEFAULT_URL, has: () => true }), { kind: 'write' }, a)
  }
})

test('loginStep: Claude Code and Codex run their login command', () => {
  assert.deepEqual(loginStep('claude-code', { has: () => true }), {
    kind: 'exec', cmd: 'claude', args: ['mcp', 'login', SERVER_NAME],
  })
  assert.deepEqual(loginStep('codex', { has: () => true }), {
    kind: 'exec', cmd: 'codex', args: ['mcp', 'login', SERVER_NAME],
  })
})

test('loginStep: OpenCode and Grok Build run their sign-in command', () => {
  assert.deepEqual(loginStep('opencode', { has: () => true }), {
    kind: 'exec', cmd: 'opencode', args: ['mcp', 'auth', SERVER_NAME],
  })
  assert.deepEqual(loginStep('grok-build', { has: () => true }), {
    kind: 'exec', cmd: 'grok', args: ['mcp', 'login', SERVER_NAME],
  })
})

test('loginStep: missing CLI gives a hint instead of running it', () => {
  assert.equal(loginStep('codex', { has: () => false }).kind, 'hint')
  assert.match(loginStep('claude-code', { has: () => false }).text, /claude mcp login zopdev/)
  assert.match(loginStep('opencode', { has: () => false }).text, /opencode mcp auth zopdev/)
  assert.match(loginStep('grok-build', { has: () => false }).text, /grok mcp login zopdev/)
})

test('loginStep: no sign-in command for OpenCode or Grok Build with a token', () => {
  assert.equal(loginStep('opencode', { has: () => true, token: 't' }), null)
  assert.equal(loginStep('grok-build', { has: () => true, token: 't' }), null)
})

test('loginStep: Gemini signs in inside a session', () => {
  assert.deepEqual(loginStep('gemini-cli', { has: () => true }), {
    kind: 'hint', text: 'Start Gemini CLI and run: /mcp auth zopdev',
  })
})

test('loginStep: editors and other tools get a plain hint', () => {
  const s = loginStep('cursor', { has: () => true, displayName: 'Cursor' })
  assert.equal(s.kind, 'hint')
  assert.match(s.text, /Open Cursor/)
  assert.match(s.text, /sign in to ZopDev/)
})

test('loginStep: no sign-in with a token', () => {
  assert.equal(loginStep('claude-code', { has: () => true, token: 't' }), null)
  assert.equal(loginStep('cursor', { has: () => true, token: 't' }), null)
})

test('removeStep: Claude Code uses its CLI when present', () => {
  assert.deepEqual(removeStep('claude-code', { has: () => true }), {
    kind: 'exec',
    cmd: 'claude',
    args: ['mcp', 'remove', '--scope', 'user', SERVER_NAME],
    check: { cmd: 'claude', args: ['mcp', 'get', SERVER_NAME] },
  })
  assert.deepEqual(removeStep('claude-code', { has: () => false }), { kind: 'write' })
  assert.deepEqual(removeStep('cursor', { has: () => true }), { kind: 'write' })
})

test('claudeHasUserServer: absent, user scope, project scope, unknown wording', () => {
  assert.equal(claudeHasUserServer(1, 'No MCP server named "zopdev".'), false)
  assert.equal(claudeHasUserServer(0, '  Scope: User config (available in all your projects)'), true)
  assert.equal(claudeHasUserServer(0, '  Scope: Local config (private to you in this project)'), false)
  assert.equal(claudeHasUserServer(0, '  Scope: Project config (shared via .mcp.json)'), false)
  assert.equal(claudeHasUserServer(0, 'zopdev: https://api.zop.dev/mcp-server'), true)
  assert.equal(claudeHasUserServer(null, ''), false)
})

const AGENTS = {
  'claude-code': { displayName: 'Claude Code', supportedTransports: ['stdio', 'http'] },
  cursor: { displayName: 'Cursor', supportedTransports: ['stdio', 'http'] },
  'claude-desktop': { displayName: 'Claude Desktop', supportedTransports: ['stdio'] },
  codex: { displayName: 'Codex', supportedTransports: ['stdio', 'http'] },
}

test('selectAgents: detected remote-capable tools when none requested', () => {
  const got = selectAgents({ agents: AGENTS, detected: ['claude-code', 'claude-desktop', 'cursor'], requested: [] })
  assert.deepEqual(got.selected, ['claude-code', 'cursor'])
  assert.deepEqual(got.unsupported, ['claude-desktop'])
  assert.deepEqual(got.unknown, [])
})

test('selectAgents: requested tools win, even when not detected; unknown names reported', () => {
  const got = selectAgents({ agents: AGENTS, detected: ['cursor'], requested: ['codex', 'nope', 'claude-desktop'] })
  assert.deepEqual(got.selected, ['codex'])
  assert.deepEqual(got.unknown, ['nope'])
  assert.deepEqual(got.unsupported, ['claude-desktop'])
})

test('selectAgents: duplicates collapse', () => {
  const got = selectAgents({ agents: AGENTS, detected: [], requested: ['cursor', 'cursor'] })
  assert.deepEqual(got.selected, ['cursor'])
})
