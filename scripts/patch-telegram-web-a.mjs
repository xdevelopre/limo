import fs from 'node:fs';
import path from 'node:path';

const sourceRoot = path.resolve(process.argv[2] || 'vendor/telegram-web-a');
function read(file) { return fs.readFileSync(path.join(sourceRoot, file), 'utf8'); }
function write(file, value) {
  const full = path.join(sourceRoot, file);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, value, 'utf8');
}
function replaceOnce(source, search, replacement, label) {
  const index = source.indexOf(search);
  if (index < 0) throw new Error('Patch anchor missing: ' + label);
  if (source.indexOf(search, index + search.length) >= 0) throw new Error('Patch anchor is not unique: ' + label);
  return source.slice(0, index) + replacement + source.slice(index + search.length);
}
function patch(file, changes) {
  let content = read(file);
  for (const [before, after, label] of changes) content = replaceOnce(content, before, after, label);
  write(file, content);
}

const APP_PANEL = "import { memo, useMemo, useState } from '../../../lib/teact/teact';\n\nimport Button from '../../ui/Button';\n\nimport './AppsPanel.scss';\n\ntype AppEntry = {\n  id: string;\n  title: string;\n  description: string;\n  emoji: string;\n  category: 'utility' | 'game' | 'shopping' | 'media';\n  url?: string;\n};\n\nconst APP_ENTRIES: AppEntry[] = [\n  { id: 'calculator', title: 'ماشین‌حساب', description: 'محاسبات پایه، بدون ارسال داده به سرور', emoji: '🧮', category: 'utility' },\n  { id: 'text-tools', title: 'ابزار متن', description: 'شمارش واژه، نویسه و خط', emoji: '📝', category: 'utility' },\n  { id: 'picker', title: 'انتخاب‌گر تصادفی', description: 'انتخاب تصادفی از فهرست گزینه‌ها', emoji: '🎯', category: 'utility' },\n  { id: 'dice', title: 'تاس آنلاین', description: 'تاس تصادفی برای بازی‌های گروهی', emoji: '🎲', category: 'game' },\n  { id: 'digikala', title: 'دیجی‌کالا', description: 'فروشگاه اینترنتی', emoji: '🛍️', category: 'shopping', url: 'https://www.digikala.com/' },\n  { id: 'torob', title: 'ترب', description: 'جست‌وجو و مقایسه قیمت کالا', emoji: '🔎', category: 'shopping', url: 'https://torob.com/' },\n  { id: 'divar', title: 'دیوار', description: 'بازار آگهی‌های آنلاین', emoji: '🏠', category: 'shopping', url: 'https://divar.ir/' },\n  { id: 'spotify', title: 'Spotify', description: 'موسیقی و پادکست', emoji: '🎧', category: 'media', url: 'https://open.spotify.com/' },\n  { id: 'aparat', title: 'آپارات', description: 'ویدیو و محتوای فارسی', emoji: '▶️', category: 'media', url: 'https://www.aparat.com/' },\n];\n\nconst AppsPanel = () => {\n  const [query, setQuery] = useState('');\n  const [category, setCategory] = useState<'all' | AppEntry['category']>('all');\n  const [activeApp, setActiveApp] = useState<string>();\n  const [firstNumber, setFirstNumber] = useState('0');\n  const [secondNumber, setSecondNumber] = useState('0');\n  const [operator, setOperator] = useState<'+' | '-' | '×' | '÷'>('+');\n  const [textValue, setTextValue] = useState('');\n  const [optionsValue, setOptionsValue] = useState('');\n  const [pickedValue, setPickedValue] = useState('');\n  const [diceValue, setDiceValue] = useState(1);\n\n  const active = APP_ENTRIES.find((entry) => entry.id === activeApp);\n  const filteredApps = useMemo(() => APP_ENTRIES.filter((entry) => {\n    const matchesCategory = category === 'all' || entry.category === category;\n    const search = query.trim().toLocaleLowerCase();\n    const matchesQuery = !search || (entry.title + ' ' + entry.description).toLocaleLowerCase().includes(search);\n    return matchesCategory && matchesQuery;\n  }), [category, query]);\n\n  const calculate = () => {\n    const a = Number(firstNumber);\n    const b = Number(secondNumber);\n    if (!Number.isFinite(a) || !Number.isFinite(b)) return 'ورودی نامعتبر است';\n    if (operator === '÷' && b === 0) return 'تقسیم بر صفر ممکن نیست';\n    const result = operator === '+' ? a + b\n      : operator === '-' ? a - b\n        : operator === '×' ? a * b\n          : a / b;\n    return Number.isFinite(result) ? String(Number(result.toFixed(8))) : 'نتیجه قابل محاسبه نیست';\n  };\n\n  const renderTool = () => {\n    if (!active) return undefined;\n    if (active.id === 'calculator') {\n      return (\n        <div className=\"LimoApps-tool\">\n          <div className=\"LimoApps-calculator-fields\">\n            <input className=\"LimoApps-field\" type=\"number\" value={firstNumber} onChange={(e) => setFirstNumber(e.currentTarget.value)} aria-label=\"عدد اول\" />\n            <select className=\"LimoApps-field\" value={operator} onChange={(e) => setOperator(e.currentTarget.value as typeof operator)} aria-label=\"عملگر\">\n              <option value=\"+\">+</option><option value=\"-\">−</option><option value=\"×\">×</option><option value=\"÷\">÷</option>\n            </select>\n            <input className=\"LimoApps-field\" type=\"number\" value={secondNumber} onChange={(e) => setSecondNumber(e.currentTarget.value)} aria-label=\"عدد دوم\" />\n          </div>\n          <div className=\"LimoApps-result\" aria-live=\"polite\">{calculate()}</div>\n        </div>\n      );\n    }\n    if (active.id === 'text-tools') {\n      const words = textValue.trim() ? textValue.trim().split(/\\s+/u).length : 0;\n      const lines = textValue ? textValue.split(/\\r?\\n/u).length : 0;\n      return (\n        <div className=\"LimoApps-tool\">\n          <textarea className=\"LimoApps-field LimoApps-textarea\" value={textValue} onChange={(e) => setTextValue(e.currentTarget.value)} placeholder=\"متن را اینجا وارد کنید…\" />\n          <div className=\"LimoApps-stat-grid\">\n            <span><b>{textValue.length}</b><small>نویسه</small></span>\n            <span><b>{words}</b><small>واژه</small></span>\n            <span><b>{lines}</b><small>خط</small></span>\n          </div>\n        </div>\n      );\n    }\n    if (active.id === 'picker') {\n      const options = optionsValue.split(/\\r?\\n/u).map((value) => value.trim()).filter(Boolean);\n      return (\n        <div className=\"LimoApps-tool\">\n          <textarea className=\"LimoApps-field LimoApps-textarea\" value={optionsValue} onChange={(e) => setOptionsValue(e.currentTarget.value)} placeholder={'هر گزینه را در یک خط بنویسید…\\nگزینه اول\\nگزینه دوم'} />\n          <Button fluid onClick={() => setPickedValue(options.length ? options[Math.floor(Math.random() * options.length)] : 'ابتدا حداقل یک گزینه وارد کنید.')}>انتخاب تصادفی</Button>\n          {pickedValue && <div className=\"LimoApps-result\" aria-live=\"polite\">{pickedValue}</div>}\n        </div>\n      );\n    }\n    if (active.id === 'dice') {\n      return (\n        <div className=\"LimoApps-tool LimoApps-dice-tool\">\n          <div className=\"LimoApps-dice-face\" aria-live=\"polite\">{['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'][diceValue - 1]}</div>\n          <Button fluid onClick={() => setDiceValue(1 + Math.floor(Math.random() * 6))}>انداختن تاس</Button>\n        </div>\n      );\n    }\n    return (\n      <div className=\"LimoApps-tool\">\n        <p>این سرویس در وب‌سایت رسمی خودش باز می‌شود. اطلاعات ورود لیموچت به سرویس بیرونی ارسال نمی‌شود.</p>\n        <Button fluid href={active.url} target=\"_blank\">بازکردن {active.title}</Button>\n      </div>\n    );\n  };\n\n  return (\n    <section className=\"LimoApps custom-scroll\" aria-label=\"مرکز برنامه‌های لیمو\">\n      <header className=\"LimoApps-header\">\n        {active ? (\n          <Button color=\"translucent\" size=\"smaller\" iconName=\"arrow-left\" onClick={() => setActiveApp(undefined)}>بازگشت</Button>\n        ) : (\n          <div><h2>برنامه‌ها</h2><p>ابزارها، سرگرمی و سرویس‌های روزمره</p></div>\n        )}\n      </header>\n      {active ? (\n        <article className=\"LimoApps-detail\">\n          <div className=\"LimoApps-app-icon\">{active.emoji}</div>\n          <h3>{active.title}</h3>\n          <p>{active.description}</p>\n          {renderTool()}\n        </article>\n      ) : (\n        <>\n          <input className=\"LimoApps-search\" type=\"search\" value={query} onChange={(e) => setQuery(e.currentTarget.value)} placeholder=\"جست‌وجوی برنامه‌ها…\" aria-label=\"جست‌وجوی برنامه‌ها\" />\n          <div className=\"LimoApps-categories\" role=\"group\" aria-label=\"دسته‌بندی برنامه‌ها\">\n            <button type=\"button\" className={category === 'all' ? 'active' : ''} onClick={() => setCategory('all')}>همه</button>\n            <button type=\"button\" className={category === 'utility' ? 'active' : ''} onClick={() => setCategory('utility')}>ابزارها</button>\n            <button type=\"button\" className={category === 'game' ? 'active' : ''} onClick={() => setCategory('game')}>سرگرمی</button>\n            <button type=\"button\" className={category === 'shopping' ? 'active' : ''} onClick={() => setCategory('shopping')}>فروشگاه</button>\n            <button type=\"button\" className={category === 'media' ? 'active' : ''} onClick={() => setCategory('media')}>رسانه</button>\n          </div>\n          <div className=\"LimoApps-grid\">\n            {filteredApps.map((entry) => (\n              <button key={entry.id} type=\"button\" className=\"LimoApps-card\" onClick={() => setActiveApp(entry.id)}>\n                <span className=\"LimoApps-app-icon\">{entry.emoji}</span>\n                <b>{entry.title}</b>\n                <small>{entry.description}</small>\n              </button>\n            ))}\n          </div>\n          {!filteredApps.length && <p className=\"LimoApps-empty\">برنامه‌ای با این مشخصات پیدا نشد.</p>}\n        </>\n      )}\n    </section>\n  );\n};\n\nexport default memo(AppsPanel);\n";
const APP_PANEL_SCSS = "@use '../../../styles/mixins';\n\n.LimoApps {\n  overflow-y: auto;\n  height: 100%;\n  padding: 1rem 1rem 2rem;\n\n  &-header {\n    display: flex;\n    align-items: center;\n    min-height: 3.25rem;\n    margin-bottom: 0.75rem;\n\n    h2 {\n      margin: 0;\n      font-size: 1.3rem;\n      font-weight: var(--font-weight-semibold);\n    }\n\n    p {\n      margin: 0.25rem 0 0;\n      color: var(--color-text-secondary);\n      font-size: 0.875rem;\n    }\n  }\n\n  &-search,\n  &-field {\n    box-sizing: border-box;\n    width: 100%;\n    min-width: 0;\n    border: 1px solid var(--color-borders);\n    border-radius: var(--border-radius-default);\n    padding: 0.75rem;\n    background: var(--color-background-secondary);\n    color: var(--color-text);\n    font: inherit;\n  }\n\n  &-categories {\n    display: flex;\n    gap: 0.5rem;\n    overflow-x: auto;\n    margin: 0.875rem 0;\n    padding-bottom: 0.25rem;\n\n    button {\n      flex: 0 0 auto;\n      border: 0;\n      border-radius: 999px;\n      padding: 0.5rem 0.875rem;\n      background: var(--color-background-secondary);\n      color: var(--color-text-secondary);\n      font: inherit;\n      cursor: pointer;\n\n      &.active {\n        background: var(--color-primary);\n        color: var(--color-white);\n      }\n    }\n  }\n\n  &-grid {\n    display: grid;\n    grid-template-columns: repeat(2, minmax(0, 1fr));\n    gap: 0.75rem;\n  }\n\n  &-card {\n    display: flex;\n    min-width: 0;\n    min-height: 8.5rem;\n    flex-direction: column;\n    align-items: flex-start;\n    gap: 0.45rem;\n    border: 1px solid var(--color-borders);\n    border-radius: 1rem;\n    padding: 0.875rem;\n    background: var(--color-background);\n    color: var(--color-text);\n    text-align: start;\n    cursor: pointer;\n    transition: background-color 150ms ease, transform 150ms ease;\n\n    &:active {\n      transform: scale(0.98);\n    }\n\n    b {\n      font-size: 0.95rem;\n    }\n\n    small {\n      color: var(--color-text-secondary);\n      font-size: 0.75rem;\n      line-height: 1.4;\n    }\n  }\n\n  &-app-icon {\n    display: grid;\n    width: 2.75rem;\n    height: 2.75rem;\n    flex: 0 0 auto;\n    place-items: center;\n    border-radius: 0.9rem;\n    background: var(--color-background-secondary);\n    font-size: 1.5rem;\n  }\n\n  &-empty {\n    padding: 1.5rem 0;\n    color: var(--color-text-secondary);\n    text-align: center;\n  }\n\n  &-detail {\n    display: flex;\n    flex-direction: column;\n    gap: 0.625rem;\n    padding: 1rem 0;\n\n    > h3 {\n      margin: 0;\n      font-size: 1.2rem;\n    }\n\n    > p {\n      margin: 0;\n      color: var(--color-text-secondary);\n    }\n  }\n\n  &-tool {\n    display: flex;\n    flex-direction: column;\n    gap: 0.75rem;\n    margin-top: 0.5rem;\n  }\n\n  &-textarea {\n    min-height: 8rem;\n    resize: vertical;\n  }\n\n  &-stat-grid {\n    display: grid;\n    grid-template-columns: repeat(3, minmax(0, 1fr));\n    gap: 0.5rem;\n\n    span {\n      display: flex;\n      flex-direction: column;\n      align-items: center;\n      gap: 0.25rem;\n      border-radius: 0.75rem;\n      padding: 0.75rem 0.5rem;\n      background: var(--color-background-secondary);\n    }\n\n    small {\n      color: var(--color-text-secondary);\n    }\n  }\n\n  &-calculator-fields {\n    display: grid;\n    grid-template-columns: minmax(0, 1fr) 4rem minmax(0, 1fr);\n    gap: 0.5rem;\n  }\n\n  &-result {\n    overflow-wrap: anywhere;\n    border-radius: 0.75rem;\n    padding: 1rem;\n    background: var(--color-background-secondary);\n    font-size: 1.25rem;\n    font-weight: var(--font-weight-semibold);\n    text-align: center;\n  }\n\n  &-dice-tool {\n    align-items: center;\n  }\n\n  &-dice-face {\n    display: grid;\n    width: 8rem;\n    height: 8rem;\n    place-items: center;\n    border: 1px solid var(--color-borders);\n    border-radius: 1.5rem;\n    background: var(--color-background-secondary);\n    font-size: 5rem;\n  }\n}\n\n@media (max-width: 420px) {\n  .LimoApps {\n    padding-inline: 0.75rem;\n\n    &-grid {\n      gap: 0.5rem;\n    }\n\n    &-card {\n      min-height: 8rem;\n      padding: 0.7rem;\n    }\n  }\n}\n";

