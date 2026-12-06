# جدول المطابقة — الألوان والخطوط والمسافات والظلال والأشكال

المرحلة ٣. لا يُطبَّق شيء منه قبل موافقة المالك، وقبل دمج naf-ui #112.
الثقة: **عالية** المطابقة بديهية؛ **متوسطة** اجتهاد بين خيارين؛ **منخفضة** لا مقابل واضح.

## ٠. الأساس — تحديث نسخ السجلّ إلى 2.32.0

| القيمة القديمة | التكرار | الرمز الجديد | الثقة |
|---|---|---|---|
| `src/registry/naf/naf-theme.css` (ما قبل 2.0) | 1 | `naf-theme.css` من 2.32.0 كما هو | عالية |
| `lib/format.ts` و`lib/utils.ts` و`ui/dialog` و`ui/card` و`ui/button` و`ui/input` و`ui/select` و`ui/textarea` و`ui/theme-toggle` | 9 | نسخها من 2.32.0 كما هي | عالية |
| غياب `.naf-version` | — | `.naf-version` = `2.32.0` | عالية |

تُنسخ الملفات فوق النسخ الموجودة لأنها نسخ من السجلّ لا أصول للمنصة. وبعد التحديث يُعاد فحص كل الشاشات: الثيم الجديد يغيّر قيم الرموز.

## ١. الألوان

| القيمة القديمة | التكرار | الرمز الجديد | الثقة |
|---|---|---|---|
| `bg-info/10 text-info` و`bg-primary/10 text-primary` و`bg-warning/10 text-warning` و`bg-success/10 text-success` (`BasecampTimeline.tsx:21-27`) | 4 | `bg-*-soft text-*-strong` | عالية |
| `bg-card/75` على الصورة أثناء الرفع (`ProfilePictureUpload.tsx:127`) | 1 | `bg-overlay`؟ أو `bg-card` مصمت | منخفضة |
| `bg-card/20` حول أيقونة (`MarketersView.tsx:149`) | 1 | يُرى في سياقه أولاً | منخفضة |
| `bg-muted/40` لعمود اللوحة (`ProspectsBoard.tsx:52`) | 1 | `bg-muted` أو `bg-surface-inset` إن وُجد في 2.32.0 | متوسطة |
| `border-*/30` و`border-*/40` و`border-border/50` | 23 | لا رمز حدود ناعمة في السجلّ — **يحتاج قراراً** قبل أي استبدال | منخفضة |
| `bg-accent text-accent-foreground` بعنوان «تمييز» في عيّنة «لوحة الهوية» (`GeneralSettings.tsx:263`) | 1 | `bg-emphasis text-emphasis-foreground` واسم العيّنة من naf-terms (السياق في `icons-mapping.md` §٣) | متوسطة |
| قالب البريد `#888` و`#ddd` (`mail.js:46,53`) | 2 | القيم الفاتحة لـ`--muted-foreground` و`--border` في 2.32.0 محوّلة إلى sRGB، بتعليق | متوسطة |
| الطباعة `#111` و`#555` و`#bbb` (`DataExport.tsx:349-354`) | 3 | القيم الفاتحة لـ`--foreground` و`--muted-foreground` و`--border`، بتعليق | متوسطة |
| رأس جدول الطباعة `#eee` (`DataExport.tsx:355`) | 1 | مرآة `--primary` الفاتحة، والنص مرآة `--primary-foreground` (مسجّل §1) | عالية |
| `theme-color` (`index.html:15-16`) | 2 | يُعاد حسابهما من `--background` في 2.32.0 | عالية |

## ٢. الخطوط

| القيمة القديمة | التكرار | الرمز الجديد | الثقة |
|---|---|---|---|
| `Tahoma,Arial,sans-serif` في البريد | 1 | `'IBM Plex Sans Arabic', Tahoma, Arial, sans-serif` | عالية |
| `system-ui, sans-serif` في الطباعة | 1 | `'IBM Plex Sans Arabic', Tahoma, Arial, sans-serif` | عالية |
| `text-6xl` (`DisplayBoard.tsx:130`) | 1 | `text-5xl` (أعلى السلّم) | متوسطة — شاشة عرض على تلفاز، والمقاس مقصود |
| `leading-snug` (`Settings.tsx:545`) | 1 | يُحذف (ارتفاع السلّم) | عالية |
| `leading-relaxed` (`Denied.tsx:46`) | 1 | يُحذف | متوسطة |

## ٣. المسافات

| القيمة القديمة | التكرار | الرمز الجديد | الثقة |
|---|---|---|---|
| `gap-1.5` و`space-y-1.5` و`pb-1.5` (6px) | 5 | `*-2` (8px) | عالية |
| `gap-2.5` و`py-2.5` (10px) | 2 | `*-3` (12px) | عالية |
| `max-w-[calc(100vw-2rem)]` (`NotificationBell.tsx:87`) | 1 | يسقط باستبدال القائمة بـ`popover` من السجلّ | متوسطة |

## ٤. الانحناء والأشكال

