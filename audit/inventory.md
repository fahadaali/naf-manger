# الجرد — naf-manger («إدارة العملاء»)

المرحلة ١ من `link-platform`. قراءة فقط، ولم يُعدَّل كود.
المرجع: `fahadaali/naf-ui` على `main` عند `a1e3ddb` (v2.32.0)، ومعه قرارات المالك في PR #112 (مدموج في v2.32.0).
نطاق الفحص: `src/` و`worker/` و`index.html`، دون `src/registry/naf/` (نسخ من السجلّ تُقارن به حرفياً في القسم ٤).

## ١. الإطار والبناء

| البند | القيمة |
|---|---|
| الإطار | Vite 5.4، React 18.3، TypeScript 5.5 |
| التنسيق | Tailwind v4.3 عبر `@tailwindcss/vite`؛ `tailwind.config.js` و`postcss.config.js` فارغان عمداً بتعليق |
| نقطة الأنماط | `src/index.css`: تستورد `naf-theme.css` ثم `naf-font.css` ثم `naf-currency.css` فقط |
| الخادم | Cloudflare Worker (`worker/index.js`)، مع D1 وKV وR2، و`run_worker_first = true` |
| المصادقة | `naf-auth#v3.4.0` |
| النشر | `.github/workflows/deploy.yml` عند الدفع إلى `main` (wrangler) |
| التوجيه | حالة React (`activeTab`) في `App.tsx`، بلا موجّه ولا عناوين URL للأقسام |
| الرسوم | chart.js 4 مع react-chartjs-2؛ الألوان من `src/lib/chart-tokens.ts` (تقرأ متغيّرات CSS) |

## ٢. الاعتماديات المثبّتة

| الحزمة | الإصدار | السجلّ |
|---|---|---|
| `lucide-react` | `1.27.0` بلا `^` | يطابق |
| `@emran-alhaddad/saudi-riyal-font` | `1.1.0` | يطابق |
| `@fontsource/ibm-plex-sans-arabic` | `^5.3.0` | يطابق |
| `@radix-ui/react-dialog` و`react-slot` | موجودتان | تنقص: `react-dropdown-menu` و`react-popover` و`react-tooltip`، ويلزم بعضها لـ`AccountMenu` وغيره |

## ٣. الوضع الداكن والمظهر

- `.dark` على الجذر، ومُبدِّل بثلاث حالات (`theme-toggle` نسخة قديمة) في **القائمة الجانبية**.
- الاختيار في `localStorage('naf-theme')`، و`index.html` يحمل سكربت إقلاع محلياً بدل `APPEARANCE_BOOT_SCRIPT`.
- لا `naf-appearance-lib`، ولا قراءة للحساب في `naf-id`، ولا `data-glass` ولا `data-backdrop`.
- وسما `theme-color` موجودان بتعليق (الاستثناء ٤). لم أتحقّق من أن قيمتيهما تطابقان `--background` في 2.32.0 بعد التحديث.

## ٤. ما نُسخ من السجلّ (`src/registry/naf/`) مقابل 2.32.0

| الملف | الحالة |
|---|---|
| `ui/badge` و`ui/alert` و`ui/table` و`brand/naf-logo` و`currency/naf-currency.css` و`font/naf-font.css` و`currency/OFL.txt` | مطابق حرفياً |
| `naf-theme.css` | متأخر: 668 سطراً مختلفاً، و0 رمز `glass` مقابل 46 في السجلّ (ثيم ما قبل 2.0) |
| `currency/money.tsx` | متأخر: ينقصه `RiyalSymbol` (جديد في 2.32.0) |
| `lib/format.ts` | متأخر: 10 تصديرات مقابل 23 |
| `lib/utils.ts` | متأخر: 43 سطراً مختلفاً |
| `ui/dialog` و`ui/card` و`ui/theme-toggle` | متأخرة (55 و36 و136 سطراً) |
| `ui/button` و`ui/input` و`ui/select` و`ui/textarea` | فروق صغيرة (2 إلى 8 أسطر) |