patch('src/config.ts', [
  ["export const APP_CODE_NAME = 'A';", "export const APP_CODE_NAME = 'Limo';", 'brand code name'],
  ["export const APP_NAME = import.meta.env.TG_APP_NAME || \`Telegram Web \${APP_CODE_NAME}\`;", "export const APP_NAME = import.meta.env.TG_APP_NAME || 'LimoChat';", 'brand application name'],
  ["export const PRODUCTION_HOSTNAME = 'web.telegram.org';", "export const PRODUCTION_HOSTNAME = 'limochat.invalid';", 'hide Telegram-version switch'],
  ["export const PRODUCTION_URL = 'https://web.telegram.org/a';", "export const PRODUCTION_URL = 'https://xdevelopre.github.io/limochat/';", 'brand production URL'],
  ["export const WEB_VERSION_BASE = 'https://web.telegram.org/'; // Used to redirect to other versions", "export const WEB_VERSION_BASE = 'https://xdevelopre.github.io/limochat/'; // LimoChat public URL", 'brand web version URL'],
  ["export const PAGE_TITLE_TAURI = 'Telegram Air';", "export const PAGE_TITLE_TAURI = 'LimoChat';", 'brand desktop title'],
]);

let html = read('index.html');
html = html.replaceAll('Telegram is a cloud-based mobile and desktop messaging app with a focus on security and speed.', 'LimoChat — پیام‌رسان امن، سریع و هوشمند');
html = html.replaceAll('<h1>Telegram Web</h1>', '<h1>LimoChat</h1>');
write('index.html', html);

