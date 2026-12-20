import fs from 'node:fs';
import path from 'node:path';

const repoRoot = process.cwd();
const sourceRoot = path.resolve(process.argv[2] || 'vendor/telegram-web-a');
const overlayRoot = path.resolve(repoRoot, 'patches/telegram-web-a');

function replaceExactly(relativePath, before, after, expectedCount = 1) {
  const file = path.join(sourceRoot, relativePath);
  const original = fs.readFileSync(file, 'utf8');
  const count = original.split(before).length - 1;
  if (count !== expectedCount) {
    throw new Error(`${relativePath}: expected ${expectedCount} exact match(es), found ${count}. Upstream source may have changed; refusing a fuzzy patch.`);
  }
  fs.writeFileSync(file, original.split(before).join(after), 'utf8');
}

function copyOverlay(relativePath) {
  const source = path.join(overlayRoot, relativePath);
  const target = path.join(sourceRoot, relativePath);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(source, target);
}

function copyRepoAsset(repoRelativePath, publicRelativePath) {
  const source = path.join(repoRoot, repoRelativePath);
  const target = path.join(sourceRoot, 'public', publicRelativePath);
  if (!fs.existsSync(source)) throw new Error(`Required Limo asset is missing: ${repoRelativePath}`);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(source, target);
}

const configFile = 'src/config.ts';
replaceExactly(configFile, "export const APP_CODE_NAME = 'A';", "export const APP_CODE_NAME = 'Limo';");
replaceExactly(configFile, "export const APP_NAME = import.meta.env.TG_APP_NAME || `Telegram Web ${APP_CODE_NAME}`;", "export const APP_NAME = import.meta.env.TG_APP_NAME || 'LimoChat';");
replaceExactly(configFile, "export const PRODUCTION_HOSTNAME = 'web.telegram.org';", "export const PRODUCTION_HOSTNAME = 'limochat.invalid';");
replaceExactly(configFile, "export const PRODUCTION_URL = 'https://web.telegram.org/a';", "export const PRODUCTION_URL = 'https://xdevelopre.github.io/limochat/';");
replaceExactly(configFile, "export const WEB_VERSION_BASE = 'https://web.telegram.org/'; // Used to redirect to other versions", "export const WEB_VERSION_BASE = 'https://xdevelopre.github.io/limochat/'; // LimoChat public entry point");
replaceExactly(configFile, "export const PAGE_TITLE_TAURI = 'Telegram Air';", "export const PAGE_TITLE_TAURI = 'LimoChat';");

const htmlFile = 'index.html';
let html = fs.readFileSync(path.join(sourceRoot, htmlFile), 'utf8');
html = html.replaceAll('Telegram is a cloud-based mobile and desktop messaging app with a focus on security and speed.', 'LimoChat — پیام‌رسان امن، سریع و هوشمند');
html = html.replaceAll('<h1>Telegram Web</h1>', '<h1>LimoChat</h1>');
html = html.replace('  <link rel="icon" href="./favicon.ico" sizes="32x32">\\n', '');
fs.writeFileSync(path.join(sourceRoot, htmlFile), html, 'utf8');

copyRepoAsset('logo.svg', 'favicon.svg');
copyRepoAsset('icon-192.png', 'apple-touch-icon.png');
copyRepoAsset('icon-192.png', 'apple-touch-icon-dev.png');
copyRepoAsset('icon-192.png', 'icon-192x192.png');
copyRepoAsset('icon-512.png', 'icon-512x512.png');
copyRepoAsset('icon-512.png', 'icon-dev-512x512.png');

const menuFile = 'src/components/left/main/LeftSideMenuItems.tsx';
replaceExactly(menuFile, 'onSelectContacts', 'onSelectApps', 3);
replaceExactly(
  menuFile,
  `      <MenuItem
        icon="group"
        onClick={onSelectApps}
      >
        {lang('MenuContacts')}
      </MenuItem>`,
  `      <MenuItem
        icon="tools"
        onClick={onSelectApps}
      >
        {lang.code.startsWith('fa') ? 'برنامه‌ها' : (lang.code.startsWith('ar') ? 'التطبيقات' : 'Apps')}
      </MenuItem>`,
);

const dropdownFile = 'src/components/common/MainMenuDropdown.tsx';
replaceExactly(dropdownFile, 'handleSelectContacts', 'handleSelectApps', 2);
replaceExactly(dropdownFile, 'onSelectContacts={handleSelectApps}', 'onSelectApps={handleSelectApps}');

const leftHeaderFile = 'src/components/left/main/LeftMainHeader.tsx';
replaceExactly(
  leftHeaderFile,
  `  const isSearchRelevant = Boolean(globalSearchChatId)
    || content === LeftColumnContent.GlobalSearch
    || content === LeftColumnContent.Contacts;`,
  `  const isSearchRelevant = Boolean(globalSearchChatId)
    || content === LeftColumnContent.GlobalSearch;`,
);

const leftMainFile = 'src/components/left/main/LeftMain.tsx';
replaceExactly(leftMainFile, `import ContactList from './ContactList.async';`, `import LimoAppsCenter from './LimoAppsCenter';`);
replaceExactly(leftMainFile, "  const { openLeftColumnContent } = getActions();", "  const { openLeftColumnContent, openQuickChatPicker } = getActions();");
replaceExactly(
  leftMainFile,
  `  const handleSelectContacts = useLastCallback(() => {
    openLeftColumnContent({ contentKey: LeftColumnContent.Contacts });
  });`,
  `  const handleSelectContacts = useLastCallback(() => {
    openQuickChatPicker();
  });`,
);
replaceExactly(
  leftMainFile,
  "        shouldHideSearch={isForumPanelVisible}",
  "        shouldHideSearch={isForumPanelVisible || content === LeftColumnContent.Contacts}",
);
replaceExactly(
  leftMainFile,
  "  contactsFilter,\\n  shouldSkipTransition,",
  "  shouldSkipTransition,",
);
replaceExactly(
  leftMainFile,
  `            case LeftColumnContent.Contacts:
              return <ContactList filter={contactsFilter} isActive={isActive} onReset={onReset} />;`,
  `            // The old Contacts navigation slot is now the Limo Apps Center.
            // Peer pickers used by new chats and group creation remain available.
            case LeftColumnContent.Contacts:
              return <LimoAppsCenter isActive={isActive} onReset={onReset} />;`,
);

copyOverlay('src/components/left/main/LimoAppsCenter.tsx');
copyOverlay('src/components/left/main/LimoAppsCenter.scss');

const expected = [
  'src/components/left/main/LimoAppsCenter.tsx',
  'src/components/left/main/LimoAppsCenter.scss',
];
for (const file of expected) {
  if (!fs.statSync(path.join(sourceRoot, file)).isFile()) throw new Error(`Overlay output missing: ${file}`);
}

console.log('Limo overlay applied: Contacts menu slot now opens the functional Limo Apps Center.');
