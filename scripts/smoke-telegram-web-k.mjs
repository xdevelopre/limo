import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
const requireFromTelegramWebK = createRequire(path.resolve('vendor/telegram-web-k/package.json'));
const {chromium} = requireFromTelegramWebK('playwright');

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
    const data = fs.readFileSync(file);
    res.writeHead(200, {'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});
    res.end(data);
  } catch {
    res.writeHead(404).end('not found');
  }
});
await new Promise(resolve => server.listen(4173,'127.0.0.1',resolve));

let browser;
try {
  browser = await chromium.launch({headless:true});
  const page = await browser.newPage({viewport:{width:1280,height:800}});
  const pageErrors = [];
  const ownOriginFailures = [];
  page.on('pageerror', e => pageErrors.push(e.message));
  page.on('response', r => {
    if (r.url().startsWith('http://127.0.0.1:4173/') && r.status() >= 400) {
      ownOriginFailures.push({status:r.status(),url:r.url()});
    }
  });
  const response = await page.goto('http://127.0.0.1:4173/',{waitUntil:'domcontentloaded',timeout:30000});
  if (!response || response.status() !== 200) throw new Error('Local LimoChat Web K page did not return HTTP 200.');
  await page.waitForTimeout(12000);
  const state = await page.evaluate(async () => {
    const link = document.querySelector('#manifest');
    const manifestUrl = link?.href || new URL('./site.webmanifest', location.href).href;
    const manifestResponse = await fetch(manifestUrl);
    const manifest = await manifestResponse.json();
    return {
      title:document.title,
      lang:document.documentElement.lang,
      dir:document.documentElement.dir,
      bodyChildren:document.body.children.length,
      manifestStatus:manifestResponse.status,
      manifestName:manifest.name,
      hasMainColumns:!!document.getElementById('main-columns'),
      hasTelegramAppScript:[...document.scripts].some(s => s.type === 'module' || /index-.*\.js/.test(s.src)),
      hasLimoIcon:!!document.querySelector('link[href="./limo-favicon.svg"]'),
      sourceNoticeStatus:(await fetch('./SOURCE-NOTICE.html')).status,
      licenseStatus:(await fetch('./LICENSE')).status
    };
  });
  if (state.title !== 'LimoChat') throw new Error('Wrong page title: ' + state.title);
  if (state.lang !== 'fa' || state.dir !== 'rtl') throw new Error('Persian RTL document settings missing: ' + JSON.stringify(state));
  if (state.manifestStatus !== 200 || state.manifestName !== 'LimoChat') throw new Error('PWA manifest branding failed: ' + JSON.stringify(state));
  if (!state.hasMainColumns || !state.hasTelegramAppScript || !state.hasLimoIcon || state.sourceNoticeStatus !== 200 || state.licenseStatus !== 200) throw new Error('Required Web K shell / Limo license files are missing: ' + JSON.stringify(state));
  await fs.access(path.join(root, 'LICENSE'));
  await fs.access(path.join(root, 'SOURCE-NOTICE.html'));
  if (ownOriginFailures.length) throw new Error('Local static assets returned errors: ' + JSON.stringify(ownOriginFailures.slice(0,10)));
  if (pageErrors.length) throw new Error('Browser JavaScript errors: ' + JSON.stringify(pageErrors.slice(0,10)));
  console.log('PASS Telegram Web K local Chromium smoke: ' + JSON.stringify(state));
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