patch('src/types/index.ts', [
  ["  NewGroupStep2,\n  News,\n}", "  NewGroupStep2,\n  News,\n  Apps,\n}", 'add Apps left-column route'],
]);

patch('src/components/common/MainMenuDropdown.tsx', [
  ["  const handleSelectContacts = useLastCallback(() => {\n    openLeftColumnContent({ contentKey: LeftColumnContent.Contacts });\n  });",
   "  const handleSelectApps = useLastCallback(() => {\n    closeForumPanel();\n    closeCommunityPanel();\n    openLeftColumnContent({ contentKey: LeftColumnContent.Apps });\n  });", 'Apps route handler'],
  ["        onSelectContacts={handleSelectContacts}", "        onSelectApps={handleSelectApps}", 'Apps route prop'],
]);

patch('src/components/left/main/LeftSideMenuItems.tsx', [
  ["  onSelectContacts: NoneToVoidFunction;", "  onSelectApps: NoneToVoidFunction;", 'Apps prop type'],
  ["  onSelectContacts,\n  onSelectNews,", "  onSelectApps,\n  onSelectNews,", 'Apps prop destructure'],
  ["      <MenuItem\n        icon=\"group\"\n        onClick={onSelectContacts}\n      >\n        {lang('MenuContacts')}\n      </MenuItem>",
   "      <MenuItem\n        icon=\"webapp\"\n        onClick={onSelectApps}\n        testId=\"main-menu-apps\"\n      >\n        برنامه‌ها\n      </MenuItem>", 'replace Contacts menu item with Apps'],
]);

