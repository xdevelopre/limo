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

const leftMainFile = 'src/components/left/main/LeftMain.tsx';
replaceExactly(leftMainFile, `import ContactList from './ContactList.async';`, `import LimoAppsCenter from './LimoAppsCenter';`);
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
