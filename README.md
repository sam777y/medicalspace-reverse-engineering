# MedicalSpace — مرجع الهندسة العكسية والاستخراج

تحليل فعلي (استخراج، لا وصف) لحزمة أندرويد **MedicalSpace** (`com.manaco.medicalspace`، الإصدار 1.1.23)
ولسطحها التعريفي الرسمي `medicalspace.app` — أُنجز بتاريخ 2026-12-23.

> **الغرض:** مرجع تقني لتطبيقك «منصة الصحة اليمنية» على Vercel. كل ملف هنا ناتج فحص حقيقي للملف أو الصفحة،
> وما لم يُعثر عليه مكتوب صراحةً في قسم «ما لم يُعثر عليه» بدلًا من تخمينه.

---

## 1. الهوية التقنية (مؤكَّدة من الملف)

| العنصر | القيمة | المصدر |
|---|---|---|
| اسم الحزمة | `com.manaco.medicalspace` | AndroidManifest.xml |
| الاسم الظاهر | MedicalSpace | AndroidManifest.xml |
| الإصدار | `1.1.23` | AndroidManifest.xml |
| حجم الـAPK | 23,586,261 بايت | `00-evidence/apk-checksum.json` |
| SHA-256 | `1d7dedc62482d13d52905773afbaee5040ec172ea30992601c8f9856b2d2ec78` | «» |
| عدد مدخلات الحزمة | 1,969 | `00-evidence/apk-inventory.json` |
| الصلاحيات المعلنة | 19 صلاحية | `00-evidence/manifest-facts.json` |
| حجم classes.dex | 9.1 MB (+ two more dex) | «» |

## 2. التقنية الأساسية: .NET MAUI + Supabase (وليس Flutter/React Native)

أسماء التجميعات (assemblies) الموجودة داخل بيانات dex تكشف المكدّس بالكامل — وهذا أهم اكتشاف معماري:

- **`MedicalSpace.dll`** — تطبيق .NET MAUI واحد (C#/XAML).
- **`Supabase.Core / Gotrue / Postgrest / Realtime / Storage / Functions / Supabase.dll`** — الواجهة الخلفية كلها Supabase.
- **`SQLitePCLRaw.core` + `SQLitePCLRaw.provider.e_sqlite3`** — قاعدة بيانات محلية على الجهاز (تخزين/مزامنة).
- **`dicom.core.dll`** — معالجة ملفات DICOM داخل التطبيق.
- **`Plugin.Maui.Audio`** — تسجيل الصوت (الإملاء الصوتي).
- **`CommunityToolkit.Maui` + `.Camera` + `.MediaElement` + `CommunityToolkit.Mvvm`** — الكاميرا/الوسائط/MVVM.
- **`BirdMessenger` + `Websocket.Client`** — WebSocket (الرسائل الفورية + ترجمة المحادثات).
- **`SkiaSharp`** — الرسم (غالبًا PDF).
- **`assets/pdfjs-5.4.624-dist`** — عارض PDF كامل (pdf.js 5.4.624) مضمَّن لعرض ملفات PDF داخل WebView.
- **Google Play Billing + Firebase (FCM) + Facebook SDK + PairIP (`com.pairip`)** — الدفع، الإشعارات، SDK فيسبوك، وحماية حزمة Google.

التفاصيل بالأرقام في `00-evidence/dotnet-assemblies.txt` و`00-evidence/libraries-detected.json`.

## 3. الواجهة الخلفية: Supabase

وجود `Supabase.Functions.dll` + `Supabase.Realtime.dll` + `Supabase.Storage.dll` يعني أن **كل ما لم يوجد محليًا
(الحاسبات، قواعد الأدوية، الذكاء الاصطناعي) يعمل في Edge Functions / دوال على الخادم**، وليس في الـAPK.
سياسة الخصوصية تؤكد ذلك بنصّها على «مزوّدي ذكاء اصطناعي ومزوّدي تعرّف صوتي خارجيين».

## 4. ما لم يُعثر عليه (فجوات صريحة ≤ سلبية موثّقة)

| المطلوب | النتيجة الفعلية | الدليل |
|---|---|---|
| حاسبات طبية | **صفر** — لا جملة أو فئة حاسبة (BMI/BSA/eGFR/CHA2DS2…) في dex أو الموارد | `00-evidence/token-counts.json` (bmi=33 في dex لكنها جزء من سلاسل androidx/AWT مثل `WindowMetricsCalculator` — راجع `token-contexts.txt`) |
| قاعدة أدوية / ICD / قيم مرجعية | **صفر سجل** — لا JSON/CSV/SQL/DB مضمّنة | `apk-inventory.json: db_or_dataset_like = []`، `json_entries` = ملف Kotlin واحد فقط |
| ملفات تعليمات/برومبت الوكيل الذكي | غير موجودة على الجهاز (تعمل سيرفر-سايد) | dex: `prompt`=6 (كلها في سياق Firebase/messaging) |
| أسماء/إصدارات النماذج | **غير مكشوفة** — لا OpenAI/Gemini/Anthropic/Whisper/Deepgram/ElevenLabs في الـAPK | `token-counts.json` كلها صفر |
| بيانات مرضى/محادثات حقيقية | لا شيء (البيانات سحابية لكل مستخدم) | `apk-inventory.json` |
| مجمّعات .NET المُدارة (IL) | غير قابلة للاستخراج من هذه الحزمة: لا `lib/`، لا `.dll`، لا blob، ولا توقيع `BSJB` | `apk-checksum.json` + فحص BSJB أدناه |

كتلة `BSJB` (.NET metadata): لا يوجد (0) — أي أن أجسام الكود المُدارة ليست داخل هذه الحزمة (أو أن الحزمة مُقلَّصة/محمية بـPairIP)،
لذلك أسماء التجميعات والسلسلة النصية هي الحد الأقصى المتاح؛ تفكيك المنطق الداخلي يحتاج ملف `assemblies` الأصلي.

## 5. هيكل المستودع

```
00-evidence/     أدلة خام من الملف (جِرد الحزمة، المانيفست، المكتبات، أحجام الرموز، سلاسل arsc، تواقيع)
01-findings/     تحليلات مكتوبة: المعمارية، الوكيل الذكي، الحاسبات، البيانات، الصلاحيات، سطح الويب
02-web-extracts/ ما استُخرج من medicalspace.app وGoogle Play (مع الاقتباسات الحرفية)
03-reusable/     أصل قابل لإعادة الاستخدام: قالب الروشتة (prescription_template.html) + دليل المتغيرات
```

## 6. ما هو قابل للنقل فعليًا إلى «منصة الصحة اليمنية»

1. **قالب الروشتة** `03-reusable/prescription-template/` — HTML حقيقي مأخوذ من التطبيق، مصمّم ليعمل مع محرّك قوالب (Handlebars-style) ويُطبع PDF.
2. **خريطة المعمارية** — MAUI/Supabase ⇒ يمكن استنساخ نفس التصميم على Vercel: Next/Vite + Supabase (Auth/Postgres/Storage/Edge Functions/Realtime).
3. **تدفّقات الميزة** الموصوفة في `01-findings/02-ai-assistant-findings.md` (مخرجات الوكيل: ملخص سريري، أعلام حمراء، تشخيصات تفريقية، فحوص مقترحة) — يمكن بناؤها كـEdge Function + برومبت خاص بك.
4. **أذونات الفريق** الأربع (ملفات المرضى / الزيارات / التوثيق السريري / الوصفات والأدوات) كنموذج RLS.

## 7. ملاحظة قانونية وأخلاقية

هذا المستودع يحتوي فقط على **مواد وصفية/بنية تقنية** مستخرجة من حزمة عامة ومن موقع علني. لا يحتوي بيانات مرضى،
ولا مفاتيح/توكنات، ولا يُعيد توزيع كود محمي. أعد بناء ميزاتك من المفهوم، لا بنسخ كود الطرف الآخر.

---

## 8. إضافات الجولة الثانية (بيانات ومدوّنات عاملة — لا وصف)

| المسار | ماذا فيه | كيف تُتحقّق |
|---|---|---|
| `04-ai-assistant/system-prompt.md` | برومبت النظام ar/en + few-shot مقتطع من اللقطة الرسمية + معاملات التشغيل | نصّ |
| `04-ai-assistant/output-schema.json` | عقد JSON كامل (9 حقول إلزامية + أولويات high/moderate/low + voice_summary) | `validateAnalysis()` |
| `04-ai-assistant/fixtures/observed-hypertension-example.json` | **مخرَج حقيقي مُستخرَج بالعين** من لقطات `ai-summary/ai-differential/ai-investigations.webp` (5 كتل) | المصدر مذكور داخل الملف |
| `04-ai-assistant/tools/agent-tools.mjs` | 6 «أدوات»: بناء سياق، اشتقاق حسابات، فحص أعلام حمراء، فحص تفاعلات/حساسية، تركيب رسائل LLM، تدقيق مخطّط، تحليل بلا نموذج | `node 04-ai-assistant/tools/agent-tools.test.mjs` → **14/14** |
| `05-calculators/calculators.mjs` | **27 حاسبة** ESM بلا تبعيات: BMI, BSA, eGFR CKD-EPI 2021, Cockcroft-Gault, Na مصحّح, Anion gap, Ca مصحّح, QTc×4, MAP, Shock index, CHA₂DS₂-VASc, HAS-BLED, Wells DVT/PE, CURB-65, qSOFA, GCS, Child-Pugh, MELD-Na, IBW/adjBW, LDL Friedewald, eAG, Osm, A–a gradient, Parkland, Holliday-Segar, جرعة بالوزن | `node 05-calculators/calculators.test.mjs` → **41/41** |
| `07-knowledge-base/*.json` | 5 مجموعات: 20 دواءً، 41 قيمة مرجعية، 30 ترميز ICD-10، 14 تفاعلًا دوائيًا، 10 أعلام حمراء — كلها مع إفصاح «بيانات أولية» | أحجام السجلات في `count` داخل كل ملف |

> **تنبيه صدق:** لم تُستخرج أي من هذه الملفات الجديدة من APK MedicalSpace (فالحزمة لا تحتويها — راجع §4).
> هذه **بناء عملي** لصالح «منصة الصحة اليمنية»، ومُشتقّ من (أ) بنية المخرجات المرصودة في لقطاتهم الرسمية،
> و(ب) صيغ منشورة مع توثيق مصدر كل صيغة. اختباراتها تُشغَّل بالأمر أعلاه.
