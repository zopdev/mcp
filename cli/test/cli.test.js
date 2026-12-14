// Runs the real bin in a child process with a throwaway HOME, so add-mcp (which
// reads the home directory when it loads) never touches the developer's own
// tool configs. `claude` and `codex` are fake scripts that log their arguments.
import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const BIN = join(dirname(fileURLToPath(import.meta.url)), '..', 'bin', 'zopdev-mcp.js')
const NODE_DIR = dirname(process.execPath)

let home
let fakeBin
let log

beforeEach(() => {
  home = mkdtempSync(join(tmpdir(), 'zopdev-mcp-test-'))
  fakeBin = join(home, 'fakebin')
  log = join(home, 'calls.log')
  mkdirSync(fakeBin)
})

afterEach(() => rmSync(home, { recursive: true, force: true }))

function fake(name) {
  const p = join(fakeBin, name)
  writeFileSync(p, `#!/bin/sh\necho "${name} $*" >> "${log}"\n`)
  chmodSync(p, 0o755)
}

function run(args, env = {}) {
  const r = spawnSync(process.execPath, [BIN, ...args], {
    env: { HOME: home, PATH: `${fakeBin}:${NODE_DIR}:/usr/bin:/bin`, XDG_CONFIG_HOME: join(home, '.config'), ...env },
    encoding: 'utf8',
  })

  return { code: r.status, out: r.stdout, err: r.stderr }
}

const calls = () => (existsSync(log) ? readFileSync(log, 'utf8').trim().split('\n') : [])
const json = (p) => JSON.parse(readFileSync(join(home, p), 'utf8'))

test('help with no command', () => {
  const r = run([])
  assert.equal(r.code, 0)
  assert.match(r.out, /npx @zopdev\/mcp add/)
})

test('unknown option exits 2 with the reason', () => {
  const r = run(['add', '--token', 'zn_pat_x'])
  assert.equal(r.code, 2)
  assert.match(r.err, /Unknown option "--token"/)
})

test('add Cursor writes a URL-only server and tells the user how to sign in', () => {
  const r = run(['add', '--client', 'cursor', '--yes'])
  assert.equal(r.code, 0, r.err)
  assert.deepEqual(json('.cursor/mcp.json').mcpServers.zopdev, { url: 'https://api.zop.dev/mcp-server' })
  assert.match(r.out, /Open Cursor/)
})

test('add Claude Code runs claude mcp add, then claude mcp login', () => {
  fake('claude')
  const r = run(['add', '--client', 'claude-code', '--yes', '--url', 'http://localhost:4090/mcp-server'])
  assert.equal(r.code, 0, r.err)
  assert.deepEqual(calls(), [
    'claude mcp add --transport http --scope user zopdev http://localhost:4090/mcp-server',
    'claude mcp login zopdev',
  ])
})

test('--no-login adds without starting the sign-in', () => {
  fake('claude')
  const r = run(['add', '--client', 'claude-code', '--yes', '--no-login'])
  assert.equal(r.code, 0, r.err)
  assert.deepEqual(calls(), ['claude mcp add --transport http --scope user zopdev https://api.zop.dev/mcp-server'])
  assert.match(r.out, /claude mcp login zopdev/)
})

test('add Codex writes config.toml, then runs codex mcp login', () => {
  fake('codex')
  const r = run(['add', '--client', 'codex', '--yes'])
  assert.equal(r.code, 0, r.err)
  const toml = readFileSync(join(home, '.codex', 'config.toml'), 'utf8')
  assert.match(toml, /\[mcp_servers\.zopdev\]/)
  assert.match(toml, /url = "https:\/\/api\.zop\.dev\/mcp-server"/)
  assert.deepEqual(calls(), ['codex mcp login zopdev'])
})

