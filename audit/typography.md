# الخطوط — naf-manger

## العائلة

- الواجهة: IBM Plex Sans Arabic من `src/registry/naf/font/naf-font.css` (مطابق للسجلّ). لا استيراد لخطٍّ آخر.
- `worker/lib/mail.js:44`: `font-family:Tahoma,Arial,sans-serif` — يخالف سطر البريد المسجّل.
- `src/components/Settings/DataExport.tsx:349`: `font-family: system-ui, sans-serif` — يخالف خطّ الطباعة المسجّل.

## المقاسات (أصناف Tailwind)

| الصنف | التكرار | الملفات |
|---|---|---|
| `text-sm` | 438 | 55 |
| `text-xs` | 135 | 40 |
| `text-lg` | 79 | 29 |
| `text-2xl` | 46 | 15 |
| `text-xl` | 43 | 22 |
| `text-base` | 4 | 4 — نادر |
| `text-6xl` | 1 | 1 — **نادر، وخارج السلّم** (`--text-xs` إلى `--text-5xl`): `Display/DisplayBoard.tsx:130` |

مقاسات مكتوبة في CSS (`font-size`): في مستند الطباعة (`DataExport.tsx:350-352`) والبريد (`mail.js:46`)، وكلاهما داخل الاستثناء.

## الأوزان

`font-medium` 302، و`font-semibold` 95، و`font-bold` 83، و`font-normal` 5 (نادر، كلّه في `Dashboard.tsx`). لا وزن خارج 400 و500 و600 و700.

## ارتفاع السطر

| الصنف | الموضع | الحكم |
|---|---|---|
| `leading-snug` | `Settings/Settings.tsx:545` | تقليل عن السلّم — مخالفة §5 |
| `leading-relaxed` | `Auth/Denied.tsx:46` | نادر؛ نصّ جارٍ قصير، و`leading-prose` للنصّ الطويل وحده — **يحتاج نظراً** |
