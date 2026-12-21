import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';

const requireFromTelegramWebK = createRequire(path.resolve('vendor/telegram-web-k/package.json'));
const {chromium} = requireFromTelegramWebK('@playwright/test');

const root = path.resolve('telegram');
const mime = {
  '.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8',
  '.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg',
  '.jpeg':'image/jpeg','.webp':'image/webp','.woff':'font/woff','.woff2':'font/woff2','.wasm':'application/wasm',
  '.tgs':'application/octet-stream','.mp3':'audio/mpeg','.ico':'image/x-icon'
};

const server = http.createServer((req,res) => {
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url,'http://localhost').pathname); }
  catch { res.writeHead(400).end(); return; }
  let file = path.resolve(root, '.' + pathname);
  if (!file.startsWith(root + path.sep) && file !== root) { res.writeHead(403).end(); return; }
  try {
    if (fs.statSync(file).isDirectory()) file = path.join(file,'index.html');
    res.writeHead(200, {'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});
    res.end(fs.readFileSync(file));
  } catch {
    res.writeHead(404).end('not found');
  }
});
await new Promise(resolve => server.listen(4173,'127.0.0.1',resolve));

let browser;
try {
  browser = await chromium.launch({headless:true});
  for (const viewport of [{width:1280,height:800},{width:390,height:844}]) {
    const page = await browser.newPage({viewport});
    const pageErrors = [];
    const ownOriginFailures = [];
    page.on('pageerror', error => pageErrors.push(error.message));
    page.on('response', response => {
      if (response.url().startsWith('http://127.0.0.1:4173/') && response.status() >= 400) {
        ownOriginFailures.push({status:response.status(),url:response.url()});
      }
    });

    const response = await page.goto('http://127.0.0.1:4173/',{waitUntil:'domcontentloaded',timeout:30000});
    if (!response || response.status() !== 200) throw new Error('Web K index returned no HTTP 200 response.');
    await page.waitForTimeout(5000);

    const state = await page.evaluate(async () => {
      const manifestElement = document.querySelector('#manifest');
      const manifestUrl = manifestElement?.href || new URL('./site.webmanifest',location.href).href;
      const manifestResponse = await fetch(manifestUrl);
      const manifest = await manifestResponse.json();
      return {
        title:document.title,
        lang:document.documentElement.lang,
        dir:document.documentElement.dir,
        manifestStatus:manifestResponse.status,
        manifestName:manifest.name,
        scope:manifest.scope,
        startUrl:manifest.start_url,
        hasMainColumns:!!document.getElementById('main-columns'),
        hasAppModule:[...document.scripts].some(script => script.type === 'module'),
        hasLimoFavicon:!!document.querySelector('link[href="./limo-favicon.svg"]'),
        hasLimoLogo:!!document.querySelector('svg #logo'),
        brandCssStatus:(await fetch('./limo-brand.css')).status,
        vazirFontStatus:(await fetch('./fonts/Vazirmatn[wght].ttf')).status,
        sourceNoticeStatus:(await fetch('./SOURCE-NOTICE.html')).status,
        licenseStatus:(await fetch('./LICENSE')).status
      };
    });

    if (state.title !== 'LimoChat') throw new Error('Incorrect app title: ' + JSON.stringify(state));
    if (state.lang !== 'fa' || state.dir !== 'rtl') throw new Error('Persian RTL startup failed: ' + JSON.stringify(state));
    if (state.manifestStatus !== 200 || state.manifestName !== 'LimoChat' || state.scope !== './' || state.startUrl !== './') {
      throw new Error('PWA manifest is invalid for the nested path: ' + JSON.stringify(state));
    }
    if (!state.hasMainColumns || !state.hasAppModule || !state.hasLimoFavicon || !state.hasLimoLogo || state.brandCssStatus !== 200 || state.vazirFontStatus !== 200 || state.sourceNoticeStatus !== 200 || state.licenseStatus !== 200) {
      throw new Error('Required Web K shell / Limo branding is missing: ' + JSON.stringify(state));
    }
    fs.accessSync(path.join(root, 'LICENSE'));
    fs.accessSync(path.join(root, 'SOURCE-NOTICE.html'));
    if (ownOriginFailures.length) throw new Error('Nested static file requests failed: ' + JSON.stringify(ownOriginFailures.slice(0,10)));
    if (pageErrors.length) throw new Error('Uncaught browser errors: ' + JSON.stringify(pageErrors.slice(0,10)));

    console.log('PASS Chromium ' + viewport.width + 'x' + viewport.height + ': ' + JSON.stringify(state));
    await page.close();
  }
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
