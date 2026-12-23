# 02 — الوكيل الطبي الذكي (ما يمكن إثباته)

## أ. المخرجات المؤكَّدة (من الموقع الرسمي + الصفحة العربية)
تحليل الزيارة يُنتج أربع كتل بنيوية:
1. **ملخص سريري (Clinical summary)** — موجز معلومات الاستشارة والنقاط ذات الصلة.
2. **أعلام حمراء (Red flags)** + **تشخيصات تفريقية (differential diagnoses)** — «اعتبارات للمراجعة، لا تشخيصات نهائية».
3. **فحوص مقترحة (suggested investigations)** — مرتّبة بالأولوية مع اقتراحات متابعة/مراقبة.
4. **مراجعة العلاج/الروشتة** + **ملخص صوتي** في مسار مدعوم (per site: "A voice summary is available in the supported workflow").

المدخلات المستخدمة: الشكوى، التاريخ المرضي، النتائج السريرية، الفحوص المسجلة، العلامات الحيوية (تُذكر «العلامات الحيوية» ضمن أدوات سريرية في الموقع العربي).

## ب. الخصائص المحيطة (مؤكَّدة من الموقع)
- «الذكاء الاصطناعي أداة مساعدة، ولا يحل محل الحكم الطبي» (نصّ الموقع العربي).
- التوفّر والحدود تعتمد على الخطة والصلاحيات.
- رصيد استخدام: «الخطط والتحقق من الاستخدام» + بند في سياسة الخصوصية باسم **Rewards and AI Usage Credits** ⇒ يوجد نظام حصص/أرصدة للاستخدام.

## ج. مزوّد النموذج — غير مكشوف
- الـAPK: **صفر** ذكر لـ openai/gemini/generativelanguage/anthropic/claude/whisper/deepgram/elevenlabs/assemblyai (انظر token-counts).
- سياسة الخصوصية: لا تسمّي أي مزوّد ذكاء اصطناعي، لكنها تقول إنها تستخدم «مزوّدي ذكاء اصطناعي، تعرّف صوتي، تحويل نصّ إلى كلام»
  و«قد تُبدّل المزوّد من وقت لآخر». المزوّدون **المسمّون بالاسم في السياسة: Google Play Billing وStripe** فقط.
- الخلاصة الصريحة: **لا يمكن معرفة اسم/إصدار النموذج من الحزمة أو الموقع؛ تصنيفه «غير مؤكَّد».**

## د. تدفّق المعالجة المستنتج (من الأصول + الموقع)
```
[تسجيل/إملاء صوتي] → Whisper-like STT (مزوّد خارجي) → حقول زيارة مُهيكلة
        ↓ (تعديل الطبيب)
[حقول الزيارة: شكوى، تاريخ، نتائج، فحوص، علامات حيوية]
        ↓  POST إلى Supabase Edge Function
[برومبت سريري + سياق المريض] → LLM → JSON {summary, red_flags, differentials, investigations[]}
        ↓
عرض في واجهة الزيارة + تنبيه «اعتبارات للمراجعة»
```
هذا التدفق مبني على مخرجات الموقع + وجود `Supabase.Functions.dll`، وليس على قراءة كود الخادم (غير متاح).

## هـ. ما ينقص لبناء وكيل مثلهم
- برومبت النظام (غير موجود). يمكن بناؤه من مواصفة المخرجات أعلاه.
- قائمة الأدوات المتاحة للوكيل: لا تظهر أدوات/Daynamic calls في الحزمة (الوكيل استدعاء واحد لنموذج لغوي).

## و. اقتباسات حرفية من الوثائق الرسمية
- «Read these as considerations for review, not established findings or confirmed diagnoses.»
- «an AI-generated suggestion is not a prescription or an automatic instruction to order a test.»
- «MANA does not authorize third-party providers to use customer medical records or personal health information to train general-purpose AI models.»
- «MANA may change or replace an underlying AI technology provider from time to time.»
