// Checks for the files in this repository. Every check is a pure function over
// already-read data and returns a list of problems (empty = pass), so the tests
// can feed it broken input without touching the disk.
//
// Why these checks exist, in one line each:
// - server.json on `main` is what the zopnight release job publishes to the MCP
//   registry, where a published version can never be changed.
// - The plugin manifests, .mcp.json and the README must name the same server.
// - openai/ is the ChatGPT/Codex directory package; its limits come from
//   https://developers.openai.com/plugins/deploy/submission.md

export const ENDPOINT = 'https://api.zop.dev/mcp-server';
export const OPENAI_ENDPOINT = `${ENDPOINT}?codemode=false`;
export const REGISTRY_NAME = 'dev.zop/zopdev-mcp';
export const SERVER_KEY = 'zopdev';
export const AUTHORIZATION_URL = 'https://api.zop.dev/oauth/authorize';
export const TOKEN_URL = 'https://api.zop.dev/oauth/token';

const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const PLUGIN_NAME = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const isHttps = (u) => typeof u === 'string' && /^https:\/\/[^\s@]+$/.test(u);
const str = (v) => typeof v === 'string' && v.trim() !== '';
// Keys of obj outside the allow-list, as problems. Missing obj = none.
function unknownKeys(file, obj, allowed, prefix = '') {
  if (!obj || typeof obj !== 'object') return [];
  return Object.keys(obj).filter((k) => !allowed.includes(k)).map((k) => `${file}: unknown key "${prefix}${k}" on the zopdev server entry`);
}

// A ./ path with no .. segment, so it cannot point outside openai/ (the ZIP root).
const insidePackage = (v) => str(v) && v.startsWith('./') && !v.split(/[\\/]/).includes('..');

// --- versions ---------------------------------------------------------------

// checkVersions: every versioned manifest carries the same bare semver. The
// release sync writes them all at once; a hand edit to one is the drift this
// catches.
export function checkVersions(versions) {
  const problems = [];
  for (const [file, v] of Object.entries(versions)) {
    if (!SEMVER.test(v ?? '')) problems.push(`${file}: version "${v}" is not bare semver (x.y.z)`);
  }
  const distinct = [...new Set(Object.values(versions))];
  if (distinct.length > 1) {
    problems.push(`versions differ: ${Object.entries(versions).map(([f, v]) => `${f}=${v}`).join(', ')}`);
  }
  return problems;
}

// --- server.json (MCP registry entry) ---------------------------------------

export function checkServerJson(s) {
  const p = [];
  // The registry can never rename or reuse a published name.
  if (s?.name !== REGISTRY_NAME) p.push(`server.json: name must stay "${REGISTRY_NAME}", got "${s?.name}"`);
  const remotes = Array.isArray(s?.remotes) ? s.remotes : [];
  if (remotes.length !== 1) p.push(`server.json: expected exactly 1 remote, got ${remotes.length}`);
  remotes.forEach((r, n) => p.push(...unknownKeys('server.json', r, ['type', 'url', 'headers'], `remotes[${n}].`)));
  for (const r of remotes) {
    if (r.type !== 'streamable-http') p.push(`server.json: remote type must be "streamable-http", got "${r.type}"`);
    if (r.url !== ENDPOINT) p.push(`server.json: remote url must be ${ENDPOINT}, got ${r.url}`);
    // A header with no value makes registry clients ask the user for it (VS Code
    // turns it into a password prompt) even though OAuth needs no input.
    if (Array.isArray(r.headers) && r.headers.length > 0) {
      p.push('server.json: remotes[].headers must be empty; OAuth needs no header, and a declared header makes clients prompt for it');
    }
  }
  return p;
}

// --- .mcp.json files ---------------------------------------------------------

export function checkRootMcpJson(m) {
  const p = [];
  const servers = Object.keys(m?.mcpServers ?? {});
  if (servers.length !== 1 || servers[0] !== SERVER_KEY) {
    p.push(`.mcp.json: expected one server named "${SERVER_KEY}", got [${servers.join(', ')}]`);
    return p;
  }
  const s = m.mcpServers[SERVER_KEY];
  p.push(...unknownKeys('.mcp.json', s, ['type', 'url']));
  if (s.type !== 'http') p.push(`.mcp.json: type must be "http", got "${s.type}"`);
  if (s.url !== ENDPOINT) p.push(`.mcp.json: url must be ${ENDPOINT}, got ${s.url}`);
  if (s.headers && Object.keys(s.headers).length) p.push('.mcp.json: must not carry headers');
  return p;
}

