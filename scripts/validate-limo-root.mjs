import fs from 'node:fs';
import path from 'node:path';

const read = (file) => fs.readFileSync(path.resolve(file), 'utf8');
const fail = (message) => { throw new Error(message); };
const index = read('index.html');
const manifest = JSON.parse(read('manifest.json'));
const prepare = read('scripts/prepare-telegram-web-k.mjs');
const packageScript = read('scripts/package-telegram-web-k.mjs');
const modules = read('.gitmodules');
const previewWorkflow = read('.github/workflows/telegram-web-k-preview.yml');

if (!index.includes('<title>LimoChat</title>')) fail('Root page must retain the LimoChat title.');
if (!index.includes("new URL('./telegram/', window.location.href)")) fail('Root page must route into /telegram/.');
if (!index.includes('getRegistrations()') || !index.includes('unregister()')) fail('Root page must unregister the old Limo service worker.');
if (!index.includes('caches.keys()') || !index.includes("name.startsWith('limo-chat-v')")) fail('Root page must clear only legacy Limo shell caches.');
if (index.includes('localStorage.clear') || index.includes('indexedDB.deleteDatabase')) fail('Root migration must not delete user storage.');
if (/supabase\.co|supabase-js|SUPABASE_SERVICE_ROLE/i.test(index)) fail('Root redirect must not initialize Supabase.');
if (manifest.name !== 'LimoChat' || manifest.short_name !== 'Limo') fail('Root PWA identity is not LimoChat.');
if (manifest.start_url !== './telegram/' || manifest.scope !== './') fail('Root PWA must start inside the Telegram Web K app.');
if (manifest.theme_color !== '#84c834' || manifest.background_color !== '#f5f9f0') fail('Root PWA brand colors are not Limo white/green.');
if (!modules.includes('path = vendor/telegram-web-k') || !modules.includes('https://github.com/TelegramOrg/Telegram-web-k.git')) fail('Telegram Web K submodule is not pinned in .gitmodules.');
if (!prepare.includes("langPackCode: 'fa'") || !prepare.includes("theme: 'light'") || !prepare.includes('برنامه‌های لیمو')) fail('Limo Persian/green/Apps source patch is incomplete.');
if (!prepare.includes('Limo white-green full UI palette') || !prepare.includes("'primary-color': '#78C52B'")) fail('Limo green palette patch is incomplete.');
if (!prepare.includes("origin: 'https://xdevelopre.github.io'")) fail('Vite origin must be the GitHub Pages origin, without a path.');
if (!packageScript.includes('SOURCE-NOTICE.html') || !packageScript.includes("path.join(telegramSource, 'LICENSE')")) fail('GPL source/license files are not included in the static package.');
if (!previewWorkflow.includes('- main') || !previewWorkflow.includes("VITE_VERSION: '3.0.0'")) fail('The final static package workflow is not configured for version 3.0.0 on main.');
console.log('PASS LimoChat root migration checks: Telegram Web K routing, safe legacy cache cleanup, Persian RTL, Limo branding, PWA identity, Mini Apps and GPL notice.');
