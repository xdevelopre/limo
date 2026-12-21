import fs from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(process.argv[2] || 'vendor/telegram-web-k');

async function patch(file, before, after, label) {
  const full = path.join(root, file);
  const source = await fs.readFile(full, 'utf8');
  const count = source.split(before).length - 1;
  if (count !== 1) {
    throw new Error('Patch ' + label + ' expected exactly one match in ' + file + '; found ' + count);
  }
  await fs.writeFile(full, source.replace(before, after));
}

await patch(
  'vite.config.ts',
  "    title: 'Telegram Web',\n    description: 'Telegram is a cloud-based mobile and desktop messaging app with a focus on security and speed.',\n    url: 'https://web.telegram.org/k/',\n    origin: 'https://web.telegram.org/'",
  "    title: 'LimoChat',\n    description: 'LimoChat — پیام‌رسان فارسی با گفتگو، تماس و برنامه‌های کوچک.',\n    url: 'https://xdevelopre.github.io/limochat/telegram/',\n    origin: 'https://xdevelopre.github.io'",
  'Limo metadata'
);
await patch('src/config/app.ts', "  langPackCode: 'en',", "  langPackCode: 'fa',", 'Persian default language');
await patch(
  'src/config/app.ts',
  "return `Telegram Web${App.suffix} ${App.version} (${App.build})`;",
  "return 'LimoChat ' + App.version + ' (' + App.build + ')';",
  'in-app product name'
);
await patch('index.html', '<html lang="en">', '<html lang="fa" dir="rtl">', 'initial RTL document');
await patch(
  'src/components/sidebarLeft/index.ts',
  "import {AppSettingsTab} from '@components/solidJsTabs';",
  "import {AppEditProfileTab, AppSettingsTab, getEditProfileInitArgs} from '@components/solidJsTabs';",
  'Limo bottom navigation tabs'
);
await patch(
  'src/components/sidebarLeft/index.ts',
  '    this.buttonsContainer = this.backBtn.parentElement;',
  `    this.buttonsContainer = this.backBtn.parentElement;

    // LimoChat mobile navigation: Chats, Apps, Settings, Profile.
    if(!document.getElementById('limo-bottom-nav')) {
      const nav = document.createElement('nav');
      nav.id = 'limo-bottom-nav';
      nav.setAttribute('aria-label', 'پیمایش اصلی لیمو');
      nav.innerHTML = [
        ['chat', 'چت‌ها'],
        ['apps', 'برنامه‌ها'],
        ['settings', 'تنظیمات'],
        ['profile', 'پروفایل']
      ].map(([key, label]) => '<button type="button" class="limo-bottom-nav-item" data-limo-tab="' + key + '" aria-label="' + label + '"><span class="limo-bottom-nav-icon" aria-hidden="true">' + ({chat:'◉',apps:'▦',settings:'⚙',profile:'●'}[key]) + '</span><span>' + label + '</span></button>').join('');
      nav.addEventListener('click', (event) => {
        const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-limo-tab]');
        if(!button) return;
        const key = button.dataset.limoTab;
        if(key === 'chat') {
          this.backBtn.click();
        } else if(key === 'apps') {
          this.toolsBtn.click();
        } else if(key === 'settings') {
          this.createTab(AppSettingsTab).open();
        } else if(key === 'profile') {
          this.createTab(AppEditProfileTab).open(getEditProfileInitArgs());
        }
      });
      document.body.append(nav);
      const style = document.createElement('style');
      style.id = 'limo-bottom-nav-style';
      style.textContent = \`
        #limo-bottom-nav{position:fixed;z-index:1000;inset:auto 0 0;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:2px;padding:7px 8px calc(7px + env(safe-area-inset-bottom));background:rgba(248,252,244,.97);border-top:1px solid #dcebd1;box-shadow:0 -5px 22px rgba(38,76,20,.10);backdrop-filter:blur(16px);font-family:Vazirmatn,Tahoma,sans-serif}
        #limo-bottom-nav .limo-bottom-nav-item{display:flex;min-width:0;min-height:48px;flex-direction:column;align-items:center;justify-content:center;gap:3px;border:0;border-radius:13px;background:transparent;color:#5e7055;font:600 11px/1.35 Vazirmatn,Tahoma,sans-serif}
        #limo-bottom-nav .limo-bottom-nav-icon{font:700 19px/1 Arial,sans-serif;color:#4f9b25}
        #limo-bottom-nav .limo-bottom-nav-item:active{background:#e8f5de}
        @media(min-width:900px){#limo-bottom-nav{display:none}}
        @media(max-width:899px){body{padding-bottom:calc(62px + env(safe-area-inset-bottom))}}
      \`;
      document.head.append(style);
    }`
);

