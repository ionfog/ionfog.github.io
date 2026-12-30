/**
 * Static Integrity Verifier — IONFOG Kinetic 3D Scrollytelling v3
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];

function walk(dir, results = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === '.git') continue;
      walk(full, results);
    } else {
      results.push(full);
    }
  }
  return results;
}

// 1. Syntax check all .js and .mjs files
const jsFiles = walk(ROOT).filter((f) => f.endsWith('.js') || f.endsWith('.mjs'));
for (const file of jsFiles) {
  try {
    execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
  } catch (err) {
    errors.push(`Syntax error in ${path.relative(ROOT, file)}: ${err.stderr?.toString() || err.message}`);
  }
}

// 2. Verify index.html local asset paths & unique IDs
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const assetRegex = /(?:href|src)="(\.\/[^"]+)"/g;
let match;
while ((match = assetRegex.exec(html)) !== null) {
  const abs = path.join(ROOT, match[1].replace(/^\.\//, ''));
  if (!fs.existsSync(abs)) {
    errors.push(`Missing local asset referenced in index.html: ${match[1]}`);
  }
}

const idRegex = /\bid="([^"]+)"/g;
const seenIds = new Set();
while ((match = idRegex.exec(html)) !== null) {
  if (seenIds.has(match[1])) errors.push(`Duplicate id in index.html: "${match[1]}"`);
  seenIds.add(match[1]);
}

// 3. Ensure no stale references to deleted v2 files
for (const stale of ['monograph.js', 'webgl-monolith.js', 'harmonic-bench.js', 'plate-01.png']) {
  if (html.includes(stale)) errors.push(`Stale v2 reference found in index.html: ${stale}`);
}

// 4. Import data/showcase.js cleanly in Node
try {
  const mod = await import(pathToFileURL(path.join(ROOT, 'data/showcase.js')).href);
  if (!mod.IDENTITY?.name || !Array.isArray(mod.STAGES) || mod.STAGES.length !== 5 || !Array.isArray(mod.CHAPTERS)) {
    errors.push('data/showcase.js missing required exports.');
  }
} catch (err) {
  errors.push(`Failed to import data/showcase.js: ${err.message}`);
}

if (errors.length > 0) {
  console.error('Verification FAILED:');
  for (const e of errors) console.error(' -', e);
  process.exit(1);
}

console.log(`Verification PASSED (${jsFiles.length} JS/MJS files, ${seenIds.size} unique HTML IDs, showcase data valid, zero stale refs).`);
