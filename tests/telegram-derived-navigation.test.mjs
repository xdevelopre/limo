import assert from 'node:assert/strict';
import fs from 'node:fs';

const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const manifest = JSON.parse(fs.readFileSync(new URL('../manifest.json', import.meta.url), 'utf8'));

assert.match(html, /<title>LimoChat<\/title>/, 'LimoChat branding must remain the document title.');
assert.equal(manifest.name, 'LimoChat', 'Installed PWA name must use LimoChat branding.');
assert.equal(manifest.short_name, 'LimoChat', 'Installed PWA short name must use LimoChat branding.');
assert.match(
  html,
  /<button class="icon-btn" aria-label="برنامه‌ها" title="برنامه‌ها" onclick="switchTab\('apps'\)"><i class="fa-solid fa-table-cells-large" aria-hidden="true"><\/i><\/button>/,
  'The former contacts shortcut must open the Apps screen.'
);
assert.doesNotMatch(
  html,
  /<button class="icon-btn" aria-label="مخاطبان" onclick="openSubMenu\('contacts'\)"/,
  'The Contacts shortcut must not remain in the main chat toolbar.'
);
assert.match(
  html,
  /<nav class="bottom-nav[\s\S]*?switchTab\('apps',this\)[\s\S]*?برنامه‌ها[\s\S]*?<\/nav>/,
  'Apps must remain available as a primary navigation destination.'
);
assert.match(html, /<section id="screen-apps" class="screen">/, 'The Apps screen must exist.');
assert.match(html, /id="apps-catalog"/, 'The Apps catalog must be mounted in the Apps screen.');
assert.match(html, /جستجوی آیدی، پیام و یادداشت…/, 'The main search hint must no longer advertise a Contacts section.');

console.log('Telegram-derived navigation slice: PASS');
