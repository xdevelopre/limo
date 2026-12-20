import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';

const root = process.cwd();
const telegramSource = path.join(root, 'vendor/telegram-web-k');
const out = path.join(root, 'telegram');

await fs.rm(out, {recursive: true, force: true});
await fs.mkdir(out, {recursive: true});

// The upstream Vite build emits fresh entry/chunk files to dist; public contains
// static media, fonts, and worker assets. Copy public first and dist last so the
// freshly built index.html and hash-named chunks always win.
await fs.cp(path.join(telegramSource, 'public'), out, {recursive: true});

await fs.cp(path.join(telegramSource, 'dist'), out, {recursive: true});
await fs.copyFile(path.join(root, 'icon-192.png'), path.join(out, 'limo-icon-192.png'));
await fs.copyFile(path.join(root, 'icon-512.png'), path.join(out, 'limo-icon-512.png'));
await fs.copyFile(path.join(root, 'favicon.svg'), path.join(out, 'limo-favicon.svg'));
// Replace the bundled upstream mark used by the app shell with Limo's own logo.
await fs.copyFile(path.join(root, 'logo.svg'), path.join(out, 'assets/img/logo.svg'));

// The root LimoChat Apps screen now links to /telegram/. Keep the existing
// integrity-pinned service worker valid for that small HTML-only change.
const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const rootIndex = await fs.readFile(path.join(root, 'index.html'));
const integrityPath = path.join(root, 'release-integrity.json');
const integrity = JSON.parse(await fs.readFile(integrityPath, 'utf8'));
const indexHash = sha256(rootIndex);
if (integrity.files['./'] === undefined || integrity.files['./index.html'] === undefined) {
  throw new Error('Release integrity manifest is missing the root index entries.');
}
integrity.files['./'] = indexHash;
integrity.files['./index.html'] = indexHash;
const integrityBytes = Buffer.from(JSON.stringify(integrity, null, 2) + '\n');
await fs.writeFile(integrityPath, integrityBytes);
const swPath = path.join(root, 'sw.js');
let sw = await fs.readFile(swPath, 'utf8');
const integrityConstant = /const RELEASE_INTEGRITY_SHA256 = '[0-9a-f]{64}';/;
if (!integrityConstant.test(sw)) throw new Error('Could not find the root service-worker integrity constant.');
sw = sw.replace(integrityConstant, "const RELEASE_INTEGRITY_SHA256 = '" + sha256(integrityBytes) + "';");
await fs.writeFile(swPath, sw);

const index = await fs.readFile(path.join(out, 'index.html'), 'utf8');
if (!index.includes('<title>LimoChat</title>')) throw new Error('Packaged Web K index is missing the LimoChat title.');
if (!index.includes('./limo-favicon.svg')) throw new Error('Packaged Web K index is missing Limo favicon path.');
const manifest = JSON.parse(await fs.readFile(path.join(out, 'site.webmanifest'), 'utf8'));
if (manifest.name !== 'LimoChat' || manifest.scope !== './' || manifest.start_url !== './') {
  throw new Error('Packaged Web K PWA manifest did not retain the LimoChat name and relative path scope.');
}
for (const asset of ['index.html', 'site.webmanifest', 'assets/img/logo.svg', 'limo-icon-192.png', 'limo-icon-512.png', 'limo-favicon.svg']) {
  await fs.access(path.join(out, asset));
}
const outputFiles = await fs.readdir(out);
if (!outputFiles.some(name => name === 'sw.js' || /^sw-[A-Za-z0-9_-]+\\.js$/.test(name))) {
  throw new Error('Packaged Web K service-worker bundle is missing.');
}
console.log('PASS: packaged Telegram Web K into /telegram with relative GitHub Pages paths.');