غير موجود ويلزم سحبه: `naf-rules` (`CLAUDE.md` و`naf-terms.md` و`naf-icons.md`)، و`naf-skills`، و`naf-governance`، و`.naf-version`، و`naf-app-shell`، و`naf-section-panel`، و`naf-appearance-lib`، و`dropdown-menu`، و`spinner`، و`checkbox`، و`popover`، و`naf-contrast`. وبحسب ما تقرّه الجداول: `naf-page-header` و`naf-tabs` و`naf-stat-card` و`field`.

## ٥. مكوّنات المنصة بحسب وظيفتها

| الوظيفة | الملفات |
|---|---|
| الهيكل | `Layout/Sidebar.tsx` و`Layout/Header.tsx` و`Layout/NotificationBell.tsx` و`App.tsx` |
| الأقسام | Clients (5)، Prospects (5)، Cases (5)، Marketers (3)، Analytics (2)، Reports (5)، Settings (19)، Dashboard (5)، Display (1)، Meetings (1)، Auth (1) |
| مشتركة محلية | `Common/*`: ErrorBoundary وRowCheckbox وViewToggle وContactNumbers وProfilePictureUpload وProfileAvatar وConflictWarning وAttachmentList وSelectionBar |
| يُحتمل أنها تعيد بناء ما في السجلّ | مؤشّر التحميل (حلقة `animate-spin`، 13 موضعاً) مقابل `spinner`، و`RowCheckbox` مع checkbox الخام مقابل `checkbox`، و`ViewToggle` مقابل `segmented-control`، و`ProfileAvatar` (لم أتحقّق هل في السجلّ avatar)، و`StatsCard` مقابل `naf-stat-card`، وقائمة `NotificationBell` مقابل `popover` |

## ٦. الشعار

`public/brand/`: `naf-logo.svg` و`naf-logo-dark.svg` و`naf-logo-mono.svg` و`naf-mark.svg` و`naf-mark-dark.svg`. يُعرض `NafLogo variant="mark"` داخل القائمة الجانبية (`Sidebar.tsx:85,108`)، وموضعه في السجلّ الشريط (`Rail`).

## ٧. الملخّص الرقمي

| الفئة | العدد |
|---|---|
| ثيم موازٍ في `tailwind.config` | 0 (أُزيل سابقاً) |
| رموز تعبيرية في الواجهة (فحص Python على نطاقات Unicode) | 0 |
| اتجاه فيزيائي (`ml-` و`mr-` و`pl-` و`pr-` و`left-` و`right-` و`text-left`/`right` و`border-l`/`r` و`rounded-l`/`r` و`float-`) | 0 في الواجهة؛ 2 في قالب البريد (`text-align:right`) |
| رموز سداسية | 10: قالب البريد 2، والطباعة 4، و`theme-color` 2، وتعليق 2 |
| قيم Tailwind عشوائية | 1 (`NotificationBell.tsx:87`) |
| ألوان Tailwind خام (`bg-blue-500` وأمثالها) | 0 |
| `rounded-full` | 35 (التصنيف في `mapping.md`) |
| `rounded` بلا درجة | 47 في 19 ملفاً |
| تنسيق يدوي (`toLocaleString` و`Intl` و`toFixed`) | 4 |
| مبلغ في نصّ بلا `formatSar` أو `Money` | 1 مؤكَّد (`CasePayments.tsx:98`) |
| `window.confirm` و`prompt` و`alert` | 21 |
| أيقونات مستوردة | 79 اسماً؛ 3 غير مسجّلة (`CircleHelp` و`Merge` و`ArchiveRestore`) |
| أرقام هندية (٠–٩) | 321 موضعاً، أغلبها في تعليقات وفي `worker/lib/digits.js` للتطبيع؛ **لم تُفحص واحداً واحداً** |
