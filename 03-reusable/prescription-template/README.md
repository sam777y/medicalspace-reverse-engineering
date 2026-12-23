# قالب الروشتة (مأخوذ حرفيًا من `assets/prescription_template.html`)

هذا **الأصل الحقيقي الوحيد** القابل للنقل المباشر من الـAPK: قالب HTML بسيط يُملأ بمحرّك قوالب (Handlebars/DotNet
Scriban) ثم يُطبع PDF (التطبيق يستخدم SkiaSharp/WebView).

## المتغيّرات (Placeholders) — كما هي في الملف
| المتغيّر | النوع | ملاحظة |
|---|---|---|
| `{{Logo}}` | base64 PNG | يُدرج داخل `data:image/png;base64,...` |
| `{{DoctorName}}` | نص | يظهر في الرأس والتذييل |
| `{{Specialty}}` | نص | |
| `{{ClinicName}}` | نص | |
| `{{Address}}` | نص | |
| `{{Phone}}` | نص | |
| `{{Patient}}` | نص | |
| `{{Date}}` | نص | |
| `{{Age}}` | نص | |
| `{{Gender}}` | نص | |
| `{{Drugs}}` | HTML `<tr>…</tr>` متكرر | أعمدة: # / Drug / Dose / Frequency / Duration / Notes |
| `{{Diagnosis}}` | نص | |
| `{{Advice}}` | نص | |

## بنية التصميم المستخرجة
- لون أساسي `#1976D2`، خط Arial، ترويسة بحدّ سفلي 3px، جدول أدوية برأس ملوّن.
- تذييل: `Dr. {{DoctorName}}` بمحاذاة اليمين.

## كيف تستخدمه في Vite/React
استبدل `{{X}}` بـ`${x}` أو استخدم Handlebars:
```js
import Handlebars from "handlebars";
import tpl from "./prescription_template.html?raw";
const html = Handlebars.compile(tpl)({ DoctorName, Specialty, ..., Drugs: rowsHTML });
```
- لطباعة PDF: `window.print()` على iframe/نافذة جديدة، أو `puppeteer`.
- أدخل `Logo` كـ base64 (يجب تضمين البادئة `data:image/png;base64,` في القيمة).

> ملاحظة: الملف الأصلي استُخرج كما هو من الحزمة دون تعديل (شاملًا رمز `?` قبل كلمة Prescription الظاهر في الأصل).