patch('src/components/left/main/LeftMain.tsx', [
  ["import ContactList from './ContactList.async';",
   "import ContactList from './ContactList.async';\nimport AppsPanel from '../apps/AppsPanel';", 'import AppsPanel'],
  ["        shouldHideSearch={isForumPanelVisible}",
   "        shouldHideSearch={isForumPanelVisible || content === LeftColumnContent.Apps}", 'hide header search on Apps'],
  ["            case LeftColumnContent.Contacts:\n              return <ContactList filter={contactsFilter} isActive={isActive} onReset={onReset} />;",
   "            case LeftColumnContent.Apps:\n              return <AppsPanel />;\n            case LeftColumnContent.Contacts:\n              return <ContactList filter={contactsFilter} isActive={isActive} onReset={onReset} />;", 'render Apps panel'],
]);

patch('src/components/left/main/LeftMainHeader.tsx', [
  ["  const areContactsVisible = content === LeftColumnContent.Contacts;\n  const hasMenu = content === LeftColumnContent.ChatList;",
   "  const areContactsVisible = content === LeftColumnContent.Contacts;\n  const isAppsVisible = content === LeftColumnContent.Apps;\n  const hasMenu = content === LeftColumnContent.ChatList;", 'Apps visibility'],
  ["  const isSearchRelevant = Boolean(globalSearchChatId)\n    || content === LeftColumnContent.GlobalSearch\n    || content === LeftColumnContent.Contacts;",
   "  const isSearchRelevant = !isAppsVisible && (Boolean(globalSearchChatId)\n    || content === LeftColumnContent.GlobalSearch\n    || content === LeftColumnContent.Contacts);", 'disable search focus for Apps'],
]);

