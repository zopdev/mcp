// Carries out plan.js decisions: detects tools, writes configs through add-mcp,
// runs each tool's own CLI for install and sign-in.
import { spawnSync } from 'node:child_process'
import { accessSync, constants } from 'node:fs'
import { delimiter, join } from 'node:path'
import { createInterface } from 'node:readline/promises'
import { agents, detectGlobalAgents, listInstalledServers, removeServer, upsertServer } from 'add-mcp'
import { SERVER_NAME, addStep, claudeHasUserServer, loginStep, parseArgs, removeStep, selectAgents, serverConfig } from './plan.js'

const HELP = `Connect your AI tools to the ZopDev MCP server.

Usage:
  npx @zopdev/mcp add      Set up ZopDev in your AI tools, then sign in
  npx @zopdev/mcp status   Show where ZopDev is set up
  npx @zopdev/mcp remove   Remove ZopDev from your AI tools

Options:
  --client <names>     Only these tools, comma separated (e.g. claude-code,cursor,codex)
  --yes, -y            Do not ask; use every detected tool
  --no-login           Add only; sign in later
  --token-env <VAR>    Use a personal access token from this environment variable
                       instead of signing in (never pass a token on the command line)
  --url <url>          Server URL (default https://api.zop.dev/mcp-server)
  --help, -h           Show this help

Tools: ${Object.keys(agents).filter((a) => agents[a].supportedTransports.includes('http')).join(', ')}
`

const EXIT_USAGE = 2

export async function main(argv) {
  let opts
  try {
    opts = parseArgs(argv)
  } catch (e) {
    process.stderr.write(`${e.message}\n`)

    return EXIT_USAGE
  }

  if (opts.help) {
    process.stdout.write(HELP)

    return 0
  }

  if (opts.command === 'status') return status()

  let token = ''
  if (opts.tokenEnv) {
    token = (process.env[opts.tokenEnv] ?? '').trim()
    if (!token) {
      process.stderr.write(`${opts.tokenEnv} is not set. Put your ZopDev access token in it and try again.\n`)

      return EXIT_USAGE
    }
  }

  const chosen = await choose(opts)
  if (typeof chosen === 'number') return chosen

  return opts.command === 'add' ? add(chosen, opts, token) : remove(chosen)
}

async function choose(opts) {
  const detected = opts.clients.length ? [] : await detectGlobalAgents()
  const { selected, unknown, unsupported } = selectAgents({ agents, detected, requested: opts.clients })

  for (const n of unknown) process.stderr.write(`Unknown tool: ${n}. Run --help for the list.\n`)
  for (const n of unsupported) {
    process.stderr.write(`${agents[n].displayName} cannot use a remote server from its config file. ${agents[n].unsupportedTransportMessage ?? ''}\n`)
  }

  if (!selected.length) {
    process.stderr.write('No supported AI tools found. Pass --client to name one, e.g. --client claude-code.\n')

    return 1
  }

  if (opts.yes || opts.clients.length) return selected

  if (!process.stdin.isTTY) {
    process.stderr.write('No terminal to ask in. Pass --yes to use every detected tool, or --client to name them.\n')

    return EXIT_USAGE
  }

  return ask(selected, opts.command)
}

async function ask(selected, command) {
  process.stdout.write(`Found: ${selected.map((n, i) => `${i + 1}) ${agents[n].displayName}`).join('  ')}\n`)
  const rl = createInterface({ input: process.stdin, output: process.stdout })
  const answer = (await rl.question(`Which tools to ${command}? Enter for all, or numbers like 1,3: `)).trim()
  rl.close()

  if (!answer) return selected

  const picked = answer.split(',').map((s) => selected[Number(s.trim()) - 1]).filter(Boolean)
  if (!picked.length) {
    process.stderr.write('Nothing picked.\n')

    return 1
  }

  return [...new Set(picked)]
}

