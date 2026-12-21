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

// Preserve the upstream GPL-3.0 license and provide a user-visible source notice.
await fs.copyFile(path.join(telegramSource, 'LICENSE'), path.join(out, 'LICENSE'));
const sourceNotice = `<!doctype html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="theme-color" content="#84c834">
  <title>منبع و مجوز LimoChat K</title>
  <style>
    *{box-sizing:border-box}body{margin:0;min-height:100vh;padding:24px;background:#f5f9f0;color:#172316;font-family:Vazirmatn,Tahoma,sans-serif}
    main{width:min(720px,100%);margin:5vh auto;padding:28px;border:1px solid rgba(65,92,45,.13);border-radius:24px;background:#fff;line-height:2}
    h1{font-size:22px;margin-top:0}p{font-size:14px;color:#52604d}a{color:#4b8c20;overflow-wrap:anywhere}
    code{direction:ltr;unicode-bidi:embed}
  </style>
</head>
<body>
  <main>
    <h1>منبع و مجوز LimoChat K</h1>
    <p>این نسخه، نسخه‌ای تغییریافته از <b>Telegram Web K</b> است که توسط LimoChat در تاریخ ۲۱ دسامبر ۲۰۲۶ برای برند لیمو، زبان فارسی، راست‌چین‌سازی و منوی Apps تغییر داده شده است.</p>
    <p>کد اصلی و تغییرات مشمول مجوز <b>GNU GPL-3.0</b> هستند. متن کامل مجوز در فایل <a href="./LICENSE">LICENSE</a> همین پوشه قرار دارد.</p>
    <p>منبع اصلی در Commit ثابت‌شده: <a href="https://github.com/TelegramOrg/Telegram-web-k/tree/9d427e76a688569596e495ab43873bf05513c45e">Telegram Web K · 9d427e76a688569596e495ab43873bf05513c45e</a></p>
    <p>اسکریپت تغییرات LimoChat: <a href="https://github.com/xdevelopre/limochat/blob/migration/telegram-web-k-limo-20261220/scripts/prepare-telegram-web-k.mjs">prepare-telegram-web-k.mjs</a></p>
    <p>این محصول مستقل است و وابستگی رسمی یا تأییدشده به Telegram ندارد. ورود و ارتباط حساب‌های Telegram از زیرساخت MTProto خود Telegram استفاده می‌کند؛ حساب‌ها و پیام‌های موجود LimoChat در Supabase منتقل یا جایگزین نشده‌اند.</p>
    <p><a href="./">بازگشت به LimoChat K</a></p>
  </main>
</body>
</html>`;
await fs.writeFile(path.join(out, 'SOURCE-NOTICE.html'), sourceNotice);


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
for (const asset of ['index.html', 'site.webmanifest', 'assets/img/logo.svg', 'limo-icon-192.png', 'limo-icon-512.png', 'limo-favicon.svg', 'limo-brand.css', 'fonts/Vazirmatn[wght].ttf', 'LICENSE', 'SOURCE-NOTICE.html']) {
  await fs.access(path.join(out, asset));
}
const outputFiles = await fs.readdir(out);
if (!outputFiles.some(name => name === 'sw.js' || (name.startsWith('sw-') && name.endsWith('.js')))) {
  throw new Error('Packaged Web K service-worker bundle is missing.');
}
console.log('PASS: packaged Telegram Web K into /telegram with relative GitHub Pages paths.');
