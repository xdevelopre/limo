import { memo, useState } from '../../../lib/teact/teact';
import { getActions } from '../../../global';
import { LeftColumnContent, SettingsScreens } from '../../../types';

import useHistoryBack from '../../../hooks/useHistoryBack';
import useLastCallback from '../../../hooks/useLastCallback';
import useLang from '../../../hooks/useLang';

import Button from '../../ui/Button';

import './LimoAppsCenter.scss';

type OwnProps = {
  isActive: boolean;
  onReset: NoneToVoidFunction;
};

type AppId = 'dice' | 'text-tools' | 'picker' | 'calculator' | 'poll';

type AppEntry = {
  id: AppId;
  icon: string;
  faTitle: string;
  enTitle: string;
  arTitle: string;
  faDescription: string;
  enDescription: string;
  arDescription: string;
  category: 'game' | 'utility' | 'social';
};

const APPS: AppEntry[] = [
  {
    id: 'dice',
    icon: '🎲',
    faTitle: 'تاس آنلاین',
    enTitle: 'Dice',
    arTitle: 'النرد',
    faDescription: 'تاس تصادفی برای بازی‌های گروهی',
    enDescription: 'A random dice for group games',
    arDescription: 'نرد عشوائي للألعاب الجماعية',
    category: 'game',
  },
  {
    id: 'poll',
    icon: '📊',
    faTitle: 'نظرسنجی گروهی',
    enTitle: 'Group polls',
    arTitle: 'استطلاعات المجموعة',
    faDescription: 'برای تصمیم‌گیری در گفتگوهای گروهی',
    enDescription: 'Make decisions together in group chats',
    arDescription: 'اتخذوا القرارات معاً في المجموعات',
    category: 'social',
  },
  {
    id: 'text-tools',
    icon: '✍️',
    faTitle: 'ابزار متن',
    enTitle: 'Text tools',
    arTitle: 'أدوات النص',
    faDescription: 'شمارش واژه‌ها، حروف و سطرها',
    enDescription: 'Count words, characters and lines',
    arDescription: 'عد الكلمات والأحرف والأسطر',
    category: 'utility',
  },
  {
    id: 'picker',
    icon: '🎯',
    faTitle: 'انتخاب‌گر تصادفی',
    enTitle: 'Random picker',
    arTitle: 'اختيار عشوائي',
    faDescription: 'انتخاب تصادفی از فهرست گزینه‌ها',
    enDescription: 'Pick a random item from a list',
    arDescription: 'اختر عنصراً عشوائياً من القائمة',
    category: 'utility',
  },
  {
    id: 'calculator',
    icon: '🧮',
    faTitle: 'ماشین‌حساب',
    enTitle: 'Calculator',
    arTitle: 'آلة حاسبة',
    faDescription: 'محاسبهٔ چهار عمل اصلی',
    enDescription: 'A simple four-operation calculator',
    arDescription: 'آلة حاسبة للعمليات الأربع',
    category: 'utility',
  },
];

function calculateSimpleExpression(value: string) {
  const match = value.trim().replace(/,/g, '.').match(/^(-?\d+(?:\.\d+)?)\s*([+\-*/])\s*(-?\d+(?:\.\d+)?)$/);
  if (!match) return undefined;

  const left = Number(match[1]);
  const right = Number(match[3]);
  let result: number;

  switch (match[2]) {
    case '+': result = left + right; break;
    case '-': result = left - right; break;
    case '*': result = left * right; break;
    case '/':
      if (right === 0) return undefined;
      result = left / right;
      break;
    default: return undefined;
  }

  return Number.isFinite(result) ? String(Number(result.toPrecision(12))) : undefined;
}

function getRandomIndex(length: number) {
  if (length <= 0) return -1;

  const values = new Uint32Array(1);
  if (window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(values);
    return values[0] % length;
  }

  return Math.floor(Math.random() * length);
}

