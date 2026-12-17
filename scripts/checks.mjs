// Checks for the files in this repository. Every check is a pure function over
// already-read data and returns a list of problems (empty = pass), so the tests
// can feed it broken input without touching the disk.
//
// Why these checks exist, in one line each:
// - server.json on `main` is what the zopnight release job publishes to the MCP
//   registry, where a published version can never be changed.
// - The plugin manifests, .mcp.json and the README must name the same server.
// - Every listing file shows one brand, one copy set and one homepage, each
//   text within the limit of the surface that shows it (CONTRIBUTING.md).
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
// endpoint as .mcp.json: type "http" (Streamable HTTP) with url, and OAuth
// discovery turned on. Gemini CLI's validator reports httpUrl as deprecated in
// favour of url with type "http", so httpUrl fails here. Fail closed on any other key, as the other files do.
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
  p.push(...unknownKeys(f, s, ['type', 'url', 'oauth']));
  if (s?.type !== 'http') p.push(`${f}: type must be "http", got "${s?.type}"`);
  if (s?.url !== ENDPOINT) p.push(`${f}: url must be ${ENDPOINT}, got ${s?.url}`);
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
// It also carries the listing fields OpenAI requires of a plugin (supportURL,
// logo, composerIcon), the same as the openai/ package.
export function checkCodexManifest(m) {
  const f = '.codex-plugin/plugin.json';
  const p = [];
  if (m?.mcpServers !== './.mcp.json') p.push(`${f}: mcpServers must be "./.mcp.json"`);
  if (!isHttps(m?.interface?.supportURL)) p.push(`${f}: interface.supportURL must be an https URL`);
  for (const k of ['logo', 'composerIcon']) if (!insidePackage(m?.interface?.[k])) p.push(`${f}: interface.${k} must be a ./ path inside the repository`);
  return p;
}

// mcp.json at the repo root: read by Cursor and Grok Build (one plugin format).
// Their documented remote-server entry is the url alone, so no type key here
// (.mcp.json keeps type "http", which Claude Code documents). Fail closed on any
// other key, so a header or credential cannot slip in.
export function checkCursorMcpJson(m) {
  const f = 'mcp.json';
  const servers = Object.keys(m?.mcpServers ?? {});
  if (servers.length !== 1 || servers[0] !== SERVER_KEY) return [`${f}: expected one server named "${SERVER_KEY}", got [${servers.join(', ')}]`];
  const s = m.mcpServers[SERVER_KEY];
  const p = unknownKeys(f, s, ['url']);
  if (s?.url !== ENDPOINT) p.push(`${f}: url must be ${ENDPOINT}, got ${s?.url}`);
  return p;
}

// .cursor-plugin/plugin.json: only the fields the plugin reference documents
// (https://docs.grok.com/build/agents-window/reference/plugins; cursor.com/docs/plugins
// redirects there). displayName, category and tags are not plugin.json fields:
// category and tags belong to marketplace.json entries.
export const CURSOR_FIELDS = ['name', 'description', 'version', 'author', 'homepage', 'repository', 'license', 'keywords', 'logo',
  'rules', 'agents', 'skills', 'commands', 'hooks', 'mcpServers', 'variables'];
export function checkCursorManifest(m) {
  const f = '.cursor-plugin/plugin.json';
  const p = Object.keys(m ?? {}).filter((k) => !CURSOR_FIELDS.includes(k)).map((k) => `${f}: "${k}" is not a documented plugin.json field`);
  if (!str(m?.author?.name)) p.push(`${f}: author.name is required`);
  return p;
}

export function checkPluginNames(manifests) {
  const p = [];
  for (const [file, m] of Object.entries(manifests)) {
    if (m?.name !== SERVER_KEY) p.push(`${file}: name must be "${SERVER_KEY}", got "${m?.name}"`);
  }
  return p;
}

// --- listing text --------------------------------------------------------------

// One brand, one copy set, one homepage across every listing file, each text
// within the limit of the surface that shows it. CONTRIBUTING.md § Listing text
// names the source of each limit.
export const BRAND = 'zopdev';
const KEYWORD = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const LIMITS = {
  registryTitle: 100, // MCP registry server.schema.json: title maxLength
  registryDescription: 100, // MCP registry server.schema.json: description maxLength
  shortDescription: 30, // OpenAI plugin listing: interface.shortDescription
  displayName: 30, // OpenAI plugin listing: interface.displayName
  pluginDescription: 160, // Antigravity: description, 120-160 characters recommended
};

// The single logo and the openai/ package's copy of it must be the same bytes.
export function checkLogoCopy(main, copy) {
  if (main === null) return ['assets/logo.png: missing (every manifest and the README use it)'];
  if (copy === null) return ['openai/assets/logo.png: missing (the ZIP is built from openai/ alone, so it needs its own copy)'];
  return Buffer.compare(main, copy) === 0 ? [] : ['openai/assets/logo.png: differs from assets/logo.png; copy the file again'];
}

