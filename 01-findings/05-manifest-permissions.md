# 05 — المانيفست والصلاحيات

- الحزمة: `com.manaco.medicalspace` · الاسم: MedicalSpace · versionName: `1.1.23`
- المكوّنات في الحزمة: `com.manaco.medicalspace.MainActivity`، `…CameraCaptureFileProvider`
- ١٩ صلاحية (انظر `00-evidence/manifest-facts.json`):
  INTERNET، CAMERA، RECORD_AUDIO، MODIFY_AUDIO_SETTINGS، POST_NOTIFICATIONS، READ/WRITE_EXTERNAL_STORAGE،
  BLUETOOTH (3)، VIBRATE، WAKE_LOCK، ACCESS_NETWORK_STATE، DUMP، BIND_JOB_SERVICE،
  و٤ صلاحيات ACCESS_ADSERVICES_* (من SDK الإعلانات/Google Play، وليست وظيفية للتطبيق).

## دلالات وظيفية
- `RECORD_AUDIO` + `MODIFY_AUDIO_SETTINGS` ⇒ الإملاء الصوتي والملاحظات الصوتية (مؤكّد في الموقع).
- `CAMERA` + `FileProvider` ⇒ التقاط صور/مستندات للزيارة والتوثيق الطبي.
- `BLUETOOTH` ⇒ على الأرجح ميزة مرتبطة بالكاميرا/الوسائط (AndroidX/Media3) — **غير مؤكّدة الوظيفة**.
- `WRITE_EXTERNAL_STORAGE` (قديم) ⇒ حفظ PDF/مخرجات الروشتة.
- `POST_NOTIFICATIONS` + FCM ⇒ تذكير المواعيد/الإشعارات.

> ملاحظة صدق: أرقام `versionCode/minSdk/targetSdk` لم تُقرأ (تحليل AXML كامل لم يُنفّذ) ⇒ «غير مؤكَّد».