const LimoAppsCenter = ({ isActive, onReset }: OwnProps) => {
  const lang = useLang();
  const isPersian = lang.code.startsWith('fa');
  const isArabic = lang.code.startsWith('ar');
  const text = (fa: string, en: string, ar: string = fa) => (isPersian ? fa : isArabic ? ar : en);
  const { openLeftColumnContent, openSettingsScreen } = getActions();

  const [selectedApp, setSelectedApp] = useState<AppId>();
  const [category, setCategory] = useState<'all' | AppEntry['category']>('all');
  const [query, setQuery] = useState('');
  const [toolText, setToolText] = useState('');
  const [toolResult, setToolResult] = useState('');

  const handleBack = useLastCallback(() => {
    if (selectedApp) {
      setSelectedApp(undefined);
      setToolText('');
      setToolResult('');
      return;
    }
    onReset();
  });

  useHistoryBack({ isActive, onBack: handleBack });

  const selectedEntry = APPS.find((app) => app.id === selectedApp);
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const filteredApps = APPS.filter((app) => {
    const matchesCategory = category === 'all' || app.category === category;
    const searchableText = [
      app.faTitle, app.enTitle, app.arTitle,
      app.faDescription, app.enDescription, app.arDescription,
    ].join(' ').toLocaleLowerCase();
    return matchesCategory && (!normalizedQuery || searchableText.includes(normalizedQuery));
  });

  const openApp = useLastCallback((id: AppId) => {
    setToolText('');
    setToolResult('');
    setSelectedApp(id);
  });

  const runTool = useLastCallback(() => {
    if (selectedApp === 'dice') {
      const result = getRandomIndex(6) + 1;
      setToolResult(String(result));
      return;
    }

    if (selectedApp === 'picker') {
      const options = toolText.split(/\r?\n/).map((item) => item.trim()).filter(Boolean);
      const index = getRandomIndex(options.length);
      setToolResult(index < 0 ? text('ابتدا چند گزینه وارد کن.', 'Enter at least one option.', 'أدخل خياراً واحداً على الأقل.') : options[index]);
      return;
    }

    if (selectedApp === 'calculator') {
      const result = calculateSimpleExpression(toolText);
      setToolResult(result ?? text('عبارت معتبر نیست؛ نمونه: 12 + 5', 'Invalid expression; example: 12 + 5', 'العملية غير صحيحة؛ مثال: 12 + 5'));
    }
  });

  function renderTool() {
    if (selectedApp === 'dice') {
      return (
        <div className="limo-app-tool limo-dice-tool">
          <div className="limo-dice-result" aria-live="polite">{toolResult || '⚄'}</div>
          <Button fluid onClick={runTool}>{text('پرتاب تاس', 'Roll dice', 'ارمِ النرد')}</Button>
          <p>{text('هر بار یک عدد تصادفی بین ۱ تا ۶ تولید می‌شود.', 'Each roll generates a random number from 1 to 6.', 'كل رمية تنتج رقماً عشوائياً من ١ إلى ٦.')}</p>
        </div>
      );
    }

    if (selectedApp === 'text-tools') {
      const words = toolText.trim() ? toolText.trim().split(/\s+/u).length : 0;
      const lines = toolText ? toolText.split(/\r?\n/).length : 0;
      return (
        <div className="limo-app-tool">
          <textarea
            className="limo-app-textarea"
            value={toolText}
            onChange={(event) => setToolText(event.currentTarget.value)}
            placeholder={text('متن را اینجا وارد کن…', 'Enter text here…', 'أدخل النص هنا…')}
          />
          <div className="limo-text-stats">
            <span><b>{toolText.length}</b>{text('حرف', 'Characters', 'أحرف')}</span>
            <span><b>{words}</b>{text('واژه', 'Words', 'كلمات')}</span>
            <span><b>{lines}</b>{text('سطر', 'Lines', 'أسطر')}</span>
          </div>
        </div>
      );
    }

    if (selectedApp === 'picker') {
      return (
        <div className="limo-app-tool">
          <textarea
            className="limo-app-textarea"
            value={toolText}
            onChange={(event) => setToolText(event.currentTarget.value)}
            placeholder={text('هر گزینه را در یک سطر بنویس…', 'Enter one option per line…', 'اكتب كل خيار في سطر…')}
          />
          <Button fluid onClick={runTool}>{text('انتخاب تصادفی', 'Pick randomly', 'اختر عشوائياً')}</Button>
          {toolResult && <div className="limo-app-tool-result" aria-live="polite">{toolResult}</div>}
        </div>
      );
    }

    if (selectedApp === 'calculator') {
      return (
        <div className="limo-app-tool">
          <input
            className="limo-app-input"
            inputMode="decimal"
            value={toolText}
            onChange={(event) => setToolText(event.currentTarget.value)}
            placeholder={text('مثلاً 12 + 5', 'Example: 12 + 5', 'مثال: 12 + 5')}
          />
          <Button fluid onClick={runTool}>{text('محاسبه', 'Calculate', 'احسب')}</Button>
          {toolResult && <div className="limo-app-tool-result" aria-live="polite">{toolResult}</div>}
        </div>
      );
    }

    return (
      <div className="limo-app-tool limo-poll-info">
        <div className="limo-poll-icon">📊</div>
        <p>{text('نظرسنجی‌های گروهی در گفتگوها و اتاق‌های لیمو در دسترس هستند.', 'Group polls are available inside Limo conversations and rooms.', 'تتوفر استطلاعات المجموعة داخل محادثات وغرف ليمو.')}</p>
        <Button fluid onClick={onReset}>{text('رفتن به گفتگوها', 'Go to chats', 'الانتقال إلى المحادثات')}</Button>
      </div>
    );
  }

  return (
    <div className="limo-apps-center custom-scroll" dir={lang.isRtl ? 'rtl' : 'ltr'}>
      {selectedEntry ? (
        <div className="limo-apps-detail">
          <div className="limo-apps-detail-header">
            <Button color="translucent" iconName="arrow-left" onClick={handleBack}>
              {text('بازگشت', 'Back', 'رجوع')}
            </Button>
            <span className="limo-apps-detail-icon">{selectedEntry.icon}</span>
            <div className="limo-apps-detail-title">
              <h2>{isPersian ? selectedEntry.faTitle : isArabic ? selectedEntry.arTitle : selectedEntry.enTitle}</h2>
              <p>{isPersian ? selectedEntry.faDescription : isArabic ? selectedEntry.arDescription : selectedEntry.enDescription}</p>
            </div>
          </div>
          {renderTool()}
        </div>
      ) : (
        <>
          <header className="limo-apps-header">
            <div>
              <div className="limo-apps-eyebrow">LIMO / APPS</div>
              <h2>{text('مرکز برنامه‌های لیمو', 'Limo Apps', 'تطبيقات ليمو')}</h2>
              <p>{text('ابزارها و برنامه‌های کوچک در یک فضای یکپارچه.', 'Utilities and mini apps in one place.', 'أدوات وتطبيقات صغيرة في مكان واحد.')}</p>
            </div>
            <Button
              color="translucent"
              round
              iconName="settings"
              ariaLabel={text('تنظیمات', 'Settings', 'الإعدادات')}
              onClick={() => openSettingsScreen({ screen: SettingsScreens.Main })}
            />
          </header>

          <label className="limo-apps-search">
            <span aria-hidden="true">⌕</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.currentTarget.value)}
              placeholder={text('جستجوی برنامه‌ها…', 'Search apps…', 'ابحث عن التطبيقات…')}
            />
          </label>

          <div className="limo-apps-categories" role="group" aria-label={text('دسته‌بندی برنامه‌ها', 'App categories', 'فئات التطبيقات')}>
            {([
              ['all', text('همه', 'All', 'الكل')],
              ['utility', text('ابزارها', 'Utilities', 'الأدوات')],
              ['game', text('سرگرمی', 'Games', 'الألعاب')],
              ['social', text('اجتماعی', 'Social', 'اجتماعي')],
            ] as const).map(([id, label]) => (
              <button
                type="button"
                key={id}
                className={category === id ? 'active' : ''}
                onClick={() => setCategory(id)}
                aria-pressed={category === id}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="limo-apps-grid">
            {filteredApps.map((app) => (
              <button
                type="button"
                key={app.id}
                className="limo-apps-card"
                onClick={() => openApp(app.id)}
              >
                <span className="limo-apps-card-icon">{app.icon}</span>
                <span className="limo-apps-card-title">{isPersian ? app.faTitle : isArabic ? app.arTitle : app.enTitle}</span>
                <span className="limo-apps-card-description">{isPersian ? app.faDescription : isArabic ? app.arDescription : app.enDescription}</span>
                <span className="limo-apps-card-open">{text('بازکردن', 'Open', 'فتح')} <span aria-hidden="true">↗</span></span>
              </button>
            ))}
            {!filteredApps.length && (
              <div className="limo-apps-empty">{text('برنامه‌ای پیدا نشد.', 'No apps found.', 'لم يتم العثور على تطبيقات.')}</div>
            )}
          </div>

          <div className="limo-apps-footer">
            <button type="button" onClick={() => openLeftColumnContent({ contentKey: LeftColumnContent.News })}>
              <span>🌐</span>
              <span>{text('اخبار و تازه‌ها', 'News and updates', 'الأخبار والتحديثات')}</span>
            </button>
            <button type="button" onClick={onReset}>
              <span>💬</span>
              <span>{text('بازگشت به گفتگوها', 'Back to chats', 'العودة إلى المحادثات')}</span>
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default memo(LimoAppsCenter);