| القيمة القديمة | التكرار | الرمز الجديد | الثقة |
|---|---|---|---|
| حلقة التحميل `animate-spin rounded-full … border-b-2` | 13 | `Spinner` من السجلّ | عالية |
| `rounded-full` على `Button` (`ReportBuilder.tsx:166`، `ReportViewer.tsx:112`) | 2 | يُحذف الصنف (زاوية الزرّ من المكوّن) | عالية |
| `rounded-full` على زرّ الخروج والجرس (`Header.tsx:105`، `NotificationBell.tsx:76`) | 2 | يسقطان مع `AppHeader` و`AccountMenu` | عالية |
| وسوم نصّية `px-2 py-1 rounded-full` (`ReportsView.tsx:218-224`، `AiInsights.tsx:108`) | 4 | `Badge` من السجلّ | عالية |
| عدّاد الإشعارات `min-w-5 h-5 … rounded-full` (`NotificationBell.tsx:80`) | 1 | حبّة عرضها ينمو — `rounded-full` صحيح؛ يُراجَع مع `AppHeader` | عالية |
| دوائر ثابتة بعرض وارتفاع (`w-6 h-6` و`w-8 h-8` و`w-16 h-16` و`w-2 h-2`) | 7 | تبقى `rounded-full` (دائرة بطبعها) | عالية |
| `p-2 rounded-full` و`p-3 rounded-full` حول أيقونة (`ActivityFeed.tsx:103`، `StatsCard.tsx:73`، `MarketersView.tsx:149`) | 3 | دائرة بطبعها تبقى؛ و`StatsCard` يُستبدل بـ`naf-stat-card` إن طابق | متوسطة |
| مسار التقدّم (`Dashboard.tsx:361,363`) | 2 | يبقى، أو `Progress` من السجلّ | متوسطة |
| الصورة الشخصية (`ProfileAvatar.tsx:49,69`، `ProfilePictureUpload.tsx:104,127`) | 4 | تبقى `rounded-full` | عالية |
| `rounded` بلا درجة على صناديق وقوائم | نحو 40 | `rounded-md` للصفّ، و`rounded-lg` للبطاقة — موضعاً موضعاً | متوسطة |
| `rounded` على checkbox خام (`DataExport.tsx:519,543,567,591` وغيرها) | نحو 7 | `Checkbox` من السجلّ | متوسطة — لم أحصِها كلها |
| `rounded-2xl` على بطاقات | 12 | `rounded-lg` | عالية |
| `rounded-xl` على مربّعات أيقونات وصفوف | 12 | `rounded-lg` أو `rounded-md` بحسب الدور | متوسطة |

## ٥. الظلال وحلقة التركيز

| القيمة القديمة | التكرار | الرمز الجديد | الثقة |
|---|---|---|---|
| `shadow-sm` و`shadow-md` و`shadow-lg` | 14 | تبقى إن كان السلّم يقرأ رموز الثيم بعد التحديث؛ وإلا تُطابق | متوسطة |
| `focus-visible:outline-2 focus-visible:outline-primary` (`Dashboard.tsx:318,353`) | 2 | `focus-visible:ring-2 ring-ring ring-offset-2` | عالية |
| `focus-visible:outline-none` مع `ring-2` بلا `ring-offset-2` (`AttachmentList.tsx:123`، `Settings.tsx:211,530`، `Denied.tsx:53`) | 4 | تُكمَّل إلى الحلقة المسجّلة | عالية |

## ٦. الأرقام والتواريخ والمبالغ

| القيمة القديمة | التكرار | الرمز الجديد | الثقة |
|---|---|---|---|
| `${payment.amount} ريال` في confirm (`CasePayments.tsx:98`) | 1 | `formatSar(...)` داخل نافذة المنصة (انظر §٧) | عالية |
| `toLocaleString('ar-SA-u-nu-latn')` (`ReportSchedule.tsx:127`) | 1 | `formatDateTime` | عالية |
| `Intl.RelativeTimeFormat` (`BasecampTimeline.tsx:43`) | 1 | التاريخ الصريح `formatDate`/`formatDateTime`، وعناوين «اليوم» و«أمس» إن كانت القائمة مجمّعة بالأيام (naf-terms §٥، «قبل يومين» ممنوع) | عالية |
| `Intl.DateTimeFormat` في رسالة الاجتماع (`worker/lib/meetings.js:189`) | 1 | `formatDateTime` من `naf-format` (يُنسخ إلى worker أو يُستورد) | متوسطة — طريقة الاستيراد في worker تحتاج نظراً |
| `(n / 100).toFixed(2)` في بطاقة بيسكامب (`card-format.js:83`) | 1 | `formatSar` (رسالة قناة خارجية → `ر.س`) | متوسطة — يُرى سياق البطاقة |
| أرقام هندية | 321 | لم تُفحص واحداً واحداً؛ الظاهر منها تعليقات ودالة تطبيع | منخفضة |

## ٧. النوافذ

| القيمة القديمة | التكرار | الرمز الجديد | الثقة |
|---|---|---|---|
| `window.confirm` و`window.prompt` و`alert` | 21 | `Dialog` من السجلّ بعنوان وزرّ باسم الفعل (naf-terms §٤، «السؤال يُطرح في نافذة المنصة») | عالية في القاعدة؛ كل موضع يمسّ السلوك فيُطبَّق في دفعة مستقلّة |

