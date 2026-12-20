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
  "    title: 'LimoChat',\n    description: 'LimoChat — پیام‌رسان لیمو با رابط مبتنی بر Telegram Web K.',\n    url: 'https://xdevelopre.github.io/limochat/telegram/',\n    origin: 'https://xdevelopre.github.io/limochat/telegram/'",
  'Limo metadata'
);
await patch('src/config/app.ts', "  langPackCode: 'en',", "  langPackCode: 'fa',", 'Persian default language');
await patch(
  'src/config/app.ts',
  "return `Telegram Web${App.suffix} ${App.version} (${App.build})`;",
  "return 'LimoChat ' + App.version + ' (' + App.build + ') · GPL-3.0';",
  'in-app product name'
);
await patch('index.html', '<html lang="en">', '<html lang="fa" dir="rtl">', 'initial RTL document');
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
  "        regularText: 'Apps',",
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
  "              regularText: 'هنوز برنامه‌ای به منوی کناری اضافه نشده است',",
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
  manifest.description = 'LimoChat — پیام‌رسان لیمو با رابط مبتنی بر Telegram Web K.';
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

console.log('PASS: LimoChat branding, Persian RTL, Apps submenu and GPL notice prepared.');

// Build trigger: source is pinned by the vendor/telegram-web-k gitlink.

// Rebuild the preview against the latest root LimoChat shell and integrity manifest.
