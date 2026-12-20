import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

// This deterministic helper runs only on the migration preview branch.\nconst manifestPath = 'release-integrity.json';
const workerPath = 'sw.js';
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));

if (!manifest || manifest.algorithm !== 'SHA-256' || !manifest.files || typeof manifest.files !== 'object') {
  throw new Error('Unsupported or malformed release-integrity.json');
}

const sha256 = value => createHash('sha256').update(value).digest('hex');
const refreshed = {};

for (const asset of Object.keys(manifest.files)) {
  const relative = asset === './' ? 'index.html' : asset.replace(/^\.\//, '').split('?')[0];
  const absolute = path.resolve(relative);
  const bytes = readFileSync(absolute);
  const digest = sha256(bytes);
  manifest.files[asset] = digest;
  refreshed[asset] = digest;
}

const serialized = JSON.stringify(manifest, null, 2) + '\n';
writeFileSync(manifestPath, serialized, 'utf8');

const worker = readFileSync(workerPath, 'utf8');
const integrityLine = /const RELEASE_INTEGRITY_SHA256 = '[a-f0-9]{64}';/;
if (!integrityLine.test(worker)) {
  throw new Error('Could not locate RELEASE_INTEGRITY_SHA256 in sw.js');
}
const updatedWorker = worker.replace(
  integrityLine,
  `const RELEASE_INTEGRITY_SHA256 = '${sha256(Buffer.from(serialized, 'utf8'))}';`,
);
writeFileSync(workerPath, updatedWorker, 'utf8');

console.log(`Refreshed ${Object.keys(refreshed).length} SHA-256 entries for release ${manifest.release} (${manifest.buildId}).`);
for (const [asset, digest] of Object.entries(refreshed)) console.log(`${digest}  ${asset}`);
