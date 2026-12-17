import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, cpSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename } from 'node:path';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import * as c from './checks.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const json = (rel) => JSON.parse(readFileSync(join(root, rel), 'utf8'));
const clone = (o) => structuredClone(o);
const has = (problems, text) => assert.ok(problems.some((p) => p.includes(text)), `expected a problem containing "${text}", got:\n${problems.join('\n')}`);

const server = json('server.json');
const rootMcp = json('.mcp.json');
const gemini = json('gemini-extension.json');
const agy = json('.antigravity-plugin/plugin.json');
const agyMcp = json('mcp_config.json');
const openai = json('openai/.codex-plugin/plugin.json');
const openaiMcp = json('openai/.mcp.json');

test('the repository as committed passes every file check', () => {
  const out = execFileSync(process.execPath, [join(root, 'scripts/validate.mjs')], { encoding: 'utf8' });
  assert.match(out, /OK: all checks passed/);
});

// Run validate.mjs on a copy of the repository after `breakIt(dir)` changes it,
// so the wiring (which files are read, which flags pass through) is tested,
// not only the check functions.
function validateCopy(breakIt, flags = [], nodeArgs = () => [], env = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'zopdev-mcp-validate-'));
  try {
    cpSync(root, dir, { recursive: true, filter: (src) => !['.git', 'node_modules', 'dist'].includes(basename(src)) });
    breakIt(dir);
    try {
      return { ok: true, out: execFileSync(process.execPath, [...nodeArgs(dir), join(dir, 'scripts/validate.mjs'), ...flags], {
      encoding: 'utf8', env: { ...process.env, [c.DEMO_URL_ENV]: '', ...env },
    }) };
    } catch (e) {
      return { ok: false, out: e.stdout };
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
const editJson = (dir, rel, fn) => {
  const f = join(dir, rel);
  const o = JSON.parse(readFileSync(f, 'utf8'));
  fn(o);
  writeFileSync(f, JSON.stringify(o, null, 2));
};

test('validate.mjs: a version change in any one of the 7 manifests fails', () => {
  for (const rel of ['server.json', '.claude-plugin/plugin.json', '.codex-plugin/plugin.json', '.cursor-plugin/plugin.json', 'gemini-extension.json', '.antigravity-plugin/plugin.json', 'openai/.codex-plugin/plugin.json']) {
    const r = validateCopy((d) => editJson(d, rel, (o) => { o.version = '9.9.9'; }));
    assert.equal(r.ok, false, `${rel}: expected a failure`);
    assert.match(r.out, /versions differ/, rel);
    assert.match(r.out, new RegExp(rel.replace(/[.]/g, '\\.')), rel);
  }
});

test('validate.mjs: --submission takes the demo link from the environment, not the repo', () => {
  const none = () => {};
  let r = validateCopy(none);
  assert.equal(r.ok, true, r.out);
  r = validateCopy(none, ['--submission']);
  assert.equal(r.ok, false);
  assert.match(r.out, /OPENAI_DEMO_RECORDING_URL/);
  r = validateCopy(none, ['--submission'], () => [], { [c.DEMO_URL_ENV]: 'https://example.com/demo' });
  assert.equal(r.ok, true, r.out);
});

test('validate.mjs: a missing skills folder or SKILL.md fails', () => {
  let r = validateCopy((d) => rmSync(join(d, 'openai/skills'), { recursive: true }));
  assert.equal(r.ok, false);
  assert.match(r.out, /at least one skill is required/);
  r = validateCopy((d) => rmSync(join(d, 'openai/skills/zopdev-cloud-cost/SKILL.md')));
  assert.equal(r.ok, false);
  assert.match(r.out, /missing SKILL\.md/);
});

test('validate.mjs: a skills path outside the package fails', () => {
  const r = validateCopy((d) => editJson(d, 'openai/.codex-plugin/plugin.json', (o) => { o.skills = './../.claude/skills'; }));
  assert.equal(r.ok, false);
  assert.match(r.out, /skills must be "\.\/skills\/"/);
});

const fails = (r, re) => { assert.equal(r.ok, false, r.out); assert.match(r.out, re); };

test('validate.mjs: a missing or broken icon fails', () => {
  fails(validateCopy((d) => rmSync(join(d, 'openai/assets/logo.png'))), /openai logo: "\.\/assets\/logo\.png" does not exist/);
  fails(validateCopy((d) => writeFileSync(join(d, 'openai/assets/logo.png'), '<svg/>')), /openai\/\.\/assets\/logo\.png: not a PNG/);
});

test('validate.mjs: a manifest path that is missing or not a string fails, with an ::error:: line', () => {
  fails(validateCopy((d) => editJson(d, '.codex-plugin/plugin.json', (o) => { delete o.mcpServers; })), /::error::\.codex-plugin\/plugin\.json mcpServers: path is missing or not a string/);
  fails(validateCopy((d) => editJson(d, '.codex-plugin/plugin.json', (o) => { o.mcpServers = { zopdev: {} }; })), /::error::\.codex-plugin\/plugin\.json mcpServers: path is missing or not a string/);
  fails(validateCopy((d) => editJson(d, '.codex-plugin/plugin.json', (o) => { o.mcpServers = './other.json'; })), /mcpServers must be "\.\/\.mcp\.json"/);
});

test('validate.mjs: a marketplace source that is missing, not a string or not on disk fails', () => {
  fails(validateCopy((d) => editJson(d, '.claude-plugin/marketplace.json', (o) => { delete o.plugins[0].source; })), /::error::\.claude-plugin\/marketplace\.json source: path is missing or not a string/);
  fails(validateCopy((d) => editJson(d, '.claude-plugin/marketplace.json', (o) => { o.plugins[0].source = './nope'; })), /marketplace\.json source: "\.\/nope" does not exist/);
  fails(validateCopy((d) => editJson(d, '.agents/plugins/marketplace.json', (o) => { delete o.plugins[0].source.path; })), /::error::\.agents\/plugins\/marketplace\.json source\.path: path is missing or not a string/);
  fails(validateCopy((d) => editJson(d, '.agents/plugins/marketplace.json', (o) => { o.plugins[0].source = './'; })), /\.agents\/plugins\/marketplace\.json source\.path: path is missing or not a string/);
});

test('validate.mjs: a missing or broken manifest is reported, not read as empty', () => {
  fails(validateCopy((d) => rmSync(join(d, 'server.json'))), /::error::server\.json: missing/);
  fails(validateCopy((d) => writeFileSync(join(d, '.mcp.json'), '{')), /::error::\.mcp\.json: invalid JSON/);
});

test('validate.mjs: mcp.json (Cursor, Grok Build) is checked: url, extra keys, missing file', () => {
  fails(validateCopy((d) => editJson(d, 'mcp.json', (o) => { o.mcpServers.zopdev.url += '?x=1'; })), /::error::mcp\.json: url must be/);
  fails(validateCopy((d) => editJson(d, 'mcp.json', (o) => { o.mcpServers.zopdev.headers = { Authorization: 'x' }; })), /::error::mcp\.json: unknown key "headers"/);
  fails(validateCopy((d) => rmSync(join(d, 'mcp.json'))), /::error::mcp\.json: missing/);
});

test('validate.mjs: the Cursor manifest is named zopdev and its logo exists', () => {
  fails(validateCopy((d) => editJson(d, '.cursor-plugin/plugin.json', (o) => { o.name = 'zop'; })), /::error::\.cursor-plugin\/plugin\.json: name must be "zopdev"/);
  fails(validateCopy((d) => editJson(d, '.cursor-plugin/plugin.json', (o) => { o.logo = 'assets/nope.svg'; })), /\.cursor-plugin\/plugin\.json logo: "assets\/nope\.svg" does not exist/);
});

test('checkCursorMcpJson: real file passes; type, other keys, wrong url or name fail', () => {
  const m = json('mcp.json');
  assert.deepEqual(c.checkCursorMcpJson(m), []);
  has(c.checkCursorMcpJson({ mcpServers: { zopdev: { type: 'http', url: c.ENDPOINT } } }), 'unknown key "type"');
  has(c.checkCursorMcpJson({ mcpServers: { zopdev: { url: 'https://example.com' } } }), 'url must be');
  has(c.checkCursorMcpJson({ mcpServers: { other: { url: c.ENDPOINT } } }), 'expected one server named "zopdev"');
});

test('checkCursorManifest: real file passes; undocumented fields and a missing author fail', () => {
  const m = json('.cursor-plugin/plugin.json');
  assert.deepEqual(c.checkCursorManifest(m), []);
  for (const k of ['displayName', 'category', 'tags']) has(c.checkCursorManifest({ ...m, [k]: 'x' }), `"${k}" is not a documented plugin.json field`);
  has(c.checkCursorManifest({ ...m, author: {} }), 'author.name is required');
});

test('checkCodexManifest: real file passes; mcpServers, supportURL and icon paths checked', () => {
  const m = json('.codex-plugin/plugin.json');
  assert.deepEqual(c.checkCodexManifest(m), []);
  has(c.checkCodexManifest({ ...m, mcpServers: './mcp.json' }), 'mcpServers must be "./.mcp.json"');
  has(c.checkCodexManifest({ ...m, interface: { ...m.interface, supportURL: 'http://zop.dev' } }), 'supportURL must be an https URL');
  has(c.checkCodexManifest({ ...m, interface: { ...m.interface, logo: '../logo.png' } }), 'interface.logo must be a ./ path');
});

const listing = () => ({
  server: clone(server), claude: json('.claude-plugin/plugin.json'), claudeMarket: json('.claude-plugin/marketplace.json'),
  codex: json('.codex-plugin/plugin.json'), agentsMarket: json('.agents/plugins/marketplace.json'), cursor: json('.cursor-plugin/plugin.json'),
  gemini: clone(gemini), antigravity: clone(agy), openai: clone(openai),
});

test('checkListingText: real files pass', () => {
  assert.deepEqual(c.checkListingText(listing()), []);
});

test('checkListingText: each limit is enforced', () => {
  let x = listing(); x.server.description = 'a'.repeat(101); has(c.checkListingText(x), 'server.json: description is 101 characters, limit 100');
  x = listing(); x.server.title = 'a'.repeat(101); has(c.checkListingText(x), 'server.json: title is 101 characters, limit 100');
  x = listing(); x.codex.interface.shortDescription = x.openai.interface.shortDescription = 'a'.repeat(31);
  has(c.checkListingText(x), 'interface.shortDescription is 31 characters, limit 30');
  x = listing(); for (const k of ['claude', 'codex', 'cursor', 'gemini', 'antigravity', 'openai']) x[k].description = 'a'.repeat(161);
  x.claudeMarket.plugins[0].description = 'a'.repeat(161);
  has(c.checkListingText(x), '.antigravity-plugin/plugin.json: description is 161 characters, limit 160');
});

test('checkListingText: the brand, one description, one short description and one homepage', () => {
  let x = listing(); x.claude.displayName = 'ZopDev'; has(c.checkListingText(x), '.claude-plugin/plugin.json displayName must be "zopdev"');
  x = listing(); x.server.title = 'zopdev MCP'; has(c.checkListingText(x), 'server.json: title must be "zopdev"');
  x = listing(); x.cursor.description = 'Different.'; has(c.checkListingText(x), 'plugin description differs');
  x = listing(); x.codex.interface.shortDescription = 'Different'; has(c.checkListingText(x), 'interface.shortDescription differs');
  x = listing(); x.antigravity.homepage = 'https://zop.dev'; has(c.checkListingText(x), 'homepage differs');
});

test('checkListingText: keywords, starter prompts, Codex category and logo stay the same everywhere', () => {
  let x = listing(); x.cursor.keywords = ['other']; has(c.checkListingText(x), 'keywords differs');
  x = listing(); for (const k of ['claude', 'codex', 'cursor', 'antigravity', 'openai']) x[k].keywords = ['Cloud Cost'];
  has(c.checkListingText(x), 'keyword "Cloud Cost" must be lowercase kebab-case');
  x = listing(); x.antigravity.suggestedPrompts = ['Other']; has(c.checkListingText(x), 'starter prompts differs');
  x = listing(); x.agentsMarket.plugins[0].category = 'Productivity'; has(c.checkListingText(x), 'Codex category differs');
  x = listing(); x.cursor.logo = 'assets/other.png'; has(c.checkListingText(x), 'logo differs');
});

test('checkLogoCopy: same bytes pass; a different or missing copy fails', () => {
  const png = readFileSync(join(root, 'assets/logo.png'));
  assert.deepEqual(c.checkLogoCopy(png, Buffer.from(png)), []);
  has(c.checkLogoCopy(png, Buffer.from('x')), 'differs from assets/logo.png');
  has(c.checkLogoCopy(png, null), 'openai/assets/logo.png: missing');
  has(c.checkLogoCopy(null, png), 'assets/logo.png: missing');
});

test('validate.mjs: a changed openai/ logo copy is reported', () => {
  fails(validateCopy((d) => writeFileSync(join(d, 'openai/assets/logo.png'), 'x')), /::error::openai\/assets\/logo\.png: differs/);
});

test('checkBrand: the old spelling fails; zopdev, ZopNight and ZopDay pass', () => {
  assert.deepEqual(c.checkBrand({ 'a.json': 'zopdev runs ZopNight and ZopDay', 'b.json': null }), []);
  has(c.checkBrand({ 'README.md': '# ZopDev MCP' }), 'README.md: writes the brand as "ZopDev"');
});

test('validate.mjs: the old brand in a listing file is reported', () => {
  fails(validateCopy((d) => writeFileSync(join(d, 'README.md'), readFileSync(join(d, 'README.md'), 'utf8') + '\nZopDev\n')), /::error::README\.md: writes the brand as "ZopDev"/);
});

test('validate.mjs: a missing README is reported, not a crash', () => {
  fails(validateCopy((d) => rmSync(join(d, 'README.md'))), /::error::README\.md: missing/);
});

// --live with fetch replaced (node --import), so no network is needed.
const stubFetch = (body) => (dir) => {
  const f = join(dir, 'fetch-stub.mjs');
  writeFileSync(f, `globalThis.fetch = async (url) => { ${body} };`);
  return ['--import', `file://${f}`];
};

test('validate.mjs --live: a fetch error and drifted metadata are reported', () => {
  fails(validateCopy(() => {}, ['--live'], stubFetch("throw new Error('getaddrinfo ENOTFOUND api.zop.dev');")), /::error::live: getaddrinfo ENOTFOUND/);
  fails(validateCopy(() => {}, ['--live'], stubFetch("return { ok: false, status: 503, json: async () => ({}) };")), /::error::live: .* HTTP 503/);
  fails(validateCopy(() => {}, ['--live'], stubFetch("return { ok: true, json: async () => ({ resource: 'https://x/mcp', authorization_endpoint: 'x' }) };")), /live: protected-resource "resource" is https:\/\/x\/mcp/);
});

test('checkVersions: equal bare semver passes; drift and bad semver fail', () => {
  assert.deepEqual(c.checkVersions({ a: '1.2.3', b: '1.2.3' }), []);
  has(c.checkVersions({ a: '1.2.3', b: '1.2.4' }), 'versions differ');
  has(c.checkVersions({ a: '01.2.3' }), 'not bare semver');
  has(c.checkVersions({ a: 'v1.2.3' }), 'not bare semver');
  has(c.checkVersions({ a: undefined }), 'not bare semver');
});

test('checkServerJson: real file passes', () => assert.deepEqual(c.checkServerJson(server), []));

test('checkServerJson: a renamed registry entry fails (the registry can never rename)', () => {
  has(c.checkServerJson({ ...clone(server), name: 'dev.zop/other' }), 'name must stay');
});

test('checkServerJson: an Authorization header fails (clients would prompt for it)', () => {
  const s = clone(server);
  s.remotes[0].headers = [{ name: 'Authorization', isSecret: true, description: 'Bearer token' }];
  has(c.checkServerJson(s), 'headers must be empty');
});

test('checkServerJson: a remote accepts only type, url and headers', () => {
  const s = clone(server);
  s.remotes[0].variables = { token: { isSecret: true } };
  s.remotes[0].apiKey = 'x';
  const p = c.checkServerJson(s);
  has(p, 'server.json: unknown key "remotes[0].variables"');
  has(p, 'server.json: unknown key "remotes[0].apiKey"');
});

test('checkServerJson: wrong url, wrong transport and extra remotes fail', () => {
  const s = clone(server);
  s.remotes[0].url = 'https://api.stage.zop.dev/mcp-server';
  s.remotes[0].type = 'sse';
  has(c.checkServerJson(s), 'remote url must be');
  has(c.checkServerJson(s), 'streamable-http');
  has(c.checkServerJson({ ...clone(server), remotes: [server.remotes[0], server.remotes[0]] }), 'exactly 1 remote');
  has(c.checkServerJson({ ...clone(server), remotes: undefined }), 'exactly 1 remote');
});

test('checkRootMcpJson: real file passes; wrong name, url, type or headers fail', () => {
  assert.deepEqual(c.checkRootMcpJson(rootMcp), []);
  has(c.checkRootMcpJson({ mcpServers: { zop: rootMcp.mcpServers.zopdev } }), 'one server named "zopdev"');
  has(c.checkRootMcpJson({ mcpServers: { zopdev: { ...rootMcp.mcpServers.zopdev, url: c.OPENAI_ENDPOINT } } }), 'url must be');
  has(c.checkRootMcpJson({ mcpServers: { zopdev: { ...rootMcp.mcpServers.zopdev, type: 'sse' } } }), 'type must be "http"');
  has(c.checkRootMcpJson({ mcpServers: { zopdev: { ...rootMcp.mcpServers.zopdev, headers: { Authorization: 'x' } } } }), 'headers');
});

test('checkGeminiManifest: real file passes; wrong server, url, oauth or extra keys fail', () => {
  assert.deepEqual(c.checkGeminiManifest(gemini), []);
  const z = gemini.mcpServers.zopdev;
  has(c.checkGeminiManifest({ ...gemini, mcpServers: { zop: z } }), 'one server named "zopdev"');
  has(c.checkGeminiManifest({ ...gemini, mcpServers: { zopdev: { ...z, url: c.OPENAI_ENDPOINT } } }), 'url must be');
  has(c.checkGeminiManifest({ ...gemini, mcpServers: { zopdev: { ...z, type: 'sse' } } }), 'type must be "http"');
  has(c.checkGeminiManifest({ ...gemini, mcpServers: { zopdev: { httpUrl: c.ENDPOINT, oauth: z.oauth } } }), 'unknown key "httpUrl"');
  has(c.checkGeminiManifest({ ...gemini, mcpServers: { zopdev: { ...z, headers: { Authorization: 'x' } } } }), 'unknown key "headers"');
  has(c.checkGeminiManifest({ ...gemini, mcpServers: { zopdev: { ...z, oauth: { enabled: false } } } }), 'oauth.enabled must be true');
  has(c.checkGeminiManifest({ ...gemini, mcpServers: { zopdev: { ...z, oauth: { enabled: true, clientSecret: 'x' } } } }), 'unknown key "oauth.clientSecret"');
  has(c.checkGeminiManifest({ ...gemini, excludeTools: ['x'] }), 'unknown top-level key "excludeTools"');
  has(c.checkGeminiManifest({ ...gemini, description: ' ' }), 'description is required');
});

test('validate.mjs: a broken Gemini manifest is reported', () => {
  fails(validateCopy((d) => editJson(d, 'gemini-extension.json', (o) => { o.name = 'zop'; })), /::error::gemini-extension\.json: name must be "zopdev"/);
  fails(validateCopy((d) => editJson(d, 'gemini-extension.json', (o) => { o.mcpServers.zopdev.url = 'https://x'; })), /::error::gemini-extension\.json: url must be/);
  fails(validateCopy((d) => rmSync(join(d, 'gemini-extension.json'))), /::error::gemini-extension\.json: missing/);
});

test('checkAntigravityMcpConfig: real file passes; wrong name, url or extra keys fail', () => {
  assert.deepEqual(c.checkAntigravityMcpConfig(agyMcp), []);
  const z = agyMcp.mcpServers.zopdev;
  has(c.checkAntigravityMcpConfig({ mcpServers: { zop: z } }), 'one server named "zopdev"');
  has(c.checkAntigravityMcpConfig({ mcpServers: { zopdev: z, other: z } }), 'one server named "zopdev"');
  has(c.checkAntigravityMcpConfig({ mcpServers: { zopdev: { url: c.OPENAI_ENDPOINT } } }), 'url must be');
  has(c.checkAntigravityMcpConfig({ mcpServers: { zopdev: { ...z, headers: { Authorization: 'x' } } } }), 'unknown key "headers"');
  has(c.checkAntigravityMcpConfig({ mcpServers: { zopdev: { ...z, type: 'http' } } }), 'unknown key "type"');
});

test('checkAntigravityManifest: real file passes; schema, required fields, author, prompts and extra keys checked', () => {
  assert.deepEqual(c.checkAntigravityManifest(agy), []);
  has(c.checkAntigravityManifest({ ...agy, $schema: 'https://x' }), '$schema must be');
  for (const k of ['displayName', 'description', 'logo']) has(c.checkAntigravityManifest({ ...agy, [k]: ' ' }), `${k} is required`);
  has(c.checkAntigravityManifest({ ...agy, author: { name: 'zopdev', url: 'http://zop.dev' } }), 'author needs a name and an https url');
  has(c.checkAntigravityManifest({ ...agy, author: { url: 'https://zop.dev' } }), 'author needs a name and an https url');
  has(c.checkAntigravityManifest({ ...agy, suggestedPrompts: [] }), 'suggestedPrompts must be 1 to 3 strings');
  has(c.checkAntigravityManifest({ ...agy, suggestedPrompts: ['a', 'b', 'c', 'd'] }), 'suggestedPrompts must be 1 to 3 strings');
  has(c.checkAntigravityManifest({ ...agy, suggestedPrompts: ['a', 1] }), 'suggestedPrompts must be 1 to 3 strings');
  has(c.checkAntigravityManifest({ ...agy, mcpServers: {} }), 'unknown top-level key "mcpServers"');
});

test('validate.mjs: a broken Antigravity manifest or mcp_config.json is reported', () => {
  fails(validateCopy((d) => editJson(d, '.antigravity-plugin/plugin.json', (o) => { o.name = 'zop'; })), /::error::\.antigravity-plugin\/plugin\.json: name must be "zopdev"/);
  fails(validateCopy((d) => editJson(d, '.antigravity-plugin/plugin.json', (o) => { o.logo = 'assets/nope.svg'; })), /\.antigravity-plugin\/plugin\.json logo: "assets\/nope\.svg" does not exist/);
  fails(validateCopy((d) => editJson(d, 'mcp_config.json', (o) => { o.mcpServers.zopdev.url = 'https://x'; })), /::error::mcp_config\.json: url must be/);
  fails(validateCopy((d) => rmSync(join(d, 'mcp_config.json'))), /::error::mcp_config\.json: missing/);
  fails(validateCopy((d) => rmSync(join(d, '.antigravity-plugin'), { recursive: true })), /::error::\.antigravity-plugin\/plugin\.json: missing/);
});

test('checkOpenAIMcpJson: real file passes', () => assert.deepEqual(c.checkOpenAIMcpJson(openaiMcp), []));

test('checkOpenAIMcpJson: the compact URL fails (guideline 6.2.b: no generic executor)', () => {
  const m = clone(openaiMcp);
  m.mcpServers.zopdev.url = c.ENDPOINT;
  has(c.checkOpenAIMcpJson(m), 'codemode=false');
});

test('checkOpenAIMcpJson: missing or wrong auth fails', () => {
  const noAuth = clone(openaiMcp);
  delete noAuth.mcpServers.zopdev.extensions;
  has(c.checkOpenAIMcpJson(noAuth), 'auth is required');

  const bad = clone(openaiMcp);
  Object.assign(bad.mcpServers.zopdev.extensions['com.openai'].auth, {
    type: 'none', authorizationUrl: 'http://api.zop.dev/oauth/authorize', tokenUrl: undefined, client: { mode: 'cimd', clientId: 'x' },
  });
  const p = c.checkOpenAIMcpJson(bad);
  has(p, 'auth.type must be "oauth"');
  has(p, 'authorizationUrl must be');
  has(p, 'tokenUrl must be');
  has(p, 'holds only "mode"');
});

test('checkOpenAIMcpJson: headers and a second server fail', () => {
  const h = clone(openaiMcp);
  h.mcpServers.zopdev.headers = { Authorization: 'Bearer x' };
  has(c.checkOpenAIMcpJson(h), 'do not support server headers');
  has(c.checkOpenAIMcpJson({ mcpServers: { zopdev: openaiMcp.mcpServers.zopdev, other: {} } }), 'exactly one server');
});

test('checkPluginNames: every manifest is named zopdev', () => {
  assert.deepEqual(c.checkPluginNames({ a: { name: 'zopdev' } }), []);
  has(c.checkPluginNames({ a: { name: 'zop' } }), 'name must be "zopdev"');
  has(c.checkPluginNames({ a: null }), 'name must be "zopdev"');
});

test('checkReadme: the release sync markers and Tools row are required', () => {
  const ok = `${c.ENDPOINT}\n| **Tools** | 375 |\n<!-- TOOLS:START x -->\n<!-- TOOLS:END -->`;
  assert.deepEqual(c.checkReadme(ok), []);
  has(c.checkReadme(ok.replace('<!-- TOOLS:START x -->', '')), 'TOOLS:START');
  has(c.checkReadme(ok.replace('<!-- TOOLS:END -->', '')), 'TOOLS:END');
  has(c.checkReadme(ok.replace('| **Tools** | 375 |', '')), 'Tools** |" summary row');
  has(c.checkReadme(ok.replace(c.ENDPOINT, '')), 'does not mention');
});

test('checkOpenAIManifest: real manifest passes outside submission mode', () => {
  assert.deepEqual(c.checkOpenAIManifest(openai), []);
});

test('checkOpenAIManifest: the demo video comes from the environment at submit time', () => {
  assert.deepEqual(c.checkOpenAIManifest(openai), []);
  assert.deepEqual(c.checkOpenAIManifest(openai, { submission: true, demoURL: 'https://example.com/demo' }), []);
  has(c.checkOpenAIManifest(openai, { submission: true }), c.DEMO_URL_ENV);
  has(c.checkOpenAIManifest(openai, { submission: true, demoURL: 'http://example.com/demo' }), c.DEMO_URL_ENV);
  // The repository file must never carry the link: it is public.
  const m = clone(openai);
  m.extensions['com.openai'].review.demo_recording_url = 'https://example.com/demo';
  has(c.checkOpenAIManifest(m), 'keep review.demo_recording_url out of the repository');
});

test('checkOpenAIManifest: listing limits are enforced at their exact boundaries', () => {
  const ok = clone(openai);
  ok.interface.displayName = 'x'.repeat(30);
  ok.interface.shortDescription = 'y'.repeat(30);
  ok.interface.longDescription = 'z'.repeat(4000);
  ok.interface.developerName = 'd'.repeat(80);
  ok.description = 'e'.repeat(4000);
  ok.interface.defaultPrompt = ['p'.repeat(128)];
  ok.interface.capabilities = ['c'.repeat(120)];
  ok.author = { name: 'n'.repeat(120), email: `${'m'.repeat(312)}@zop.dev`, url: `https://zop.dev/${'u'.repeat(2032)}` };
  ok.homepage = `https://zop.dev/${'h'.repeat(2032)}`;
  ok.interface.supportURL = `https://zop.dev/${'s'.repeat(1008)}`;
  assert.deepEqual(c.checkOpenAIManifest(ok), []);

  const m = clone(openai);
  m.interface.displayName = 'x'.repeat(31);
  m.interface.shortDescription = 'y'.repeat(31);
  m.interface.longDescription = 'z'.repeat(4001);
  m.interface.developerName = 'd'.repeat(81);
  m.description = 'e'.repeat(4001);
  m.author = { name: 'n'.repeat(121), email: `${'m'.repeat(313)}@zop.dev`, url: `https://zop.dev/${'u'.repeat(2033)}` };
  m.homepage = `https://zop.dev/${'h'.repeat(2033)}`;
  m.interface.supportURL = `https://zop.dev/${'s'.repeat(1009)}`;
  const p = c.checkOpenAIManifest(m);
  has(p, 'displayName is 31 characters, limit 30');
  has(p, 'shortDescription is 31');
  has(p, 'longDescription is 4001');
  has(p, 'developerName is 81');
  has(p, 'description is 4001');
  has(p, 'author.name is 121 characters, limit 120');
  has(p, 'author.email is 321 characters, limit 320');
  has(p, 'author.url is 2049 characters, limit 2048');
  has(p, 'homepage is 2049 characters, limit 2048');
  has(p, 'interface.supportURL is 1025 characters, limit 1024');
});

test('checkOpenAIManifest: required fields and URLs', () => {
  const m = clone(openai);
  delete m.interface.supportURL;
  m.interface.termsOfServiceURL = 'http://zop.dev/terms';
  delete m.interface.category;
  m.interface.capabilities = 'Read';
  m.name = 'ZopDev';
  m.mcpServers = './mcp.json';
  const p = c.checkOpenAIManifest(m);
  has(p, 'supportURL must be an HTTPS URL');
  has(p, 'termsOfServiceURL must be an HTTPS URL');
  has(p, 'category is required');
  has(p, 'capabilities is required');
  has(p, 'name "ZopDev"');
  has(p, 'mcpServers must be');
});

test('checkOpenAIManifest: starter prompts (count, length, mentions, duplicates)', () => {
  const m = clone(openai);
  m.interface.defaultPrompt = ['a', 'A ', '@zopdev show cost', 'x'.repeat(129)];
  const p = c.checkOpenAIManifest(m);
  has(p, 'at most 3 defaultPrompt');
  has(p, 'must not @mention');
  has(p, 'must be unique');
  has(p, 'must be 1-128 characters');
});

test('checkOpenAIManifest: brand colours need 2:1 contrast', () => {
  const m = clone(openai);
  m.interface.brandColor = '#FFFF00';
  m.interface.brandColorDark = '#222222';
  const p = c.checkOpenAIManifest(m);
  has(p, 'brandColor needs 2:1 contrast against #FFFFFF');
  has(p, 'brandColorDark needs 2:1 contrast against #212121');
  m.interface.brandColor = 'blue';
  has(c.checkOpenAIManifest(m), 'must be #RRGGBB');
});

test('checkOpenAIManifest: exactly 5 positive and 3 negative cases, with their fields', () => {
  const m = clone(openai);
  m.extensions['com.openai'].review.test_cases.positive.pop();
  m.extensions['com.openai'].review.test_cases.negative.push({ description: 'd', prompt: 'p' });
  m.extensions['com.openai'].review.test_cases.positive[0].tools_triggered = '';
  m.extensions['com.openai'].review.test_cases.negative[0].prompt = '';
  const p = c.checkOpenAIManifest(m);
  has(p, 'exactly 5 positive');
  has(p, 'exactly 3 negative');
  has(p, 'positive case 1 needs tools_triggered');
  has(p, 'negative case 1 needs prompt');
});

test('checkOpenAIManifest: review and publication at the top level are refused', () => {
  const m = clone(openai);
  m.review = m.extensions['com.openai'].review;
  m.publication = m.extensions['com.openai'].publication;
  delete m.extensions;
  const p = c.checkOpenAIManifest(m);
  has(p, 'review must be under extensions["com.openai"]');
  has(p, 'publication must be under extensions["com.openai"]');
  has(p, 'exactly 5 positive');
});

test('checkOpenAIManifest: credentials and reviewer notes in the package are refused', () => {
  const m = clone(openai);
  m.extensions['com.openai'].review.test_credentials = { user: 'x' };
  m.extensions['com.openai'].review.reviewer_instructions = 'log in as demo';
  const p = c.checkOpenAIManifest(m);
  has(p, '"test_credentials" is rejected');
  has(p, '"reviewer_instructions" is rejected');
});

test('checkOpenAIManifest: keywords, capabilities, author.url and prompt types', () => {
  const ok = clone(openai);
  ok.keywords = Array.from({ length: 25 }, (_, n) => `k${n}`);
  ok.interface.capabilities = Array.from({ length: 20 }, (_, n) => `cap ${n}`);
  assert.deepEqual(c.checkOpenAIManifest(ok), []);

  const m = clone(openai);
  m.keywords = Array.from({ length: 26 }, (_, n) => `k${n}`);
  m.interface.capabilities = Array.from({ length: 21 }, (_, n) => `cap ${n}`);
  m.author.url = 'http://zop.dev';
  m.interface.defaultPrompt = [42];
  let p = c.checkOpenAIManifest(m);
  has(p, 'at most 25 keywords, got 26');
  has(p, 'at most 20 capabilities');
  has(p, 'author.url must be HTTPS');
  has(p, 'defaultPrompt 1 must be 1-128 characters');

  const bad = clone(openai);
  bad.interface.capabilities = ['', 'two\nlines', 'x'.repeat(121), 7];
  p = c.checkOpenAIManifest(bad);
  for (const n of [1, 2, 3, 4]) has(p, `capability ${n} must be one line, 1-120 characters`);
});

test('checkOpenAIManifest: homepage must be HTTPS when set', () => {
  const m = clone(openai);
  m.homepage = 'http://zop.dev';
  has(c.checkOpenAIManifest(m), 'homepage must be HTTPS');
  delete m.homepage;
  assert.deepEqual(c.checkOpenAIManifest(m), []);
});

test('checkCodexManifest: mcpServers is pinned to ./.mcp.json', () => {
  assert.deepEqual(c.checkCodexManifest(json('.codex-plugin/plugin.json')), []);
  has(c.checkCodexManifest({ mcpServers: './x.json' }), 'mcpServers must be "./.mcp.json"');
  has(c.checkCodexManifest({}), 'mcpServers must be "./.mcp.json"');
});

test('mcp.json server entries: only known keys are allowed (fail closed)', () => {
  const r = clone(rootMcp);
  r.mcpServers.zopdev.bearer_token_env_var = 'ZOPDEV_TOKEN';
  r.mcpServers.zopdev.http_headers = { Authorization: 'x' };
  let p = c.checkRootMcpJson(r);
  has(p, '.mcp.json: unknown key "bearer_token_env_var"');
  has(p, '.mcp.json: unknown key "http_headers"');

  const o = clone(openaiMcp);
  o.mcpServers.zopdev.env_http_headers = { Authorization: 'TOKEN' };
  o.mcpServers.zopdev.extensions.other = {};
  o.mcpServers.zopdev.extensions['com.openai'].apiKey = 'x';
  p = c.checkOpenAIMcpJson(o);
  has(p, 'openai/.mcp.json: unknown key "env_http_headers"');
  has(p, 'openai/.mcp.json: unknown key "extensions.other"');
  has(p, 'openai/.mcp.json: unknown key "extensions.com.openai.apiKey"');

  const a = clone(openaiMcp);
  a.mcpServers.zopdev.extensions['com.openai'].auth.clientSecret = 'x';
  a.mcpServers.zopdev.extensions['com.openai'].auth.bearer_token = 'y';
  p = c.checkOpenAIMcpJson(a);
  has(p, 'openai/.mcp.json: unknown key "extensions.com.openai.auth.clientSecret"');
  has(p, 'openai/.mcp.json: unknown key "extensions.com.openai.auth.bearer_token"');

  const t = clone(openaiMcp);
  t.mcpServers.zopdev.type = 'http';
  assert.deepEqual(c.checkOpenAIMcpJson(t), []);
});

test('checkOpenAIManifest: package paths stay inside openai/', () => {
  const m = clone(openai);
  m.skills = './../.claude/skills';
  m.interface.logo = './../assets/logo.png';
  m.interface.composerIcon = './assets/../../x.png';
  let p = c.checkOpenAIManifest(m);
  has(p, 'skills must be "./skills/"');
  has(p, 'interface.logo must be a ./ path inside the package');
  has(p, 'interface.composerIcon must be a ./ path inside the package');
  delete m.skills;
  p = c.checkOpenAIManifest(m);
  has(p, 'skills must be "./skills/"');
});

test('checkSkill: front matter with name and description', () => {
  assert.deepEqual(c.checkSkill('s', '---\nname: a-b\ndescription: does x\n---\nbody'), []);
  has(c.checkSkill('s', 'no front matter'), 'YAML front matter');
  has(c.checkSkill('s', '---\ndescription: x\n---\n'), 'needs name');
  has(c.checkSkill('s', '---\nname: A B\ndescription: x\n---\n'), 'lowercase');
  has(c.checkSkill('s', '---\nname: a\n---\n'), 'needs description');
});

test('checkSkill: Windows line endings and a file that ends at the closing --- pass', () => {
  assert.deepEqual(c.checkSkill('s', '---\r\nname: a-b\r\ndescription: does x\r\n---\r\nbody\r\n'), []);
  assert.deepEqual(c.checkSkill('s', '---\nname: a-b\ndescription: does x\n---'), []);
  has(c.checkSkill('s', '---\r\ndescription: x\r\n---\r\n'), 'needs name');
});

test('checkPng: real logo passes; non-square, tiny and non-PNG fail', () => {
  assert.deepEqual(c.checkPng('logo', readFileSync(join(root, 'openai/assets/logo.png'))), []);
  const png = (w, h) => {
    const b = Buffer.alloc(24);
    Buffer.from('89504e470d0a1a0a', 'hex').copy(b, 0);
    b.writeUInt32BE(w, 16);
    b.writeUInt32BE(h, 20);
    return b;
  };
  has(c.checkPng('x', png(100, 50)), 'must be square');
  has(c.checkPng('x', png(32, 32)), 'at least 48x48');
  has(c.checkPng('x', png(5000, 5000)), 'at most 4096');
  has(c.checkPng('x', Buffer.from('<svg/>')), 'not a PNG');
});

test('checkLive: matches the deployed server; drift fails', () => {
  const asMeta = {
    authorization_endpoint: c.AUTHORIZATION_URL, token_endpoint: c.TOKEN_URL,
    client_id_metadata_document_supported: true, code_challenge_methods_supported: ['S256'],
  };
  assert.deepEqual(c.checkLive({ prm: { resource: c.ENDPOINT }, asMeta }), []);
  const p = c.checkLive({
    prm: { resource: 'https://api.zop.dev/mcp' },
    asMeta: { ...asMeta, token_endpoint: 'https://x/token', client_id_metadata_document_supported: false, code_challenge_methods_supported: [] },
  });
  has(p, 'protected-resource');
  has(p, 'token_endpoint');
  has(p, 'Client ID Metadata Documents');
  has(p, 'S256');
});

test('contrast: black on white is 21:1, same colour is 1:1', () => {
  assert.equal(Math.round(c.contrast('#000000', '#FFFFFF')), 21);
  assert.equal(c.contrast('#123456', '#123456'), 1);
});