// Gemini CLI reads gemini-extension.json at the repo root. Same server and
// endpoint as .mcp.json, in Gemini's own shape: httpUrl (Streamable HTTP) and
// OAuth discovery turned on. Fail closed on any other key, as the other files do.
export function checkGeminiManifest(m) {
  const f = 'gemini-extension.json';
  const p = [];
  p.push(...Object.keys(m ?? {}).filter((k) => !['name', 'version', 'description', 'mcpServers'].includes(k)).map((k) => `${f}: unknown top-level key "${k}"`));
  if (!str(m?.description)) p.push(`${f}: description is required (the extension gallery shows it)`);
  const servers = Object.keys(m?.mcpServers ?? {});
  if (servers.length !== 1 || servers[0] !== SERVER_KEY) {
    p.push(`${f}: expected one server named "${SERVER_KEY}", got [${servers.join(', ')}]`);
    return p;
  }
  const s = m.mcpServers[SERVER_KEY];
  p.push(...unknownKeys(f, s, ['httpUrl', 'oauth']));
  if (s?.httpUrl !== ENDPOINT) p.push(`${f}: httpUrl must be ${ENDPOINT}, got ${s?.httpUrl}`);
  p.push(...unknownKeys(f, s?.oauth, ['enabled'], 'oauth.'));
  if (s?.oauth?.enabled !== true) p.push(`${f}: oauth.enabled must be true`);
  return p;
}

// Antigravity reads mcp_config.json at the plugin root (it ignores .mcp.json).
// Only the url: sign-in uses the server's OAuth discovery, so no oauth block,
// client secret or header belongs here.
export function checkAntigravityMcpConfig(m) {
  const f = 'mcp_config.json';
  const servers = Object.keys(m?.mcpServers ?? {});
  if (servers.length !== 1 || servers[0] !== SERVER_KEY) return [`${f}: expected one server named "${SERVER_KEY}", got [${servers.join(', ')}]`];
  const s = m.mcpServers[SERVER_KEY];
  const p = unknownKeys(f, s, ['url']);
  if (s?.url !== ENDPOINT) p.push(`${f}: url must be ${ENDPOINT}, got ${s?.url}`);
  return p;
}

// .antigravity-plugin/plugin.json: the fields the Antigravity Marketplace
// requires (name, displayName, description, version, logo, author) plus up to
// 3 suggestedPrompts. Fail closed on any other key.
export const ANTIGRAVITY_SCHEMA = 'https://antigravity.google/schemas/v1/plugin.json';
export function checkAntigravityManifest(m) {
  const f = '.antigravity-plugin/plugin.json';
  const allowed = ['$schema', 'name', 'displayName', 'version', 'description', 'logo', 'suggestedPrompts', 'author', 'homepage', 'repository', 'license', 'keywords'];
  const p = Object.keys(m ?? {}).filter((k) => !allowed.includes(k)).map((k) => `${f}: unknown top-level key "${k}"`);
  if (m?.$schema !== ANTIGRAVITY_SCHEMA) p.push(`${f}: $schema must be ${ANTIGRAVITY_SCHEMA}`);
  for (const k of ['displayName', 'description', 'logo']) if (!str(m?.[k])) p.push(`${f}: ${k} is required (the Marketplace shows it)`);
  if (!str(m?.author?.name) || !isHttps(m?.author?.url)) p.push(`${f}: author needs a name and an https url`);
  const prompts = m?.suggestedPrompts;
  if (!Array.isArray(prompts) || prompts.length < 1 || prompts.length > 3 || !prompts.every(str)) p.push(`${f}: suggestedPrompts must be 1 to 3 strings`);
  return p;
}

