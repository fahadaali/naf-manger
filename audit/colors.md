# الألوان — naf-manger

نطاق الفحص: `src/` و`worker/` و`index.html`، دون `src/registry/naf/`.
الواجهة تستعمل الرموز الدلالية وحدها؛ ولا لون Tailwind خام (`bg-blue-500` وأمثاله) في أي ملف.

## ١. قيم مكتوبة

| القيمة | العدد | الملف | الدور الظاهر |
|---|---|---|---|
| `#E8EBED` و`#1C2433` | 1 لكلٍّ منهما | `index.html:15-16` | `theme-color` (الاستثناء ٤) |
| `#888` | 1 | `worker/lib/mail.js:46` | تذييل البريد، نص ثانوي |
| `#ddd` | 1 | `worker/lib/mail.js:53` | حدود جدول البريد |
| `#111` و`#555` و`#bbb` و`#eee` | 1 لكلٍّ منها | `src/components/Settings/DataExport.tsx:349-355` | مستند الطباعة: نص، ونص ثانوي، وحدود، ورأس جدول |
| `#3b82f6` و`#10b981` و`rgba(59,130,246,0.1)` | في تعليق | `src/lib/chart-tokens.ts:5-6` | تعليق تاريخي، لا قيمة مستعملة |

## ٢. شفافية على الرموز

| الصنف | العدد | الملاحظة |
|---|---|---|
| `border-primary/30` و`border-success/30` و`border-warning/30` و`border-info/30` و`border-destructive/40` و`border-border/50` | 23 | حدود مخفّفة بيد المنصة؛ ليس في السجلّ رمز حدود ناعمة، **يحتاج نظراً** |
| `bg-primary/90` و`bg-warning/90` و`bg-success/90` و`bg-info/90` و`bg-destructive/90` و`bg-secondary/80` | 10 | حالة التمرير؛ `hover:bg-primary/90` نمط مسجّل في §6 |
| `bg-info/10` و`bg-primary/10` و`bg-warning/10` و`bg-success/10` | 4 | **درجة soft يدوية**، في `BasecampTimeline.tsx:21-27` |
| `bg-card/75` و`bg-card/20` | 2 | **خلفية شبه شفافة يدوية**، في `ProfilePictureUpload.tsx:127` و`MarketersView.tsx:149` |
| `bg-muted/40` | 1 | `ProspectsBoard.tsx:52` |
| `text-sidebar-foreground/70` | 2 | `Sidebar.tsx`؛ تسقط مع استبدال اللوحة |

## ٣. رموز دلالية مستعملة (أعلى التكرار)

`text-foreground` 490، و`text-muted-foreground` 352، و`text-primary` 79، و`border-border` 76، و`bg-muted` 75، و`text-primary-strong` 50، و`text-destructive` 48، و`bg-card` 45، و`bg-primary-soft` 33، و`ring-ring` 25، و`text-success` 20.

`bg-accent`: 5 مواضع. ثلاثة للتمرير (صحيحة)، وواحد بمعنى «تمييز» في `GeneralSettings.tsx:263`.

## ٤. متقاربات

القيم المكتوبة قليلة ومتفرّقة، فلا عائلة ألوان عرضية تُجمع. المتقارب الوحيد رماديّات البريد والطباعة (`#888` و`#555`؛ `#ddd` و`#bbb` و`#eee`)، وكلها تُستبدل بمرايا القيم الفاتحة لـ`--muted-foreground` و`--border` و`--muted`.
