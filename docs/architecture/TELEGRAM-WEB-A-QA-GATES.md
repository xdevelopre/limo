# Telegram Web A → LimoChat — برنامهٔ QA و معیارهای پذیرش

این سند معیارهای اجباری مهاجرت مرحله‌ای را تعریف می‌کند. عبور نکردن از هر دروازهٔ بحرانی به معنی توقف انتشار است.

## A. خط مبنای ثبت‌شده

آخرین commit بررسی‌شدهٔ `main`:
`f2ab6a0ccdb24870adcdb4a1e23b2edf4bf2df92` — LimoChat 2.24.2 — ۱۹ دسامبر ۲۰۲۶.

| Workflow | نتیجهٔ آخرین اجرای بررسی‌شده |
|---|---|
| Limo Chat static validation | PASS |
| Limo AI Browser Smoke | PASS |
| Limo Chat browser smoke | **FAIL** |

### اشکال‌های باز در تست مرورگر فعلی
در اجرای مرورگر اصلی، هر دو سناریوی desktop Chromium و android-mobile Chromium شکست خوردند:
- Service Worker در scope سایت ثبت/فعال نمی‌شود؛ registration بدون خطای ثبت‌شده برمی‌گردد اما worker فعال و controller وجود ندارد.
- Cache پوسته و فایل‌های core/voice تشکیل نمی‌شود.
- SDK سوپابیس در cache آفلاین وجود ندارد.
- راه‌اندازی کامل برنامه بدون اینترنت ممکن نیست.
- پس از بازگشت اینترنت، رویداد بیدارسازی همگام‌سازی اجرا نمی‌شود.
- در ادامه سناریو، دکمهٔ ورود خوش‌آمدگویی قابل کلیک نیست، چون برنامه پس از شکست مسیر offline در وضعیت آماده قرار نگرفته است.

در عین حال، پاسخ HTTP 200 سایت، تطبیق hash فایل‌های release، boot آنلاین هسته و Auth، دسترسی endpointهای Auth/PostgREST، router دستیار و تعدادی از ماژول‌ها در همین run موفق بوده‌اند. مشکل دقیق نصب Service Worker هنوز ریشه‌یابی نشده و نباید با حدس تغییر داده شود.

## B. دروازهٔ صفر — تثبیت نسخهٔ فعلی

- [ ] بازتولید شکست Service Worker در desktop Chromium.
- [ ] بازتولید شکست Service Worker در Android/mobile Chromium.
- [ ] ثبت خطای واقعی install/fetch/cache با instrumentation موقت و بدون افشای token.
- [ ] مشخص‌کردن علت دقیق عدم activation؛ بررسی SHA-256 manifest، cache quota، درخواست‌های cross-origin، MIME/CORS و خطای install.
- [ ] اصلاح محدود و کوچک؛ عدم تغییر هم‌زمان boot/auth و cache، مگر آنکه log ثابت کند علت به آن مرتبط است.
- [ ] اجرای مجدد workflow اصلی و AI workflow.
- [ ] اثبات boot آنلاین و offline و reconnect روی دو viewport.
- [ ] تأیید اینکه دادهٔ کاربر در IndexedDB/localStorage و Supabase دست‌نخورده باقی مانده است.

**معیار عبور:** همهٔ تست‌های خط مبنا PASS؛ هیچ خطای JS یا درخواست first-party ناموفق وجود نداشته باشد.

## C. دروازهٔ یک — یکپارچه‌سازی سورس Telegram

- [ ] ثبت SHA دقیق commit upstream و فایل LICENSE.
- [ ] نصب با نسخهٔ Node/npm سازگار با `package.json` همان snapshot.
- [ ] اجرای `npm ci`.
- [ ] اجرای `npm run check`.
- [ ] اجرای `npm test`.
- [ ] اجرای `npm run build:production`.
- [ ] کنترل حجم artifact و جداکردن worker/media bundleها.
- [ ] بررسی license notices تمام dependencyها و منابع.
- [ ] build با متغیرهای Telegram API حذف‌شده باید برای پوستهٔ Limo امکان‌پذیر باشد؛ هیچ درخواست MTProto نباید پیش از پیاده‌سازی LimoBackend اجرا شود.