test('add Gemini CLI writes settings.json and says to run /mcp auth', () => {
  const r = run(['add', '--client', 'gemini-cli', '--yes'])
  assert.equal(r.code, 0, r.err)
  assert.ok(json('.gemini/settings.json').mcpServers.zopdev)
  assert.match(r.out, /\/mcp auth zopdev/)
})

test('token from an env var: Authorization header, no sign-in, token never printed', () => {
  fake('claude')
  const r = run(['add', '--client', 'cursor,claude-code', '--yes', '--token-env', 'ZT'], { ZT: 'zn_pat_secret' })
  assert.equal(r.code, 0, r.err)
  assert.deepEqual(json('.cursor/mcp.json').mcpServers.zopdev.headers, { Authorization: 'Bearer zn_pat_secret' })
  assert.equal(json('.claude.json').mcpServers.zopdev.headers.Authorization, 'Bearer zn_pat_secret')
  assert.deepEqual(calls(), [], 'claude CLI is not called: the token must not be on a command line')
  assert.doesNotMatch(r.out + r.err, /zn_pat_secret/)
})

test('token mode: Codex stores only the env var name and is told to keep it set', () => {
  fake('codex')
  const r = run(['add', '--client', 'codex', '--yes', '--token-env', 'ZT'], { ZT: 'zn_pat_secret' })
  assert.equal(r.code, 0, r.err)
  assert.deepEqual(calls(), ['codex mcp add zopdev --url https://api.zop.dev/mcp-server --bearer-token-env-var ZT'])
  assert.equal(existsSync(join(home, '.codex', 'config.toml')), false, 'the installer itself writes no Codex file')
  assert.match(r.out, /Codex reads the token from ZT/)
  assert.doesNotMatch(r.out + r.err, /zn_pat_secret/)
})

test('token mode without the Codex CLI: Codex is skipped with the command to run, exit 1', () => {
  const r = run(['add', '--client', 'codex,cursor', '--yes', '--token-env', 'ZT'], { ZT: 'zn_pat_secret' })
  assert.equal(r.code, 1)
  assert.match(r.err, /Codex: .*codex mcp add zopdev --url https:\/\/api\.zop\.dev\/mcp-server --bearer-token-env-var ZT/)
  assert.equal(existsSync(join(home, '.codex', 'config.toml')), false)
  assert.ok(json('.cursor/mcp.json').mcpServers.zopdev, 'other tools are still set up')
  assert.doesNotMatch(r.out + r.err, /zn_pat_secret/)
})

test('token env var missing or empty exits 2', () => {
  const r = run(['add', '--client', 'cursor', '--yes', '--token-env', 'ZT'])
  assert.equal(r.code, 2)
  assert.match(r.err, /ZT is not set/)
})

test('detects installed tools when no --client is given', () => {
  mkdirSync(join(home, '.cursor'))
  mkdirSync(join(home, '.gemini'))
  const r = run(['add', '--yes'])
  assert.equal(r.code, 0, r.err)
  assert.ok(json('.cursor/mcp.json').mcpServers.zopdev)
  assert.ok(json('.gemini/settings.json').mcpServers.zopdev)
})

test('nothing detected: says so and exits 1', () => {
  const r = run(['add', '--yes'])
  assert.equal(r.code, 1)
  assert.match(r.err, /No supported AI tools found/)
})

test('without a terminal, --yes or --client is required', () => {
  mkdirSync(join(home, '.cursor'))
  const r = run(['add'])
  assert.equal(r.code, 2)
  assert.match(r.err, /--yes/)
  assert.equal(existsSync(join(home, '.cursor', 'mcp.json')), false)
})

test('unknown and stdio-only tools are reported, the rest still installed', () => {
  const r = run(['add', '--client', 'cursor,nope,claude-desktop', '--yes'])
  assert.equal(r.code, 0, r.err)
  assert.match(r.err, /Unknown tool: nope/)
  assert.match(r.err, /Claude Desktop/)
  assert.ok(json('.cursor/mcp.json').mcpServers.zopdev)
})

