import fs from 'node:fs';
import path from 'node:path';

const root = process.env.WEBK_SOURCE || 'webk-src';
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const write = (file, value) => fs.writeFileSync(path.join(root, file), value);

const vitePath = 'vite.config.ts';
let vite = read(vitePath);
const replacements = [
  ["title: 'Telegram Web'", "title: 'LimoChat'"],
  ["description: 'Telegram is a cloud-based mobile and desktop messaging app with a focus on security and speed.'", "description: 'LimoChat — a communication client powered by Telegram infrastructure.'"],
  ["url: 'https://web.telegram.org/k/'", "url: 'https://xdevelopre.github.io/limochat/'"],
  ["origin: 'https://web.telegram.org/'", "origin: 'https://xdevelopre.github.io/'"],
  ["base: '',", "base: './',"]
];
for (const [before, after] of replacements) {
  if (!vite.includes(before)) throw new Error('Expected upstream Vite setting not found: ' + before);
  vite = vite.replace(before, after);
}
write(vitePath, vite);

for (const file of ['public/site.webmanifest', 'public/site_apple.webmanifest']) {
  const manifest = JSON.parse(read(file));
  manifest.name = 'LimoChat';
  manifest.short_name = 'Limo';
  manifest.id = './';
  manifest.start_url = './';
  manifest.scope = './';
  manifest.description = 'LimoChat — a communication client powered by Telegram infrastructure.';
  delete manifest.scope_extensions;
  write(file, JSON.stringify(manifest, null, 2) + '\n');
}

let html = read('index.html');
html = html.replaceAll('Telegram Web', 'LimoChat');
html = html.replaceAll('https://web.telegram.org/k/', 'https://xdevelopre.github.io/limochat/');
write('index.html', html);

const appConfig = read('src/config/app.ts');
if (!appConfig.includes("id: +import.meta.env.VITE_API_ID") ||
    !appConfig.includes("hash: import.meta.env.VITE_API_HASH")) {
  throw new Error('Upstream API credential configuration changed; refusing an unsafe patch.');
}
console.log('Web K branding and GitHub Pages relative paths patched. Telegram API auth remains upstream-managed.');