async function add(selected, opts, token) {
  let failed = false
  const hints = []

  for (const a of selected) {
    const name = agents[a].displayName
    const step = addStep(a, { url: opts.url, token, tokenEnv: opts.tokenEnv, has: onPath })

    if (step.kind === 'unavailable') {
      process.stderr.write(`${name}: ${step.text}\n`)
      failed = true
      continue
    }

    if (step.kind === 'exec') {
      if (!runTool(name, step)) {
        failed = true
        continue
      }
    } else {
      const r = upsertServer(a, SERVER_NAME, serverConfig({ url: opts.url, token }))
      if (!r.success) {
        process.stderr.write(`${name}: could not write ${r.path}: ${r.error}\n`)
        failed = true
        continue
      }
    }

    process.stdout.write(`✔ ${name}: added ${SERVER_NAME}\n`)
    if (a === 'codex' && token) {
      hints.push(`${name}: Codex reads the token from ${opts.tokenEnv}. Keep it set in the shell you start Codex from.`)
    }

    const login = loginStep(a, { has: onPath, token, displayName: name })
    if (!login) continue
    if (login.kind === 'exec' && opts.login) {
      process.stdout.write(`  Signing in to ZopDev from ${name}. Your browser opens; approve access there.\n`)
      if (!runTool(name, login)) failed = true
    } else {
      hints.push(`${name}: ${login.kind === 'exec' ? `Run: ${[login.cmd, ...login.args].join(' ')}` : login.text}`)
    }
  }

  if (hints.length) process.stdout.write(`\nNext:\n${hints.map((h) => `  ${h}`).join('\n')}\n`)

  return failed ? 1 : 0
}

function remove(selected) {
  let failed = false

  for (const a of selected) {
    const name = agents[a].displayName
    const step = removeStep(a, { has: onPath })

    if (step.kind === 'exec') {
      if (step.check && !isSetUp(step.check)) {
        process.stdout.write(`- ${name}: ${SERVER_NAME} was not set up\n`)
        continue
      }
      if (!runTool(name, step)) failed = true
      else process.stdout.write(`✔ ${name}: removed ${SERVER_NAME}\n`)
      continue
    }

    const r = removeServer(a, SERVER_NAME)
    if (!r.success) {
      process.stderr.write(`${name}: could not update ${r.path}: ${r.error}\n`)
      failed = true
    } else {
      process.stdout.write(r.removed ? `✔ ${name}: removed ${SERVER_NAME}\n` : `- ${name}: ${SERVER_NAME} was not set up\n`)
    }
  }

  return failed ? 1 : 0
}

async function status() {
  const all = await listInstalledServers({ global: true })
  const rows = all.flatMap((g) =>
    g.servers.filter((s) => s.serverName === SERVER_NAME).map((s) => `  ${g.displayName}: ${s.config.url ?? s.config.serverUrl ?? s.config.httpUrl ?? ''} (${s.configPath})`),
  )

  process.stdout.write(rows.length ? `ZopDev is set up in:\n${rows.join('\n')}\n` : 'ZopDev is not set up in any detected tool. Run: npx @zopdev/mcp add\n')

  return 0
}

// isSetUp asks the tool's own CLI. If the CLI cannot be run at all, the remove
// itself is attempted, so its real error reaches the user.
function isSetUp(check) {
  const r = spawnSync(check.cmd, check.args, { encoding: 'utf8' })
  if (r.error) return true

  return claudeHasUserServer(r.status, `${r.stdout ?? ''}${r.stderr ?? ''}`)
}

function runTool(name, step) {
  const r = spawnSync(step.cmd, step.args, { stdio: 'inherit' })
  if (r.status === 0) return true

  process.stderr.write(`${name}: ${step.cmd} ${step.args.slice(0, 2).join(' ')} failed${r.error ? ` (${r.error.message})` : ''}.\n`)

  return false
}

function onPath(cmd) {
  for (const dir of (process.env.PATH ?? '').split(delimiter)) {
    if (!dir) continue
    try {
      accessSync(join(dir, cmd), constants.X_OK)

      return true
    } catch {
      // not in this directory
    }
  }

  return false
}
