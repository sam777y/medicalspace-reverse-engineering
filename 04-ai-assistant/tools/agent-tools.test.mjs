// Run: node 04-ai-assistant/tools/agent-tools.test.mjs
import fs from "fs";
import { buildVisitContext, deriveCalculations, redFlagPrecheck, validateAnalysis, offlineAnalysis, buildMessages } from "./agent-tools.mjs";

let pass = 0, fail = 0;
const t = (label, cond, extra = "") => { cond ? pass++ : fail++; console.log(`${cond ? "PASS" : "FAIL"}  ${label}${extra ? "  — " + extra : ""}`); };

/* 1) the observed MedicalSpace output must satisfy OUR schema → proves the contract fits reality */
const fixture = JSON.parse(fs.readFileSync(new URL("../fixtures/observed-hypertension-example.json", import.meta.url)));
const observed = fixture.observed_output;
const asAnalysis = {
  clinical_summary: observed.clinical_summary,
  important_for_you: observed.important_for_you,
  red_flags: { present: observed.red_flags.present, items: [] },
  differential_diagnoses: observed.differential_diagnoses,
  suggested_investigations: observed.suggested_investigations,
  treatment_review: { notes: [], prescription_issues: [] },
  missing_information: [],
  voice_summary: "BP above target at home and clinic on amlodipine 5 mg; consider losartan and recheck creatinine and potassium.",
  meta: { language: "en", confidence: 0.8, disclaimer: "Clinical decision support; decision rests with the treating physician." },
};
const v1 = validateAnalysis(asAnalysis);
t("مخطّطنا يقبل المخرَج الحقيقي المرصود من لقطات MedicalSpace", v1.valid, v1.errors.join(" | "));
t("fixture يحتوي 5 كتل مرصودة", Object.keys(observed).length === 5, Object.keys(observed).join(","));

/* 2) validation must catch a broken answer */
const bad = structuredClone(asAnalysis); bad.differential_diagnoses[0].priority = "urgent!";
t("المدقّق يرفض أولوية غير مسموحة", validateAnalysis(bad).valid === false);

/* 3) context builder + derived calculations */
const visit = {
  patient: { age_years: 54, sex: "male", weight_kg: 82, height_cm: 172 },
  complaint: "متابعة ارتفاع ضغط",
  history: "ملتزم بأملوديبين 5 ملغ",
  examination: "لا أعراض إنذارية",
  vitals: [{ sbp: 148, dbp: 92, hr: 78 }, { sbp: 146, dbp: 90, hr: 76 }],
  labs: { creatinine: 1.1, sodium: 139, glucose: 96, hba1c: 6.9 },
  diagnosis: "ارتفاع ضغط أساسي غير مضبوط",
  prescriptions: [{ drug: "amlodipine 5 mg OD" }, { drug: "losartan 50 mg OD" }],
  plan: "بدء لوسارتان مع إعادة الكرياتينين والبوتاسيوم بعد أسبوعين",
  allergies: [],
};
const ctx = buildVisitContext(visit);
t("BMI محسوب تلقائيًا من السياق", Math.abs(ctx.derived.bmi.value - 27.7) < 0.2, String(ctx.derived.bmi?.value));
t("eGFR محسوب", ctx.derived.egfr_ckdepi_2021?.value > 60, String(ctx.derived.egfr_ckdepi_2021?.value));
t("MAP محسوب", Math.abs(ctx.derived.map.value - 108.7) < 0.6, String(ctx.derived.map?.value));
t("eAG من HbA1c محسوب", ctx.derived.a1c_eag?.value >= 150, String(ctx.derived.a1c_eag?.value));
t("حقول ناقصة تُعلَن (حساسية/فحوص)", ctx.missing.length >= 1, ctx.missing.join(" / "));

/* 4) red-flag precheck */
const rf = redFlagPrecheck(ctx);
t("لا أعلام حمراء في هذه الزيارة", rf.present === false && rf.rendered_text === "No clinically important red flags identified.");
const rf2 = redFlagPrecheck({ ...ctx, reason: "ألم صدر منذ ساعة" });
t("يُلتقط الألم الصدري كعلم أحمر", rf2.present === true && rf2.items[0].id === "chest_pain");

/* 5) offline analysis obeys the contract */
const out = offlineAnalysis(ctx);
const v2 = validateAnalysis(out);
t("التحليل بلا نموذج يمرّ على المخطّط", v2.valid, v2.errors.join(" | "));
t("المخرَج يعطي تشخيصًا مرجّحًا أو جمعًا", out.differential_diagnoses.length >= 2, out.differential_diagnoses.map(d => d.priority).join(","));
t("الفحوص المقترحة تحتوي بند الكرياتينين/البوتاسيوم", out.suggested_investigations.some(i => /الكرياتينين/.test(i.item)));
t("buildMessages ينتج تعليمة نظام + مستخدم", (() => { const m = buildMessages(ctx, { locale: "ar" }); return m.length === 2 && m[0].role === "system" && /JSON/.test(m[0].content); })());

console.log(`\n== النتيجة: ${pass} نجح / ${fail} فشل ==`);
process.exit(fail ? 1 : 0);