**معیار عبور:** build تکرارپذیر و قابل‌بازتولید، lint/typecheck/test بدون خطا، و نبود وابستگی runtime به Telegram login/API.

## D. دروازهٔ دو — Auth و حساب کاربری

- [ ] ثبت‌نام کاربر آزمایشی با ایمیل/روش پشتیبانی‌شده در Supabase.
- [ ] ورود و خروج.
- [ ] refresh نشست و reload صفحه.
- [ ] بازیابی رمز.
- [ ] منقضی‌کردن/لغو نشست و کنترل دستگاه.
- [ ] پروفایل، تغییر نام/عکس/بیو، شناسه عمومی.
- [ ] چند حساب و تعویض حساب.
- [ ] کاربر تعلیق‌شده و نقش مدیر.
- [ ] عدم نمایش اطلاعات private یک کاربر به دیگری.

**معیار عبور:** همهٔ سناریوها با دادهٔ آزمایشی؛ هیچ توکن یا secret در URL/log/DOM ذخیره نشود.

## E. دروازهٔ سه — گفتگو و پیام‌رسانی

- [ ] ایجاد گفتگوی خصوصی و عضوگیری.
- [ ] فهرست گفتگوها و آخرین پیام.
- [ ] صفحه‌بندی تاریخچه و بازیابی اسکرول.
- [ ] ارسال متن و جلوگیری از duplicate با `client_message_id`.
- [ ] edit/delete/reply/reaction/pin.
- [ ] وضعیت sent/delivered/read و read receipt.
- [ ] پیام‌های چندخطی، RTL/LTR، emoji و متن بلند.
- [ ] reconnect و بازیابی پیام‌های ازدست‌رفته.
- [ ] ارسال هم‌زمان از دو مرورگر/دستگاه.
- [ ] محدودیت نرخ و خطاهای شبکه.
- [ ] پیام‌های زمان‌دار و expire بدون حذف ناخواستهٔ فایل‌های دیگر.

**معیار عبور:** هر پیام فقط یک بار در DB ثبت شود؛ ترتیب پیام‌ها پایدار باشد؛ realtime و history به یک وضعیت برسند.

## F. دروازهٔ چهار — گروه، کانال و جامعه

- [ ] ساخت/ویرایش گروه و کانال.
- [ ] roleها و مجوز owner/admin/member/subscriber.
- [ ] دعوت و پذیرش دعوت.
- [ ] جلوگیری از ارسال توسط عضو فاقد مجوز.
- [ ] خروج، حذف عضو و revoke دعوت.
- [ ] اتاق عمومی و پیام‌های آن.
- [ ] نظرسنجی و رأی.
- [ ] وضعیت online/presence و آخرین بازدید بر اساس تنظیم حریم خصوصی.

**معیار عبور:** هیچ کاربر غیرعضو یا عضو فاقد مجوز نتواند داده یا عملیات خصوصی را دریافت/اجرا کند.

## G. دروازهٔ پنج — رسانه، صدا و تماس

- [ ] آپلود تصویر و فایل با کنترل حجم و MIME.
- [ ] بررسی RLS و Storage ownership برای خواندن/نوشتن/حذف.
- [ ] دانلود فایل و لینک‌های امضاشده با عمر محدود.
- [ ] پخش و ارسال ویس و خطاهای مجوز میکروفون.
- [ ] تماس صوتی/تصویری WebRTC، offer/answer و ICE.
- [ ] قطع تماس، timeout، برگشت از background و تغییر شبکه.
- [ ] بررسی مصرف حافظه و باتری روی گوشی میان‌رده.

**معیار عبور:** تماس و رسانه روی دو مرورگر واقعی و دستگاه موبایل آزمایش شوند؛ هیچ دسترسی Storage عمومی ناخواسته نباشد.

