#!/usr/bin/env node
// Build the ZIP to upload at platform.openai.com/plugins.
//
//   node scripts/build-openai-zip.mjs               dist/zopdev-openai-<version>.zip
//   node scripts/build-openai-zip.mjs --submission  also require submit-time fields
//
// The plugin root is the ZIP root (OpenAI: exactly one plugin root, no sibling
// files). Validation runs first, so a ZIP is never built from a broken package.

import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const submission = process.argv.includes('--submission');

try {
  execFileSync(process.execPath, [join(root, 'scripts/validate.mjs'), ...(submission ? ['--submission'] : [])], { stdio: 'inherit' });
} catch {
  console.error('Not building the ZIP: fix the problems above first.');
  process.exit(1);
}

const { version } = JSON.parse(readFileSync(join(root, 'openai/.codex-plugin/plugin.json'), 'utf8'));
const out = join(root, 'dist', `zopdev-openai-${version}.zip`);
mkdirSync(join(root, 'dist'), { recursive: true });
rmSync(out, { force: true });

// -X drops extra file attributes; the exclude keeps macOS litter out.
execFileSync('zip', ['-r', '-X', '-q', out, '.', '-x', '*.DS_Store'], { cwd: join(root, 'openai'), stdio: 'inherit' });

const listing = execFileSync('unzip', ['-Z1', out], { encoding: 'utf8' }).trim().split('\n');
console.log(`Built ${out} (${listing.length} entries):\n  ${listing.join('\n  ')}`);