export function checkOpenAIMcpJson(m) {
  const p = [];
  const servers = Object.keys(m?.mcpServers ?? {});
  if (servers.length !== 1 || servers[0] !== SERVER_KEY) {
    p.push(`openai/.mcp.json: expected exactly one server named "${SERVER_KEY}", got [${servers.join(', ')}]`);
    return p;
  }
  const s = m.mcpServers[SERVER_KEY];
  // Allow-list, so a credential in any other key (Codex config has
  // bearer_token_env_var, http_headers, env_http_headers) fails closed.
  p.push(...unknownKeys('openai/.mcp.json', s, ['url', 'type', 'extensions']));
  p.push(...unknownKeys('openai/.mcp.json', s.extensions, ['com.openai'], 'extensions.'));
  p.push(...unknownKeys('openai/.mcp.json', s.extensions?.['com.openai'], ['auth'], 'extensions.com.openai.'));
  // The full tool list: OpenAI guideline 6.2.b refuses a generic executor
  // (zop_search + zop_read), which is what the default URL may serve.
  if (s.url !== OPENAI_ENDPOINT) p.push(`openai/.mcp.json: url must be ${OPENAI_ENDPOINT}, got ${s.url}`);
  if (s.headers && Object.keys(s.headers).length) {
    p.push('openai/.mcp.json: public submissions do not support server headers');
  }
  const auth = s.extensions?.['com.openai']?.auth;
  if (!auth) {
    p.push('openai/.mcp.json: extensions["com.openai"].auth is required');
    return p;
  }
  // Only the fields this package uses. OpenAI documents more optional ones
  // (resource, baseScopes, oidc*); add one here on purpose when it is needed.
  p.push(...unknownKeys('openai/.mcp.json', auth, ['type', 'authorizationUrl', 'tokenUrl', 'client'], 'extensions.com.openai.auth.'));
  if (auth.type !== 'oauth') p.push(`openai/.mcp.json: auth.type must be "oauth", got "${auth.type}"`);
  if (auth.authorizationUrl !== AUTHORIZATION_URL) p.push(`openai/.mcp.json: authorizationUrl must be ${AUTHORIZATION_URL}`);
  if (auth.tokenUrl !== TOKEN_URL) p.push(`openai/.mcp.json: tokenUrl must be ${TOKEN_URL}`);
  if (auth.client?.mode !== 'cimd') p.push(`openai/.mcp.json: client.mode must be "cimd", got "${auth.client?.mode}"`);
  if (auth.client && Object.keys(auth.client).some((k) => k !== 'mode')) {
    p.push('openai/.mcp.json: for cimd, the client object holds only "mode"');
  }
  return p;
}

// --- Claude / Codex plugin manifests ----------------------------------------

// The Codex plugin at the repo root attaches the server through this file.
export function checkCodexManifest(m) {
  if (m?.mcpServers !== './.mcp.json') return ['.codex-plugin/plugin.json: mcpServers must be "./.mcp.json"'];
  return [];
}

// mcp.json (Cursor) must be an exact copy of .mcp.json (the other plugins).
// A missing .mcp.json is already reported by its own read; only mcp.json's
// absence is reported here.
export function checkMcpCopy(rootMcp, cursorMcp) {
  if (cursorMcp === null) return ['mcp.json: missing (Cursor reads it; it must be a copy of .mcp.json)'];
  if (rootMcp !== null && rootMcp !== cursorMcp) return ['mcp.json: differs from .mcp.json; the two must be identical (Cursor reads mcp.json, the other plugins read .mcp.json)'];
  return [];
}

export function checkPluginNames(manifests) {
  const p = [];
  for (const [file, m] of Object.entries(manifests)) {
    if (m?.name !== SERVER_KEY) p.push(`${file}: name must be "${SERVER_KEY}", got "${m?.name}"`);
  }
  return p;
}

// --- README ------------------------------------------------------------------

// The release sync rewrites the block between the TOOLS markers and the
// **Tools** summary row. Without them it fails at release time, after the
// deploy, so the problem has to be caught here.
export function checkReadme(text) {
  const p = [];
  if (!text.includes('<!-- TOOLS:START')) p.push('README.md: missing "<!-- TOOLS:START" marker');
  if (!text.includes('<!-- TOOLS:END -->')) p.push('README.md: missing "<!-- TOOLS:END -->" marker');
  if (!/\|\s*\*\*Tools\*\*\s*\|[^|]*\|/.test(text)) p.push('README.md: missing the "| **Tools** |" summary row');
  if (!text.includes(ENDPOINT)) p.push(`README.md: does not mention ${ENDPOINT}`);
  return p;
}

// --- OpenAI package ------------------------------------------------------------

// Limits from the OpenAI submission reference (listing metadata and review
// tables). `submission` adds what is only required at submit time.
// The demo video link stays out of this public repository: the build adds it to the
// ZIP's copy of plugin.json from OPENAI_DEMO_RECORDING_URL (build-openai-zip.mjs
// --submission), and the public release ZIP is built without it.
export const DEMO_URL_ENV = 'OPENAI_DEMO_RECORDING_URL';