await patch(
  'index.html',
  `    <link rel="apple-touch-icon" sizes="180x180" href="assets/img/apple-touch-icon.png?v=jw3mK7G9Ry">
    <link rel="icon" type="image/png" sizes="16x16" href="assets/img/favicon-16x16.png?v=jw3mK7G9Ry">
    <link rel="icon" type="image/png" sizes="32x32" href="assets/img/favicon-32x32.png?v=jw3mK7G9Ry">
    <link rel="icon" type="image/png" sizes="192x192" href="assets/img/android-chrome-192x192.png?v=jw3mK7G9Ry">
    <link rel="alternate icon" href="assets/img/favicon.ico?v=jw3mK7G9Ry" type="image/x-icon">`,
  `    <link rel="icon" type="image/svg+xml" href="./limo-favicon.svg">
    <link rel="apple-touch-icon" href="./limo-icon-192.png">`,
  'Limo icons'
);


await patch('index.html', '<meta name="theme-color" content="#ffffff">', '<meta name="theme-color" content="#84c834">', 'Limo browser theme color');
await patch('index.html', '<meta name="msapplication-TileColor" content="#2d89ef">', '<meta name="msapplication-TileColor" content="#84c834">', 'Limo tile color');

// Replace Telegram's paper-plane symbol without changing the #logo ID used by UI components.
const sourceIndexPath = path.join(root, 'index.html');
let sourceIndex = await fs.readFile(sourceIndexPath, 'utf8');
const logoPattern = /<path id="logo"[^>]*\/>/g;
const logoMatches = sourceIndex.match(logoPattern) || [];
if(logoMatches.length !== 1) throw new Error('Expected exactly one upstream logo symbol; found ' + logoMatches.length);
const limoLogo = '<g id="logo"><path fill="#84c834" d="M80 8C40.2 8 8 36.2 8 72.8c0 23.2 13.2 43.3 34.8 55.1l-6.1 24.7 29.8-15.5c4.4.8 8.9 1.2 13.5 1.2 39.8 0 72-28.2 72-65.5S119.8 8 80 8Z"/><path fill="#fff" d="M45 52h12v46H45zm20 0h12v8c4-6 9-9 16-9 8 0 13 4 16 11 4-7 11-11 19-11 12 0 19 8 19 22v25h-12V77c0-9-3-14-10-14-8 0-13 6-13 15v20H90V77c0-9-3-14-10-14-8 0-13 6-13 15v20H55V52z" transform="translate(-13 -4) scale(.8)"/></g>';
sourceIndex = sourceIndex.replace(logoPattern, limoLogo);
await fs.writeFile(sourceIndexPath, sourceIndex);

// Keep the MTProto transport suffix 'K' and upstream server endpoints unchanged.
await patch(
  'src/config/state.ts',
  "    base_theme: {_: 'baseThemeDay'},\n    accent_color: 0x2D7ED5,\n    message_colors: [0x2D7ED5],",
  "    base_theme: {_: 'baseThemeDay'},\n    accent_color: 0x78C52B,\n    message_colors: [0xA7EF45, 0x82D43A],",
  'Limo white-green default theme'
);
await patch(
  'src/config/state.ts',
  '        background_color: 0xb1e0fa,\n        second_background_color: 0x82b0d8,\n        third_background_color: 0xa0d8e8,\n        fourth_background_color: 0xe5f0f8',
  '        background_color: 0xf5f9f0,\n        second_background_color: 0xe8f2df,\n        third_background_color: 0xf9fcf6,\n        fourth_background_color: 0xeaf5e2',
  'Limo pale green wallpaper'
);
await patch('src/config/state.ts', "  baseThemeDay: 'hsla(210, 67.741935%, 50.588235%, .4)'", "  baseThemeDay: 'hsla(92, 61%, 48%, .35)'", 'Limo highlight color');
await patch('src/config/state.ts', "  theme: 'system',", "  theme: 'light',", 'Limo default white theme');
await patch('src/config/state.ts', "    light: 'day'", "    light: 'light'", 'Limo light theme variant');


