import fs from 'node:fs';
import path from 'node:path';

const read = (file) => fs.readFileSync(file, 'utf8');
const write = (file, value) => fs.writeFileSync(file, value);
const required = (file, pattern, label) => {
  const value = read(file);
  if (!pattern.test(value)) throw new Error('Branding patch could not find expected upstream marker: ' + label);
  return value;
};

const appPath = 'src/config/app.ts';
let app = required(appPath, /langPackCode:\s*'en'/, 'default language');
app = app.replace(/langPackCode:\s*'en'/, "langPackCode: 'fa'");
app = app.replace(/suffix:\s*'K'/, "suffix: 'Limo'");
app = app.replace(/interclientBroadcastChannel:\s*'tgweb'/, "interclientBroadcastChannel: 'limo-web'");
app = app.replace(/export function getAppVersionText\(\)\s*\{\s*return \x60Telegram Web\$\{App\.suffix\} \$\{App\.version\} \(\$\{App\.build\}\)\x60;\s*\}/,
  "export function getAppVersionText() {\n  return `LimoChat ${App.version} (${App.build})`;\n}");
write(appPath, app);

const vitePath = 'vite.config.ts';
let vite = required(vitePath, /title:\s*'Telegram Web'/, 'HTML title');
vite = vite.replace("title: 'Telegram Web'", "title: 'LimoChat'");
vite = vite.replace("description: 'Telegram is a cloud-based mobile and desktop messaging app with a focus on security and speed.'", "description: 'LimoChat — پیام‌رسان لیمو با اتصال مستقیم به شبکه تلگرام.'");
write(vitePath, vite);

const manifestPath = 'public/site.webmanifest';
let manifest = required(manifestPath, /"name":\s*"Telegram Web"/, 'web manifest');
manifest = manifest.replaceAll('Telegram Web', 'LimoChat')
  .replace('Telegram is a cloud-based mobile and desktop messaging app with a focus on security and speed.', 'LimoChat — پیام‌رسان لیمو')
  .replace('"theme_color": "#fffffe"', '"theme_color": "#79c83d"')
  .replace('"background_color": "#ffffff"', '"background_color": "#f2f8ed"');
write(manifestPath, manifest);

const htmlPath = 'index.html';
let html = required(htmlPath, /<head>/, 'HTML head');
html = html.replace(/<meta name="theme-color" content="#ffffff">/, '<meta name="theme-color" content="#79c83d">');
html = html.replace('</head>', '  <link rel="icon" type="image/svg+xml" href="./limo-logo.svg">\n</head>');
html = html.replace('</head>', '  <link rel="stylesheet" href="./limo-brand.css">\n</head>');
write(htmlPath, html);

const iconsKey = manifest.indexOf('"icons"');
if (iconsKey < 0) throw new Error('Could not locate PWA icon key');
const iconsStart = manifest.indexOf('[', iconsKey);
if (iconsStart < 0) throw new Error('Could not locate PWA icon array start');
let depth = 0;
let iconsEnd = -1;
for (let i = iconsStart; i < manifest.length; i++) {
  if (manifest[i] === '[') depth++;
  if (manifest[i] === ']') {
    depth--;
    if (depth === 0) { iconsEnd = i + 1; break; }
  }
}
if (iconsEnd < 0) throw new Error('Could not locate PWA icon array end');
manifest = manifest.slice(0, iconsStart) + '[{ "src": "limo-logo.svg", "sizes": "any", "type": "image/svg+xml", "purpose": "any maskable" }]' + manifest.slice(iconsEnd);
write(manifestPath, manifest);

const css = `@font-face {
  font-family: "Vazir";
  src: url("./fonts/Vazirmatn[wght].ttf") format("truetype");
  font-style: normal;
  font-weight: 100 900;
  font-display: swap;
}
:root {
  --limo-green: #79c83d;
  --limo-green-dark: #4c9828;
  --limo-green-soft: #eaf6df;
}
html, body, button, input, textarea, select {
  font-family: "Vazir", "Vazirmatn", Tahoma, sans-serif !important;
}
html[dir="rtl"] body { direction: rtl; }
html, body { background: #f2f8ed; }
`;
fs.mkdirSync('public/fonts', {recursive:true});
write('public/limo-brand.css', css);
if (!fs.existsSync('public/limo-logo.svg')) throw new Error('Missing LimoChat logo asset at public/limo-logo.svg');

console.log('LimoChat branding overlay applied: Persian default, Vazir font, green theme, title and manifest.');