export function checkOpenAIManifest(m, { submission = false, demoURL } = {}) {
  const p = [];
  const f = 'openai/.codex-plugin/plugin.json';
  const max = (label, v, n) => {
    if (!str(v)) p.push(`${f}: ${label} is required`);
    else if ([...v].length > n) p.push(`${f}: ${label} is ${[...v].length} characters, limit ${n}`);
  };

  if (!PLUGIN_NAME.test(m?.name ?? '') || m.name.length > 64) p.push(`${f}: name "${m?.name}" must be lowercase letters, digits and single hyphens, at most 64`);
  // Optional fields: checked only when set.
  const upTo = (label, v, n) => {
    if (typeof v === 'string' && [...v].length > n) p.push(`${f}: ${label} is ${[...v].length} characters, limit ${n}`);
  };
  max('description', m?.description, 4000);
  max('author.name', m?.author?.name, 120);
  upTo('author.email', m?.author?.email, 320);
  if (m?.author?.url !== undefined && !isHttps(m.author.url)) p.push(`${f}: author.url must be HTTPS`);
  upTo('author.url', m?.author?.url, 2048);
  if (m?.homepage !== undefined && !isHttps(m.homepage)) p.push(`${f}: homepage must be HTTPS`);
  upTo('homepage', m?.homepage, 2048);
  if (m?.mcpServers !== './.mcp.json') p.push(`${f}: mcpServers must be "./.mcp.json"`);
  // Pinned like mcpServers: the ZIP holds only openai/, and validate.mjs checks
  // the skills in openai/skills, so any other value ships a path that is not there.
  if (m?.skills !== './skills/') p.push(`${f}: skills must be "./skills/"`);
  if (Array.isArray(m?.keywords) && m.keywords.length > 25) p.push(`${f}: at most 25 keywords, got ${m.keywords.length}`);

  const i = m?.interface ?? {};
  max('interface.displayName', i.displayName, 30);
  max('interface.shortDescription', i.shortDescription, 30);
  max('interface.longDescription', i.longDescription, 4000);
  max('interface.developerName', i.developerName, 80);
  if (!str(i.category)) p.push(`${f}: interface.category is required`);
  for (const k of ['displayName', 'shortDescription', 'developerName']) {
    if (str(i[k]) && /\n/.test(i[k])) p.push(`${f}: interface.${k} must be one line`);
  }
  if (!Array.isArray(i.capabilities)) p.push(`${f}: interface.capabilities is required (use [] for none)`);
  else {
    if (i.capabilities.length > 20) p.push(`${f}: at most 20 capabilities`);
    i.capabilities.forEach((c, n) => { if (!str(c) || c.length > 120 || /\n/.test(c)) p.push(`${f}: capability ${n + 1} must be one line, 1-120 characters`); });
  }
  for (const k of ['websiteURL', 'supportURL', 'privacyPolicyURL', 'termsOfServiceURL']) {
    if (!isHttps(i[k])) p.push(`${f}: interface.${k} must be an HTTPS URL (required for MCP review)`);
    upTo(`interface.${k}`, i[k], 1024);
  }
  const prompts = i.defaultPrompt === undefined ? [] : [].concat(i.defaultPrompt);
  if (prompts.length > 3) p.push(`${f}: at most 3 defaultPrompt entries`);
  prompts.forEach((x, n) => {
    if (!str(x) || x.length > 128) p.push(`${f}: defaultPrompt ${n + 1} must be 1-128 characters`);
    if (/@\w/.test(x ?? '')) p.push(`${f}: defaultPrompt ${n + 1} must not @mention a server`);
  });
  const norm = prompts.map((x) => String(x).normalize('NFKC').replace(/\s+/g, ' ').trim().toLowerCase());
  if (new Set(norm).size !== norm.length) p.push(`${f}: defaultPrompt entries must be unique`);
  for (const [k, bg] of [['brandColor', '#FFFFFF'], ['brandColorDark', '#212121']]) {
    if (i[k] === undefined) continue;
    if (!/^#[0-9A-Fa-f]{6}$/.test(i[k])) p.push(`${f}: interface.${k} must be #RRGGBB`);
    else if (contrast(i[k], bg) < 2) p.push(`${f}: interface.${k} needs 2:1 contrast against ${bg}, has ${contrast(i[k], bg).toFixed(2)}`);
  }
  for (const k of ['logo', 'composerIcon']) {
    if (!insidePackage(i[k])) p.push(`${f}: interface.${k} must be a ./ path inside the package`);
  }

  // Credentials and reviewer notes go in the dashboard, never in the ZIP.
  for (const k of ['test_credentials', 'reviewer_instructions']) {
    if (JSON.stringify(m ?? {}).includes(`"${k}"`)) p.push(`${f}: "${k}" is rejected in the package; enter it in the dashboard`);
  }

  // OpenAI reads review and publication only under extensions["com.openai"],
  // in both package formats; at the top level they are not imported.
  for (const k of ['review', 'publication']) {
    if (m?.[k] !== undefined) p.push(`${f}: ${k} must be under extensions["com.openai"], not at the top level`);
  }
  const oa = m?.extensions?.['com.openai'] ?? {};
  const tc = oa.review?.test_cases ?? {};
  const pos = tc.positive ?? [];
  const neg = tc.negative ?? [];
  if (pos.length !== 5) p.push(`${f}: initial MCP review needs exactly 5 positive test cases, got ${pos.length}`);
  if (neg.length !== 3) p.push(`${f}: initial MCP review needs exactly 3 negative test cases, got ${neg.length}`);
  pos.forEach((c, n) => {
    for (const k of ['description', 'prompt', 'tools_triggered', 'expected_behavior']) {
      if (!str(c?.[k])) p.push(`${f}: positive case ${n + 1} needs ${k}`);
    }
    if (str(c?.description) && c.description.length > 4000) p.push(`${f}: positive case ${n + 1} description over 4000 characters`);
  });
  neg.forEach((c, n) => {
    for (const k of ['description', 'prompt']) if (!str(c?.[k])) p.push(`${f}: negative case ${n + 1} needs ${k}`);
  });

  if (oa.review && 'demo_recording_url' in oa.review) {
    p.push(`${f}: keep review.demo_recording_url out of the repository; set ${DEMO_URL_ENV} and build with --submission`);
  }
  if (submission && !isHttps(demoURL)) {
    p.push(`${DEMO_URL_ENV} (HTTPS video walkthrough, reviewer-accessible) is required to submit; the build writes it to review.demo_recording_url in the ZIP`);
  }
  return p;
}

// A SKILL.md needs YAML front matter with name and description.
export function checkSkill(file, text) {
  // \r?\n: a SKILL.md saved with Windows line endings is still valid. The
  // closing --- may also be the last line of the file.
  const m = /^---\r?\n([\s\S]*?)\r?\n---(\r?\n|$)/.exec(text);
  if (!m) return [`${file}: must start with YAML front matter between --- lines`];
  const p = [];
  const name = /^name:\s*(.+)$/m.exec(m[1])?.[1]?.trim();
  const desc = /^description:\s*(.+)$/m.exec(m[1])?.[1]?.trim();
  if (!name) p.push(`${file}: front matter needs name`);
  else if (!PLUGIN_NAME.test(name)) p.push(`${file}: name "${name}" must be lowercase letters, digits and hyphens`);
  if (!desc) p.push(`${file}: front matter needs description`);
  return p;
}

// Icons must be square and at least 48x48 (PNG checked from its IHDR header).
export function checkPng(file, buf) {
  const sig = '89504e470d0a1a0a';
  if (!buf || buf.length < 24 || buf.subarray(0, 8).toString('hex') !== sig) return [`${file}: not a PNG file`];
  const w = buf.readUInt32BE(16);
  const h = buf.readUInt32BE(20);
  const p = [];
  if (w !== h) p.push(`${file}: icon must be square, is ${w}x${h}`);
  if (w < 48 || h < 48) p.push(`${file}: icon must be at least 48x48, is ${w}x${h}`);
  if (w > 4096 || h > 4096) p.push(`${file}: icon must be at most 4096 px, is ${w}x${h}`);
  if (buf.length > 5 * 1024 * 1024) p.push(`${file}: icon must be at most 5 MiB`);
  return p;
}

// --- live server ---------------------------------------------------------------

// The repo must describe the server that is actually deployed.
export function checkLive({ prm, asMeta }) {
  const p = [];
  if (prm?.resource !== ENDPOINT) p.push(`live: protected-resource "resource" is ${prm?.resource}, repo says ${ENDPOINT}`);
  if (asMeta?.authorization_endpoint !== AUTHORIZATION_URL) p.push(`live: authorization_endpoint is ${asMeta?.authorization_endpoint}, openai/.mcp.json says ${AUTHORIZATION_URL}`);
  if (asMeta?.token_endpoint !== TOKEN_URL) p.push(`live: token_endpoint is ${asMeta?.token_endpoint}, openai/.mcp.json says ${TOKEN_URL}`);
  if (asMeta?.client_id_metadata_document_supported !== true) p.push('live: server no longer advertises Client ID Metadata Documents, but openai/.mcp.json uses client.mode "cimd"');
  if (!(asMeta?.code_challenge_methods_supported ?? []).includes('S256')) p.push('live: PKCE S256 is not advertised');
  return p;
}

// --- helpers -----------------------------------------------------------------

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}
