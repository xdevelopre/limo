import fs from 'node:fs/promises';
import path from 'node:path';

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

const index = await fs.readFile(path.join(out, 'index.html'), 'utf8');
if (!index.includes('<title>LimoChat</title>')) throw new Error('Packaged Web K index is missing the LimoChat title.');
if (!index.includes('../favicon.svg')) throw new Error('Packaged Web K index is missing Limo favicon path.');
const manifest = JSON.parse(await fs.readFile(path.join(out, 'site.webmanifest'), 'utf8'));
if (manifest.name !== 'LimoChat' || manifest.scope !== './' || manifest.start_url !== './') {
  throw new Error('Packaged Web K PWA manifest did not retain the LimoChat name and relative path scope.');
}
for (const asset of ['index.html', 'site.webmanifest', 'sw.js', 'assets/img/logo.svg']) {
  await fs.access(path.join(out, asset));
}
console.log('PASS: packaged Telegram Web K into /telegram with relative GitHub Pages paths.');