## ٨. قرارات المالك وما حسمه السجلّ بعد المراجعة الأولى (naf-ui PR #112 عند `c3aa4d7`، مدموج في v2.32.0)

| القيمة القديمة | التكرار | الرمز الجديد | الثقة |
|---|---|---|---|
| `border-*/30` و`/40` و`border-border/50` | 23 | `border-border` | عالية (حسمه السجلّ) |
| `text-6xl` (`DisplayBoard.tsx:130`) | 1 | `text-5xl` | عالية |
| `rounded` بلا درجة | 47 | درجة سطحه: `rounded-md` للصفّ، و`rounded-lg` للبطاقة والصندوق، و`Checkbox` للمربّع الخام | عالية في القاعدة؛ تُصنَّف الدرجة عند التطبيق |
| «… بالريال» في تسميات حقول المبلغ (`CaseModal.tsx:720,760,771,801,812,834,908`، `ClientContracts.tsx:162,232`) | 9 | «المبلغ» و«المبلغ الإجمالي» و«المبلغ الأساسي»؟ و«القيمة التقديرية»؟ بلا «بالريال»، والرمز داخل الحقل بـ`RiyalSymbol` | عالية في القاعدة؛ و«المبلغ الأساسي» و«القيمة التقديرية» يُطابقان مع naf-terms عند التطبيق |
| «النسبة (%)» (`CaseModal.tsx:760,801,908`) | 3 | يُطابق مع naf-terms | منخفضة — لم يُفحص بعد |
| `ClientContracts.tsx:162` | 1 | نصّ `window.prompt` فيه «بالريال»؛ يصير حقلاً في `Dialog` باسم «المبلغ» مع `RiyalSymbol` | عالية |
| `title` في `index.html:7` «شركة ناف — نظام إدارة العملاء» | 1 | «ناف — إدارة العملاء» (naf-terms §١٢ بعد #112) | متوسطة — يُتحقّق من أن صيغة العنوان مسجّلة |
| اسم المنصة في الترويسة الحالية (`settings.companyName` و`companyDescription`) | 2 | يسقط مع الهيكل؛ والاسم ثابت «إدارة العملاء» | عالية |

`RiyalSymbol` جديد في `money.tsx` (#112)، فنسخ `naf-currency` يكون بعد الدمج لا قبله.
لا manifest في المنصة اليوم (`public/` فيه `brand/` وحده)، فـ«الاسم في manifest» لا موضع له إلا إن أُضيف `naf-pwa` — **يحتاج قراراً**.

## ٩. قرارات المالك — الدفعة الثانية (naf-ui PR #112 عند `47aca20`، مدموج في v2.32.0)

| القيمة القديمة | الرمز الجديد | الثقة |
|---|---|---|
| `<title>` «شركة ناف — نظام إدارة العملاء» | «ناف — إدارة العملاء» | عالية |
| لا manifest | `naf-pwa`، و`name` «ناف — إدارة العملاء»، و`short_name` «إدارة العملاء» | عالية |

مطابقة تسميات المبالغ مع naf-terms (عند `47aca20`):
- «المبلغ» و«المبلغ الإجمالي»: مسجّلتان (السطر 3539).
- «المبلغ الأساسي» (`CaseModal.tsx:771,812`): **غير مسجّلة**.
- «القيمة التقديرية» (`CaseModal.tsx:720`): **غير مسجّلة**.
- «النسبة (%)» تسميةً لحقل (`CaseModal.tsx:760,801,908`): **غير مسجّلة**.
- «مبلغ الدفعة» (`ClientContracts.tsx:232`): **غير مسجّلة**.

## ١٠. تسميات حقول المبالغ والنسبة (naf-ui PR #113، مدموج في main عند `ff99921`، توثيق بلا إصدار؛ الهدف يبقى v2.32.0)

| الموضع | الحالي | يصير |
|---|---|---|
| `CaseModal.tsx:771,812` | «المبلغ الأساسي بالريال» | «المبلغ الأساسي»، و`RiyalSymbol` داخل الحقل |
| `CaseModal.tsx:720` | «القيمة التقديرية بالريال» | «القيمة التقديرية»، و`RiyalSymbol` داخل الحقل |
| `CaseModal.tsx:760,801,908` | «المبلغ بالريال» أو «النسبة (%)» | «المبلغ» مع `RiyalSymbol`، أو «النسبة» مع `%` داخل الحقل على طرفه (`text-muted-foreground`، معزولة) |
| `CaseModal.tsx:834` | «المبلغ الإجمالي بالريال» | «المبلغ الإجمالي»، و`RiyalSymbol` |
| `ClientContracts.tsx:232` | «مبلغ الدفعة بالريال» | «مبلغ الدفعة»، و`RiyalSymbol` |
| `ClientContracts.tsx:162` | `window.prompt` «…مبلغ الدفعة الجديد بالريال:» | حقل في `Dialog` باسم «مبلغ الدفعة» مع `RiyalSymbol` — يمسّ السلوك، في دفعة النوافذ |