test('existing servers in the file are kept', () => {
  mkdirSync(join(home, '.cursor'))
  writeFileSync(join(home, '.cursor', 'mcp.json'), JSON.stringify({ mcpServers: { other: { url: 'https://o' } } }))
  run(['add', '--client', 'cursor', '--yes'])
  const s = json('.cursor/mcp.json').mcpServers
  assert.deepEqual(s.other, { url: 'https://o' })
  assert.ok(s.zopdev)
})

test('status lists where zopdev is set up', () => {
  run(['add', '--client', 'cursor', '--yes'])
  const r = run(['status'])
  assert.equal(r.code, 0, r.err)
  assert.match(r.out, /Cursor/)
  assert.match(r.out, /https:\/\/api\.zop\.dev\/mcp-server/)
})

test('remove deletes only zopdev; Claude Code through its CLI', () => {
  fake('claude')
  mkdirSync(join(home, '.cursor'))
  writeFileSync(join(home, '.cursor', 'mcp.json'), JSON.stringify({ mcpServers: { other: { url: 'https://o' } } }))
  run(['add', '--client', 'cursor', '--yes'])
  const r = run(['remove', '--client', 'cursor,claude-code', '--yes'])
  assert.equal(r.code, 0, r.err)
  assert.deepEqual(json('.cursor/mcp.json').mcpServers, { other: { url: 'https://o' } })
  assert.ok(calls().includes('claude mcp remove --scope user zopdev'))
})

// A fake claude whose `mcp get` answers like the real one: exit 1 when the
// server is absent, exit 0 with a Scope line when it is set up.
function fakeClaudeGet({ code, scope }) {
  const p = join(fakeBin, 'claude')
  const out = scope ? `echo "  Scope: ${scope}"` : 'echo "No MCP server named \\"zopdev\\"." >&2'
  writeFileSync(p, `#!/bin/sh\necho "claude $*" >> "${log}"\nif [ "$2" = "get" ]; then ${out}; exit ${code}; fi\n`)
  chmodSync(p, 0o755)
}

test('remove Claude Code when zopdev is not set up says so and exits 0', () => {
  fakeClaudeGet({ code: 1 })
  const r = run(['remove', '--client', 'claude-code', '--yes'])
  assert.equal(r.code, 0, r.err)
  assert.match(r.out, /- Claude Code: zopdev was not set up/)
  assert.deepEqual(calls(), ['claude mcp get zopdev'])
})

test('remove Claude Code when zopdev is only in a project scope leaves it and says not set up', () => {
  fakeClaudeGet({ code: 0, scope: 'Local config (private to you in this project)' })
  const r = run(['remove', '--client', 'claude-code', '--yes'])
  assert.equal(r.code, 0, r.err)
  assert.match(r.out, /- Claude Code: zopdev was not set up/)
  assert.deepEqual(calls(), ['claude mcp get zopdev'])
})

test('remove Claude Code when zopdev is in user scope removes it', () => {
  fakeClaudeGet({ code: 0, scope: 'User config (available in all your projects)' })
  const r = run(['remove', '--client', 'claude-code', '--yes'])
  assert.equal(r.code, 0, r.err)
  assert.match(r.out, /✔ Claude Code: removed zopdev/)
  assert.deepEqual(calls(), ['claude mcp get zopdev', 'claude mcp remove --scope user zopdev'])
})

test('a failing tool CLI is reported and the exit code is 1, other tools still done', () => {
  const p = join(fakeBin, 'claude')
  writeFileSync(p, '#!/bin/sh\nexit 3\n')
  chmodSync(p, 0o755)
  const r = run(['add', '--client', 'claude-code,cursor', '--yes'])
  assert.equal(r.code, 1)
  assert.match(r.err, /Claude Code: claude mcp add failed/)
  assert.ok(json('.cursor/mcp.json').mcpServers.zopdev)
})