write('src/components/left/apps/AppsPanel.tsx', APP_PANEL);
write('src/components/left/apps/AppsPanel.scss', APP_PANEL_SCSS);

const repoRoot = path.resolve(process.env.GITHUB_WORKSPACE || process.cwd());
for (const [from, to] of [
  ['logo.svg', 'favicon.svg'],
  ['icon-192.png', 'apple-touch-icon.png'],
  ['icon-192.png', 'icon-192x192.png'],
  ['icon-512.png', 'icon-512x512.png'],
  ['icon-512.png', 'icon-maskable-512x512.png'],
]) {
  const source = path.join(repoRoot, from);
  const target = path.join(sourceRoot, 'public', to);
  if (fs.existsSync(source)) fs.copyFileSync(source, target);
}

patch('src/components/auth/Auth.scss', [
  ['url("../../assets/telegram-logo.svg")', 'url("../../assets/limo-logo.svg")', 'LimoChat auth logo'],
]);
patch('src/components/common/UiLoader.tsx', [
  ["import telegramLogoPath from '../../assets/telegram-logo.svg';", "import telegramLogoPath from '../../assets/limo-logo.svg';", 'LimoChat loading logo'],
]);
patch('src/components/auth/AuthPhoneNumber.tsx', [
  [
    `        <p className="note">{lang('StartText')}</p>`,
    `        <p className="note">{lang('StartText')}</p>
        <p className="limo-api-disclosure">
          {lang.code.startsWith('fa')
            ? 'لیموچت یک کلاینت مستقل است و برای اتصال از Telegram API استفاده می‌کند؛ محصول رسمی یا مورد تأیید تلگرام نیست.'
            : lang.code.startsWith('ar')
              ? 'ليموچات تطبيق مستقل يستخدم Telegram API للاتصال، وليس تطبيقاً رسمياً أو معتمداً من تيليجرام.'
              : 'LimoChat is an independent client that uses the Telegram API. It is not an official or Telegram-endorsed app.'}
        </p>`,
    'Telegram API transparency notice',
  ],
]);
const limoLogoSource = path.join(repoRoot, 'logo.svg');
const limoLogoTarget = path.join(sourceRoot, 'src/assets/limo-logo.svg');
if (!fs.existsSync(limoLogoSource)) throw new Error('LimoChat logo.svg is missing.');
fs.copyFileSync(limoLogoSource, limoLogoTarget);

console.log('Applied LimoChat identity and Apps-menu overlay to pinned Telegram Web A source.');