const themePath = path.join(root, 'src/helpers/themeController.ts');
let themeSource = await fs.readFile(themePath, 'utf8');
const colorMapStart = themeSource.indexOf('const colorMap:');
const lightStart = themeSource.indexOf('  light: {', colorMapStart);
const lightEnd = themeSource.indexOf('\n  }\n};', lightStart);
if(colorMapStart < 0 || lightStart < 0 || lightEnd < 0) {
  throw new Error('Could not locate the built-in light theme palette.');
}
let lightBlock = themeSource.slice(lightStart, lightEnd + '\n  }'.length);
const paletteReplacements = [
  ["'primary-color': '#2D7ED5'", "'primary-color': '#78C52B'"],
  ["'message-out-primary-color': '#2D7ED5'", "'message-out-primary-color': '#78C52B'"],
  ["'message-background-color': '#F0F0F0'", "'message-background-color': '#F5F9F0'"],
  ["'primary-text-color': '#333333'", "'primary-text-color': '#1D2B18'"],
  ["'secondary-text-color': '#8C8E91'", "'secondary-text-color': '#73806C'"],
  ["'saved-color': '#2D7ED5'", "'saved-color': '#4B8C20'"],
  ["'green-color': '#04AC35'", "'green-color': '#78C52B'"],
  ["'background-color': '#F4F4F5'", "'background-color': '#F5F9F0'"],
  ["'border-color': '#DFE1E5'", "'border-color': '#E3ECD9'"],
  ["'secondary-color': '#C4C9CC'", "'secondary-color': '#C9D7BF'"],
  ["'input-search-background-color': '#FFFFFF'", "'input-search-background-color': '#F4F8EF'"]
];
for(const [before, after] of paletteReplacements) {
  const count = lightBlock.split(before).length - 1;
  if(count !== 1) throw new Error('Limo palette replacement expected one ' + before + '; found ' + count);
  lightBlock = lightBlock.replace(before, after);
}
themeSource = themeSource.slice(0, lightStart) + lightBlock + themeSource.slice(lightEnd + '\n  }'.length);
await fs.writeFile(themePath, themeSource);



const sidePath = path.join(root, 'src/components/sidebarLeft/index.ts');
let side = await fs.readFile(sidePath, 'utf8');

const contactsHandler = [
  '    const onContactsClick = () => {',
  '      closeTabsBefore(() => {',
  '        this.createTab(AppContactsTab).open();',
  '      });',
  '    };'
].join('\n');
const appsHandler = [
  '    const appsSubmenu = createSubmenuTrigger({',
  '      options: {',
  "        regularText: 'برنامه‌های لیمو',",
  "        icon: 'apps',",
  '        separator: true',
  '      },',
  '      createSubmenu: async() => {',
  '        const managers = bindManagersToSession(this.managers);',
  '        const attachMenuBots = await managers.appAttachMenuBotsManager.getAttachMenuBots()',
  '          .catch((): AttachMenuBot[] => []);',
  '        const buttons = attachMenuBots.filter((bot) => bot.pFlags.show_in_side_menu).map((attachMenuBot) => {',
  '          const icon = getAttachMenuBotIcon(attachMenuBot);',
  '          return {',
  '            regularText: wrapEmojiText(attachMenuBot.short_name),',
  '            onClick: () => {',
  '              appImManager.openWebApp({',
  '                attachMenuBot,',
  '                botId: attachMenuBot.bot_id,',
  '                isSimpleWebView: true,',
  '                fromSideMenu: true',
  '              });',
  '            },',
  '            iconDoc: icon?.icon as MyDocument,',
  '            new: attachMenuBot.pFlags.side_menu_disclaimer_needed || attachMenuBot.pFlags.inactive',
  '          };',
  '        });',
  '        if(!buttons.length) {',
  '          return ButtonMenu({',
  '            buttons: [{',
  "              icon: 'apps',",
  "              regularText: 'برای نمایش برنامه‌ها، یک ربات سازگار را به منوی برنامه‌های کناری اضافه کنید.',",
  '              onClick: noop',
  '            }]',
  '          });',
  '        }',
  '        return ButtonMenu({buttons});',
  '      }',
  '    });'
].join('\n');

const contactsHandlerIndex = side.indexOf(contactsHandler);
if (contactsHandlerIndex < 0) {
  throw new Error('Could not locate the top-level Contacts handler in sidebar source.');
}
// The source has a second onContactsClick in createNewChatsMenuOptions; keep
// that one intact because it is still used to start a new private conversation.
side = side.slice(0, contactsHandlerIndex) + appsHandler +
  side.slice(contactsHandlerIndex + contactsHandler.length);

