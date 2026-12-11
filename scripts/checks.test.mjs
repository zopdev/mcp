import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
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
const openai = json('openai/.codex-plugin/plugin.json');
const openaiMcp = json('openai/.mcp.json');

test('the repository as committed passes every file check', () => {
  const out = execFileSync(process.execPath, [join(root, 'scripts/validate.mjs')], { encoding: 'utf8' });
  assert.match(out, /OK: all checks passed/);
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

test('checkOpenAIManifest: submission mode requires the demo video', () => {
  has(c.checkOpenAIManifest(openai, { submission: true }), 'demo_recording_url');
  const m = clone(openai);
  m.review.demo_recording_url = 'https://example.com/demo';
  assert.deepEqual(c.checkOpenAIManifest(m, { submission: true }), []);
});

test('checkOpenAIManifest: listing limits are enforced at their exact boundaries', () => {
  const ok = clone(openai);
  ok.interface.displayName = 'x'.repeat(30);
  ok.interface.shortDescription = 'y'.repeat(30);
  assert.deepEqual(c.checkOpenAIManifest(ok), []);

  const m = clone(openai);
  m.interface.displayName = 'x'.repeat(31);
  m.interface.shortDescription = 'y'.repeat(31);
  m.interface.longDescription = 'z'.repeat(4001);
  m.interface.developerName = 'd'.repeat(81);
  m.description = 'e'.repeat(1025);
  const p = c.checkOpenAIManifest(m);
  has(p, 'displayName is 31 characters, limit 30');
  has(p, 'shortDescription is 31');
  has(p, 'longDescription is 4001');
  has(p, 'developerName is 81');
  has(p, 'description is 1025');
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
  m.review.test_cases.positive.pop();
  m.review.test_cases.negative.push({ description: 'd', prompt: 'p' });
  m.review.test_cases.positive[0].tools_triggered = '';
  m.review.test_cases.negative[0].prompt = '';
  const p = c.checkOpenAIManifest(m);
  has(p, 'exactly 5 positive');
  has(p, 'exactly 3 negative');
  has(p, 'positive case 1 needs tools_triggered');
  has(p, 'negative case 1 needs prompt');
});

test('checkOpenAIManifest: credentials in the package are refused', () => {
  const m = clone(openai);
  m.review.test_credentials = { user: 'x' };
  has(c.checkOpenAIManifest(m), '"test_credentials" is rejected');
});

test('checkTestCaseTools: unknown tool names fail; null skips', () => {
  const known = new Set(['list_organisations', 'get_cost_by_provider', 'get_recommendations', 'list_tagging_violations', 'list_cloud_accounts', 'list_budgets', 'create_budget']);
  assert.deepEqual(c.checkTestCaseTools(openai, known), []);
  assert.deepEqual(c.checkTestCaseTools(openai, null), []);
  known.delete('create_budget');
  has(c.checkTestCaseTools(openai, known), 'unknown tool "create_budget"');
});

test('checkSkill: front matter with name and description', () => {
  assert.deepEqual(c.checkSkill('s', '---\nname: a-b\ndescription: does x\n---\nbody'), []);
  has(c.checkSkill('s', 'no front matter'), 'YAML front matter');
  has(c.checkSkill('s', '---\ndescription: x\n---\n'), 'needs name');
  has(c.checkSkill('s', '---\nname: A B\ndescription: x\n---\n'), 'lowercase');
  has(c.checkSkill('s', '---\nname: a\n---\n'), 'needs description');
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
