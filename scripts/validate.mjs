#!/usr/bin/env node
// Validate every published file in this repository.
//
//   node scripts/validate.mjs                 file checks (run on every PR)
//   node scripts/validate.mjs --live          also compare with the deployed server
//   node scripts/validate.mjs --submission    also require what OpenAI needs at submit time
//
// Exit 1 on any problem. External tools (mcp-publisher, claude plugin validate)
// run as separate CI steps; see .github/workflows/validate.yml.

import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as c from './checks.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = new Set(process.argv.slice(2));
const problems = [];

function readJson(rel) {
  try {
    return JSON.parse(readFileSync(join(root, rel), 'utf8'));
  } catch (e) {
    problems.push(`${rel}: ${e.code === 'ENOENT' ? 'missing' : `invalid JSON (${e.message})`}`);
    return null;
  }
}

const files = {
  server: readJson('server.json'),
  mcp: readJson('.mcp.json'),
  claude: readJson('.claude-plugin/plugin.json'),
  claudeMarket: readJson('.claude-plugin/marketplace.json'),
  codex: readJson('.codex-plugin/plugin.json'),
  cursor: readJson('.cursor-plugin/plugin.json'),
  gemini: readJson('gemini-extension.json'),
  antigravity: readJson('.antigravity-plugin/plugin.json'),
  antigravityMcp: readJson('mcp_config.json'),
  agentsMarket: readJson('.agents/plugins/marketplace.json'),
  openai: readJson('openai/.codex-plugin/plugin.json'),
  openaiMcp: readJson('openai/.mcp.json'),
};

if (files.server) problems.push(...c.checkServerJson(files.server));
if (files.mcp) problems.push(...c.checkRootMcpJson(files.mcp));
if (files.codex) problems.push(...c.checkCodexManifest(files.codex));
if (files.gemini) problems.push(...c.checkGeminiManifest(files.gemini));
if (files.antigravity) problems.push(...c.checkAntigravityManifest(files.antigravity));
if (files.antigravityMcp) problems.push(...c.checkAntigravityMcpConfig(files.antigravityMcp));
if (files.openaiMcp) problems.push(...c.checkOpenAIMcpJson(files.openaiMcp));
problems.push(...c.checkVersions({
  'server.json': files.server?.version,
  '.claude-plugin/plugin.json': files.claude?.version,
  '.codex-plugin/plugin.json': files.codex?.version,
  '.cursor-plugin/plugin.json': files.cursor?.version,
  'gemini-extension.json': files.gemini?.version,
  '.antigravity-plugin/plugin.json': files.antigravity?.version,
  'openai/.codex-plugin/plugin.json': files.openai?.version,
}));
problems.push(...c.checkPluginNames({
  '.claude-plugin/plugin.json': files.claude,
  '.codex-plugin/plugin.json': files.codex,
  '.cursor-plugin/plugin.json': files.cursor,
  'gemini-extension.json': files.gemini,
  '.antigravity-plugin/plugin.json': files.antigravity,
  'openai/.codex-plugin/plugin.json': files.openai,
}));

// Cursor reads mcp.json; Claude Code, Codex and Grok Build read .mcp.json.
// They must be byte-for-byte identical (so the checks on .mcp.json cover both).
// Read as text: a reformatted copy with the same JSON still counts as drift.
function readText(rel) {
  try {
    return readFileSync(join(root, rel), 'utf8');
  } catch {
    return null;
  }
}
problems.push(...c.checkMcpCopy(readText('.mcp.json'), readText('mcp.json')));

// Paths the manifests point at must be strings and exist. A missing or
// non-string value is reported, not skipped (and never reaches path.join,
// which throws on a non-string).
function checkPath(label, base, rel) {
  if (typeof rel !== 'string' || !rel) problems.push(`${label}: path is missing or not a string`);
  else if (!existsSync(join(root, base, rel))) problems.push(`${label}: "${rel}" does not exist`);
}
checkPath('.codex-plugin/plugin.json mcpServers', '.', files.codex?.mcpServers);
checkPath('.cursor-plugin/plugin.json logo', '.', files.cursor?.logo);
// Antigravity resolves the logo from the plugin root (the repo root), not from .antigravity-plugin/.
checkPath('.antigravity-plugin/plugin.json logo', '.', files.antigravity?.logo);
checkPath('openai skills', 'openai', files.openai?.skills);
checkPath('openai logo', 'openai', files.openai?.interface?.logo);
checkPath('openai composerIcon', 'openai', files.openai?.interface?.composerIcon);
for (const p of files.claudeMarket?.plugins ?? []) checkPath('.claude-plugin/marketplace.json source', '.', p.source);
for (const p of files.agentsMarket?.plugins ?? []) checkPath('.agents/plugins/marketplace.json source.path', '.', p.source?.path);

// Read like readJson: a missing README is a reported problem, not a crash
// that hides the problems collected so far.
let readme = null;
try {
  readme = readFileSync(join(root, 'README.md'), 'utf8');
} catch (e) {
  problems.push(`README.md: ${e.code === 'ENOENT' ? 'missing' : e.message}`);
}
if (readme !== null) problems.push(...c.checkReadme(readme));

if (files.openai) {
  problems.push(...c.checkOpenAIManifest(files.openai, { submission: args.has('--submission'), demoURL: process.env[c.DEMO_URL_ENV] }));
  for (const k of ['logo', 'composerIcon']) {
    const rel = files.openai.interface?.[k];
    if (rel && existsSync(join(root, 'openai', rel))) problems.push(...c.checkPng(`openai/${rel}`, readFileSync(join(root, 'openai', rel))));
  }
}

// Skills: at least one; each SKILL.md valid. OpenAI does not require a skill;
// this repository does, so the package always teaches the model how to use
// the tools, not only lists them.
const skillsDir = join(root, 'openai', 'skills');
const skills = existsSync(skillsDir) ? readdirSync(skillsDir).filter((d) => statSync(join(skillsDir, d)).isDirectory()) : [];
if (skills.length === 0) problems.push('openai/skills: at least one skill is required (a rule of this repository)');
for (const s of skills) {
  const f = join(skillsDir, s, 'SKILL.md');
  if (!existsSync(f)) problems.push(`openai/skills/${s}: missing SKILL.md`);
  else problems.push(...c.checkSkill(`openai/skills/${s}/SKILL.md`, readFileSync(f, 'utf8')));
}

if (args.has('--live')) {
  const get = async (url) => {
    const r = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!r.ok) throw new Error(`${url} -> HTTP ${r.status}`);
    return r.json();
  };
  try {
    const [prm, asMeta] = await Promise.all([
      get('https://api.zop.dev/.well-known/oauth-protected-resource/mcp-server'),
      get('https://api.zop.dev/.well-known/oauth-authorization-server'),
    ]);
    problems.push(...c.checkLive({ prm, asMeta }));
  } catch (e) {
    problems.push(`live: ${e.message}`);
  }
}

if (problems.length) {
  for (const p of problems) console.log(`::error::${p}`);
  console.log(`\n${problems.length} problem(s).`);
  process.exit(1);
}
console.log(`OK: all checks passed${args.has('--live') ? ' (with live server)' : ''}${args.has('--submission') ? ' (submission mode)' : ''}.`);