const contactsMenu = [
  '    }, {',
  "      icon: 'user',",
  "      text: 'Contacts',",
  '      onClick: onContactsClick',
  '    }, {',
  "      icon: 'wallet',"
].join('\n');
const appsMenu = [
  '    }, appsSubmenu, {',
  "      icon: 'wallet',"
].join('\n');
if (side.split(contactsMenu).length - 1 !== 1) {
  throw new Error('Expected exactly one top-level Contacts menu item.');
}
side = side.replace(contactsMenu, appsMenu);

const oldBotsStart = '        const managers = bindManagersToSession(this.managers);\n        const emptyAttachMenuBots: AttachMenuBot[] = [];';
const wrapUserNameStart = '        function wrapUserName(user: User.user | PeerId) {';
const botsStart = side.indexOf(oldBotsStart);
const wrapStart = side.indexOf(wrapUserNameStart, botsStart);
if (botsStart < 0 || wrapStart < 0 || !side.slice(botsStart, wrapStart).includes('attachMenuBotsButtons')) {
  throw new Error('Could not locate old root-level Mini App insertion block.');
}
side = side.slice(0, botsStart) + '        const managers = bindManagersToSession(this.managers);\n        const buttons = filteredButtonsSliced.slice();\n\n' + side.slice(wrapStart);

const oldSeparatorStart = "        const targetIdx = buttons.findIndex((btn) => btn.id === 'settings');";
const accountRowsStart = '        const [accountNumbers, notificationsCount] = await Promise.all([';
const separatorStart = side.indexOf(oldSeparatorStart);
const accountStart = side.indexOf(accountRowsStart, separatorStart);
if (separatorStart < 0 || accountStart < 0 || !side.slice(separatorStart, accountStart).includes('attachMenuBotsButtons')) {
  throw new Error('Could not locate old Mini App menu insertion point.');
}
side = side.slice(0, separatorStart) + side.slice(accountStart);
await fs.writeFile(sidePath, side);

for (const name of ['site.webmanifest', 'site_apple.webmanifest']) {
  const manifestPath = path.join(root, 'public', name);
  const manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8'));
  manifest.name = 'LimoChat';
  manifest.short_name = 'LimoChat';
  manifest.id = './';
  manifest.start_url = './';
  manifest.scope = './';
  manifest.description = 'LimoChat — پیام‌رسان فارسی با گفتگو، تماس و برنامه‌های کوچک.';
  manifest.theme_color = '#84c834';
  manifest.background_color = '#f5f9f0';
  delete manifest.scope_extensions;
  manifest.icons = [
    {src: './limo-icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable'},
    {src: './limo-icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable'}
  ];
  await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
}


await patch(
  'src/components/sidebarLeft/tabs/settings.tsx',
  "      </button>\n    </>",
  "      </button>\n      <a class={styles.license} href=\"./SOURCE-NOTICE.html\" target=\"_blank\" rel=\"noopener noreferrer\">\n        نسخهٔ تغییر‌یافته توسط LimoChat · GPL-3.0 · منبع و مجوز\n      </a>\n    </>",
  'visible GPL source notice in Settings'
);
await patch(
  'src/components/sidebarLeft/tabs/settings.module.scss',
  `.versionOn {\n  color: var(--primary-color);\n}\n`,
  `.versionOn {\n  color: var(--primary-color);\n}\n\n.license {\n  display: block;\n  width: fit-content;\n  max-width: 100%;\n  margin: -.9rem auto .5rem;\n  padding: .2rem .75rem .75rem;\n  color: var(--secondary-text-color);\n  font-size: 11px;\n  line-height: 1.5;\n  text-align: center;\n  text-decoration: underline;\n}\n`,
  'visible GPL source notice styles'
);