## H. دروازهٔ شش — ویژگی‌های اختصاصی Limo

- [ ] دستیار هوش مصنوعی از Limo AI Worker؛ پاسخ جریانی و خطا/timeout.
- [ ] Limo World و استوری‌ها.
- [ ] Contact Notebook و مسدودسازی.
- [ ] Security Chat و رمزنگاری client-side.
- [ ] App Center و تبلیغات.
- [ ] اشتراک ویژه و تاریخ انقضا.
- [ ] پنل مدیریت، گزارش‌ها و audit log.
- [ ] اعلان‌های داخلی و Push.
- [ ] زبان‌های فارسی، انگلیسی و عربی و تغییر جهت.
- [ ] برند LimoChat و تمام deep linkها.

**معیار عبور:** هیچ ماژول اصلی حذف یا فقط به شکل ظاهری/غیرفعال جایگزین نشده باشد؛ عملیات واقعی به backend متصل و مجوزسنجی شده باشد.

## I. ماتریس دستگاه و عملکرد

| محیط | معیار |
|---|---|
| Desktop Chromium | boot، auth، chat، realtime، media، PWA |
| Android Chromium/WebView | لمس، keyboard، viewport، back، media، memory |
| Android 9 WebView | سازگاری feature detection، عدم crash، fallback |
| شبکهٔ ضعیف | timeout، retry محدود، جلوگیری از ارسال تکراری |
| قطع/وصل اینترنت | cache shell، وضعیت UI و resync |
| RTL/LTR | پیام‌های دریافتی/ارسالی، اعداد، تاریخ، input |

- [ ] بدون خطای uncaught JS.
- [ ] بدون درخواست first-party ناخواستهٔ 4xx/5xx.
- [ ] بدون layout overflow افقی در viewport موبایل.
- [ ] بدون پریدن scroll هنگام ورود پیام جدید.
- [ ] کادر composer با چند خط رشد کنترل‌شده داشته باشد.
- [ ] بودجهٔ bundle و زمان boot ثبت و با خط مبنا مقایسه شود.
- [ ] حافظه و cache دارای سقف و سیاست پاکسازی غیرمخرب باشند.

## J. امنیت و داده

- [ ] RLS روشن روی تمام exposed tables.
- [ ] تست منفی برای دسترسی غیرعضو و جعل user_id.
- [ ] هیچ service_role/secret داخل bundle و سورس عمومی.
- [ ] کنترل تمام RPCها و functionهای privileged.
- [ ] realtime private channel authorization.
- [ ] اعتبارسنجی MIME، اندازه و مالکیت فایل.
- [ ] dependency/license audit.
- [ ] backup و export قابل‌بازیابی قبل از release.
- [ ] اجرای migration فقط additive و نسخه‌دار؛ هیچ reset/drop/truncate.
- [ ] آزمون restore و rollback روی محیط غیرتولیدی.

## K. دروازهٔ انتشار

انتشار به `main` فقط وقتی مجاز است که:
1. تمام workflowهای استاتیک، AI و browser در CI سبز باشند.
2. تست desktop و موبایل در preview موفق باشند.
3. Auth، چت خصوصی، realtime، رسانه و تماس با Supabase واقعی و حساب آزمایشی تست شده باشند.
4. مقایسهٔ قبل/بعد تعداد کاربران، گفتگوها و پیام‌های نمونه بدون تغییر ناخواسته باشد.
5. backup، hash manifest و rollback plan آماده باشند.
6. مجوز GPL و noticeها بررسی شده باشند.
7. نسخه و build ID در `index.html`, `sw.js`, `release-integrity.json` و تست‌ها یکسان باشد.
8. Pages پس از انتشار HTTP 200 بدهد و browser smoke روی آدرس نهایی دوباره PASS شود.

**حکم انتشار فعلی: BLOCKED.** در خط مبنای فعلی browser smoke شکست دارد و هنوز هیچ کد Telegram-derived در برنامه ادغام نشده است.
