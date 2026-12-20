import fs from 'node:fs';
import path from 'node:path';

const appDir = path.resolve(process.argv[2] || 'telegram-web-k');
const repoDir = path.resolve(appDir, '..');
const read = (file) => fs.readFileSync(path.join(appDir, file), 'utf8');
const write = (file, value) => fs.writeFileSync(path.join(appDir, file), value);
const replaceOnce = (source, pattern, replacement, label) => {
  const next = source.replace(pattern, replacement);
  if (next === source) throw new Error('Patch target not found: ' + label);
  return next;
};

let vite = read('vite.config.ts');
vite = replaceOnce(vite,
  /const handlebarsPlugin = handlebars\(\{\s*context:\s*\{[\s\S]*?\n\s*\}\n\}\);/,
  `const handlebarsPlugin = handlebars({
  context: {
    title: 'LimoChat',
    description: 'LimoChat is an independent messaging client powered by Telegram infrastructure.',
    url: 'https://xdevelopre.github.io/limochat/',
    origin: 'https://xdevelopre.github.io/'
  }
});`,
  'Vite branding context');
write('vite.config.ts', vite);

let appConfig = read('src/config/app.ts');
appConfig = replaceOnce(appConfig,
  /return `Telegram Web\$\{App\.suffix\} \$\{App\.version\} \(\$\{App\.build\}\)`;/,
  'return `LimoChat ${App.version} (${App.build})`;',
  'application version label');
write('src/config/app.ts', appConfig);

let sidebar = read('src/components/sidebarLeft/index.ts');
sidebar = replaceOnce(sidebar,
  /    const onContactsClick = \(\) => \{\n      closeTabsBefore\(\(\) => \{\n        this\.createTab\(AppContactsTab\)\.open\(\);\n      \}\);\n    \};/,
  `    const appsSubmenu = createSubmenuTrigger({
      options: {
        regularText: 'Apps',
        icon: 'more'
      },
      createSubmenu: (args) => this.createAppsSubmenu(args)
    });`,
  'Contacts handler to Apps submenu');

sidebar = replaceOnce(sidebar,
  /    \}, \{\n      icon: 'user',\n      text: 'Contacts',\n      onClick: onContactsClick\n    \}, \{/,
  '    }, appsSubmenu, {',
  'Contacts menu item');

sidebar = replaceOnce(sidebar,
  /        const emptyAttachMenuBots: AttachMenuBot\[\] = \[\];\n        const attachMenuBots = await Promise\.race\(\[[\s\S]*?\n        const buttons = filteredButtonsSliced\.slice\(\);\n        const attachMenuBotsButtons = attachMenuBots[\s\S]*?\n        buttons\[targetIdx\]\.separator = true;\n/,
  '        const buttons = filteredButtonsSliced.slice();\n',
  'move side-menu Mini Apps into Apps submenu');

const appsMethod = `  private async createAppsSubmenu({middleware}: CreateSubmenuArgs) {
    const managers = bindManagersToSession(this.managers);
    const attachMenuBots = await managers.appAttachMenuBotsManager.getAttachMenuBots().catch(() => []);
    const buttons: ButtonMenuItemOptions[] = attachMenuBots
      .filter((bot) => bot.pFlags.show_in_side_menu)
      .map((attachMenuBot) => {
        const icon = getAttachMenuBotIcon(attachMenuBot);
        return {
          regularText: wrapEmojiText(attachMenuBot.short_name),
          onClick: () => {
            appImManager.openWebApp({
              attachMenuBot,
              botId: attachMenuBot.bot_id,
              isSimpleWebView: true,
              fromSideMenu: true
            });
          },
          iconDoc: icon?.icon as MyDocument,
          new: attachMenuBot.pFlags.side_menu_disclaimer_needed || attachMenuBot.pFlags.inactive
        };
      });

    if(!buttons.length) {
      buttons.push({
        regularText: 'No Apps Available',
        onClick: () => {}
      });
    }

    const menu = await ButtonMenu({buttons});
    menu.classList.add('sidebar-tools-submenu');
    if(!middleware()) return;
    return menu;
  }

`;
sidebar = replaceOnce(sidebar,
  /  private async createMoreSubmenu\(/,
  appsMethod + '  private async createMoreSubmenu(',
  'Apps submenu implementation');
write('src/components/sidebarLeft/index.ts', sidebar);

for (const name of ['logo.svg', 'favicon.svg', 'icon-192.png', 'icon-512.png']) {
  fs.copyFileSync(path.join(repoDir, name), path.join(appDir, 'public', name));
}

let html = read('index.html');
html = html.replace('<meta name="theme-color" content="#ffffff">', '<meta name="theme-color" content="#a7ef45">');
html = html.replace('<meta name="msapplication-TileColor" content="#2d89ef">', '<meta name="msapplication-TileColor" content="#a7ef45">');
html = html.replace(/<link rel="apple-touch-icon"[^>]*>/, '<link rel="apple-touch-icon" sizes="192x192" href="./icon-192.png">');
html = html.replace(/<link rel="icon" type="image\/png"[^>]*>/g, '<link rel="icon" type="image/png" sizes="192x192" href="./icon-192.png">');
html = html.replace(/<link rel="alternate icon"[^>]*>/, '<link rel="icon" type="image/svg+xml" href="./favicon.svg">');
html = html.replace(/assets\/img\/android-chrome-192x192\.png\?v=[^"]+/g, './icon-192.png');
html = html.replace(/assets\/img\/android-chrome-36x36\.png\?v=[^"]+/g, './favicon.svg');
html = html.replace(/assets\/img\/android-chrome-384x384\.png\?v=[^"]+/g, './icon-512.png');
html = html.replace(/assets\/img\/android-chrome-512x512\.png\?v=[^"]+/g, './icon-512.png');
html = html.replace(/assets\/img\/favicon-16x16\.png\?v=[^"]+/g, './favicon.svg');
html = html.replace(/assets\/img\/favicon-32x32\.png\?v=[^"]+/g, './favicon.svg');
html = html.replace(/assets\/img\/apple-touch-icon\.png\?v=[^"]+/g, './icon-192.png');
html = html.replace(/assets\/img\/mstile-144x144\.png\?v=[^"]+/g, './icon-192.png');
write('index.html', html);

for (const manifestPath of ['public/site.webmanifest', 'public/site_apple.webmanifest']) {
  const full = path.join(appDir, manifestPath);
  if (!fs.existsSync(full)) continue;
  const manifest = JSON.parse(fs.readFileSync(full, 'utf8'));
  manifest.name = 'LimoChat';
  manifest.short_name = 'LimoChat';
  manifest.id = './';
  manifest.start_url = './';
  manifest.scope = './';
  manifest.description = 'Independent LimoChat client powered by Telegram infrastructure.';
  manifest.icons = [
    {src: './icon-192.png', sizes: '192x192', type: 'image/png'},
    {src: './icon-512.png', sizes: '512x512', type: 'image/png'}
  ];
  fs.writeFileSync(full, JSON.stringify(manifest, null, 2) + '\n');
}

console.log('LimoChat branding and Apps submenu patch applied.');