await patch(
  'src/tests/appStickersManagerServerSearch.test.ts',
  "lang_code: ['ru', 'en'],",
  "lang_code: ['ru', 'fa'],",
  'Persian sticker search fallback'
);
await patch(
  'src/tests/appStickersManagerServerSearch.test.ts',
  "expect(invokeApi.mock.calls[0][1].lang_code).toEqual(['en']);",
  "expect(invokeApi.mock.calls[0][1].lang_code).toEqual(['en', 'fa']);",
  'English plus Persian fallback'
);
await patch(
  'src/tests/appStickersManagerServerSearch.test.ts',
  "expect(invokeApi.mock.calls[2][1].lang_code).toEqual(['de', 'en']);",
  "expect(invokeApi.mock.calls[2][1].lang_code).toEqual(['de', 'fa']);",
  'German plus Persian fallback'
);
await patch(
  'src/tests/appStickersManagerServerSearch.test.ts',
  "langCodes: ['ru', 'en']",
  "langCodes: ['ru', 'fa']",
  'Persian sticker cache key'
);

await patch(
  'src/tests/appStickersManagerServerSearch.test.ts',
  "expect(invokeApi.mock.calls[1][1]).toMatchObject({q: 'cat', offset: 0, lang_code: ['ru', 'en']});",
  "expect(invokeApi.mock.calls[1][1]).toMatchObject({q: 'cat', offset: 0, lang_code: ['ru', 'fa']});",
  'Persian sticker reference refresh parameters'
);

const webManifestTest = `import {readFileSync} from 'fs';
import {resolve} from 'path';

type WebManifest = {
  id: string,
  name: string,
  short_name: string,
  start_url: string,
  scope: string,
  theme_color: string,
  background_color: string,
  scope_extensions?: Array<{type: string, origin: string}>
};

const manifests = [
  'site.webmanifest',
  'site_apple.webmanifest'
].map((fileName) => ({
  fileName,
  manifest: JSON.parse(readFileSync(resolve(__dirname, '../../public', fileName), 'utf8')) as WebManifest
}));

describe('LimoChat PWA manifests', () => {
  test.each(manifests)('$fileName uses the LimoChat identity and relative GitHub Pages scope', ({manifest}) => {
    expect(manifest.id).toBe('./');
    expect(manifest.name).toBe('LimoChat');
    expect(manifest.short_name).toBe('LimoChat');
    expect(new URL(manifest.id, 'https://xdevelopre.github.io/limochat/telegram/').href)
      .toBe('https://xdevelopre.github.io/limochat/telegram/');
    expect(manifest.start_url).toBe('./');
    expect(manifest.scope).toBe('./');
    expect(manifest.theme_color).toBe('#84c834');
    expect(manifest.background_color).toBe('#f5f9f0');
    expect(manifest.scope_extensions).toBeUndefined();
  });

  test('desktop and Apple manifests keep the same LimoChat identity and scope', () => {
    expect(manifests[0].manifest.id).toBe(manifests[1].manifest.id);
    expect(manifests[0].manifest.scope).toBe(manifests[1].manifest.scope);
    expect(manifests[0].manifest.start_url).toBe(manifests[1].manifest.start_url);
  });
});
`;
await fs.writeFile(path.join(root, 'src/tests/webManifest.test.ts'), webManifestTest);

console.log('PASS: LimoChat branding, Persian RTL, white-green theme, Apps launcher and GPL notice prepared.');


// Build trigger: source is pinned by the vendor/telegram-web-k gitlink.

// Rebuild the preview against the latest root LimoChat shell and integrity manifest.

// Bundle the existing LimoChat Vazirmatn font locally. This keeps the UI readable
// and makes the full package reproducible from the pinned source without remote font URLs.
// on mobile/low-connectivity networks and avoids a third-party font dependency.
const repositoryRoot = process.cwd();
const fontSource = path.join(repositoryRoot, 'assets/fonts/Vazirmatn[wght].ttf');
const fontTargetDir = path.join(root, 'public/fonts');
await fs.mkdir(fontTargetDir, {recursive: true});
await fs.copyFile(fontSource, path.join(fontTargetDir, 'Vazirmatn[wght].ttf'));
await fs.writeFile(path.join(root, 'public/limo-brand.css'), `@font-face {
  font-family: "Vazirmatn";
  src: url("./fonts/Vazirmatn[wght].ttf") format("truetype");
  font-style: normal;
  font-weight: 100 900;
  font-display: swap;
}
html, body, button, input, textarea, select {
  font-family: "Vazirmatn", Tahoma, sans-serif !important;
}
html[dir="rtl"] body { direction: rtl; }
`);
await patch(
  'index.html',
  '    <meta name="theme-color" content="#84c834">',
  '    <meta name="theme-color" content="#84c834">\\n    <link rel="stylesheet" href="./limo-brand.css">',
  'local Vazirmatn font stylesheet'
);
