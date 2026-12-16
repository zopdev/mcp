#!/usr/bin/env node
// Build the ZIP to upload at platform.openai.com/plugins.
//
//   node scripts/build-openai-zip.mjs               dist/zopdev-openai-<version>.zip
//   node scripts/build-openai-zip.mjs --submission  also require submit-time fields
//
// --submission builds the ZIP that is uploaded to OpenAI. It reads the demo video
// link from OPENAI_DEMO_RECORDING_URL and writes it into the ZIP's copy of
// .codex-plugin/plugin.json only (review.demo_recording_url). The link is never
// written to the repository, and the public release ZIP (built without
// --submission) never has it.
//
// The plugin root is the ZIP root (OpenAI: exactly one plugin root, no sibling
// files). Validation runs first, so a ZIP is never built from a broken package.

import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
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

// The submission ZIP is built from a copy of openai/ with the demo link added, so
// the repository file is never touched.
let src = join(root, 'openai');
let stage;
if (submission) {
  stage = mkdtempSync(join(tmpdir(), 'zopdev-openai-'));
  cpSync(src, stage, { recursive: true });
  const manifest = join(stage, '.codex-plugin/plugin.json');
  const m = JSON.parse(readFileSync(manifest, 'utf8'));
  m.extensions['com.openai'].review.demo_recording_url = process.env.OPENAI_DEMO_RECORDING_URL;
  writeFileSync(manifest, `${JSON.stringify(m, null, 2)}\n`);
  src = stage;
}

// -X drops extra file attributes; the exclude keeps macOS litter out.
try {
  execFileSync('zip', ['-r', '-X', '-q', out, '.', '-x', '*.DS_Store'], { cwd: src, stdio: 'inherit' });
} finally {
  if (stage) rmSync(stage, { recursive: true, force: true });
}

const listing = execFileSync('unzip', ['-Z1', out], { encoding: 'utf8' }).trim().split('\n');
console.log(`Built ${out} (${listing.length} entries):\n  ${listing.join('\n  ')}`);