// The old spelling must not come back in a file a directory shows.
export function checkBrand(texts) {
  return Object.entries(texts).filter(([, t]) => typeof t === 'string' && /ZopDev/.test(t))
    .map(([file]) => `${file}: writes the brand as "ZopDev"; use "${BRAND}"`);
}

export function checkListingText(x) {
  const p = [];
  const len = (v) => [...(v ?? '')].length;
  const max = (label, v, n) => { if (len(v) > n) p.push(`${label} is ${len(v)} characters, limit ${n}`); };
  max('server.json: title', x.server?.title, LIMITS.registryTitle);
  max('server.json: description', x.server?.description, LIMITS.registryDescription);
  max('.codex-plugin/plugin.json: interface.shortDescription', x.codex?.interface?.shortDescription, LIMITS.shortDescription);
  max('.codex-plugin/plugin.json: interface.displayName', x.codex?.interface?.displayName, LIMITS.displayName);
  max('.antigravity-plugin/plugin.json: description', x.antigravity?.description, LIMITS.pluginDescription);
  if (x.server?.title !== BRAND) p.push(`server.json: title must be "${BRAND}", got "${x.server?.title}"`);

  // The brand wherever a name is shown.
  const names = {
    '.claude-plugin/plugin.json displayName': x.claude?.displayName,
    '.claude-plugin/plugin.json author.name': x.claude?.author?.name,
    '.claude-plugin/marketplace.json owner.name': x.claudeMarket?.owner?.name,
    '.codex-plugin/plugin.json author.name': x.codex?.author?.name,
    '.codex-plugin/plugin.json interface.displayName': x.codex?.interface?.displayName,
    '.codex-plugin/plugin.json interface.developerName': x.codex?.interface?.developerName,
    '.agents/plugins/marketplace.json interface.displayName': x.agentsMarket?.interface?.displayName,
    '.cursor-plugin/plugin.json author.name': x.cursor?.author?.name,
    '.antigravity-plugin/plugin.json displayName': x.antigravity?.displayName,
    '.antigravity-plugin/plugin.json author.name': x.antigravity?.author?.name,
    'openai/.codex-plugin/plugin.json interface.displayName': x.openai?.interface?.displayName,
    'openai/.codex-plugin/plugin.json interface.developerName': x.openai?.interface?.developerName,
  };
  for (const [label, v] of Object.entries(names)) if (v !== BRAND) p.push(`${label} must be "${BRAND}", got "${v}"`);

  // One plugin description, one short description, one homepage.
  const same = (what, entries) => {
    const distinct = [...new Set(Object.values(entries))];
    if (distinct.length > 1) p.push(`${what} differs: ${Object.entries(entries).map(([f, v]) => `${f}=${JSON.stringify(v)}`).join(', ')}`);
  };
  same('plugin description', {
    '.claude-plugin/plugin.json': x.claude?.description,
    '.claude-plugin/marketplace.json plugins[0]': x.claudeMarket?.plugins?.[0]?.description,
    '.codex-plugin/plugin.json': x.codex?.description,
    '.cursor-plugin/plugin.json': x.cursor?.description,
    'gemini-extension.json': x.gemini?.description,
    '.antigravity-plugin/plugin.json': x.antigravity?.description,
    'openai/.codex-plugin/plugin.json': x.openai?.description,
  });
  same('interface.shortDescription', {
    '.codex-plugin/plugin.json': x.codex?.interface?.shortDescription,
    'openai/.codex-plugin/plugin.json': x.openai?.interface?.shortDescription,
  });
  same('keywords', Object.fromEntries(['claude', 'codex', 'cursor', 'antigravity', 'openai'].map((k) => [k, JSON.stringify(x[k]?.keywords)])));
  for (const k of x.openai?.keywords ?? []) if (!KEYWORD.test(k)) p.push(`keyword "${k}" must be lowercase kebab-case`);
  same('starter prompts', {
    '.codex-plugin/plugin.json interface.defaultPrompt': JSON.stringify(x.codex?.interface?.defaultPrompt),
    '.antigravity-plugin/plugin.json suggestedPrompts': JSON.stringify(x.antigravity?.suggestedPrompts),
    'openai/.codex-plugin/plugin.json interface.defaultPrompt': JSON.stringify(x.openai?.interface?.defaultPrompt),
  });
  same('Codex category', {
    '.codex-plugin/plugin.json': x.codex?.interface?.category,
    '.agents/plugins/marketplace.json': x.agentsMarket?.plugins?.[0]?.category,
    'openai/.codex-plugin/plugin.json': x.openai?.interface?.category,
  });
  same('logo', { '.cursor-plugin/plugin.json': x.cursor?.logo, '.antigravity-plugin/plugin.json': x.antigravity?.logo, '.codex-plugin/plugin.json': x.codex?.interface?.logo?.replace(/^\.\//, '') });
  same('homepage', {
    '.claude-plugin/plugin.json': x.claude?.homepage,
    '.codex-plugin/plugin.json': x.codex?.homepage,
    '.cursor-plugin/plugin.json': x.cursor?.homepage,
    '.antigravity-plugin/plugin.json': x.antigravity?.homepage,
    'openai/.codex-plugin/plugin.json': x.openai?.homepage,
  });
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
