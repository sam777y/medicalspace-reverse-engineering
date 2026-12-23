# 01 — المعمارية التقنية المستخرجة

## طبقات التطبيق
1. **واجهة:** .NET MAUI (C#/XAML) — دليل: `MedicalSpace.dll` + `Microsoft.Maui.*` + 150 ملف `res/layout` من AndroidX.
2. **شبكة/مصادقة:** Supabase (GoTrue للهوية، PostgREST للاستعلام، Realtime للبث، Storage للملفات، Functions للدوال).
3. **تخزين محلي:** SQLitePCLRaw (e_sqlite3) — كاش/طوابير دون اتصال.
4. **وسائط:** Plugin.Maui.Audio (تسجيل)، CommunityToolkit.Maui.Camera وMediaElement (تشغيل)، SkiaSharp (رسم PDF).
5. **مستندات:** pdf.js 5.4.624 كامل داخل `assets/` (viewer.html + worker + cmaps + خطوط Foxit/Liberation).
6. **فورية:** `Websocket.Client` + BirdMessenger (WebSocket) — محادثات الأطباء والترجمة اللحظية.
7. **صور طبية:** `dicom.core.dll` — قراءة/معالجة DICOM (يؤكد ما ورد في سياسة الخصوصية عن تخزين ملفات DICOM).
8. **حزمة/أموال:** Google Play Billing (`com.android.billingclient`), Firebase/FCM, Facebook SDK, PairIP.

## استدلال مهم
غياب أي جدول/ملف طبي محلي + وجود Supabase.Functions ⇒ **منطق الأعمال الطبي (الحسابات، قواعد الأدوية، الوكيل الذكي، الترجمة)
مُستضاف في Edge Functions وخوادم خارجية**. الـAPK عميل رفيع بواجهة غنية.

## ما الذي يعنيه ذلك لمشروعك (Vercel)
- استبدل MAUI بواجهة ويب (Vite/Next) + Supabase نفسه: Auth / Postgres + RLS / Storage / Edge Functions / Realtime.
- الوظائف الأربع القابلة للمحاكاة: تسجيل زيارة نصيًا/صوتيًا، روشتة صوتية، ملاحظة صوتية، تحليل زيارة بالذكاء الاصطناعي.
