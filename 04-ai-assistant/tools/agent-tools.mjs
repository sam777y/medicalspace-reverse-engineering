/**
 * MedicalSpace-style visit-analysis agent tools — pure ESM, no deps.
 * Runs on Vercel Edge Function / Node / Vite.
 *
 * What this file is: a working, dependency-free re-implementation of the visit-analysis
 * pipeline whose OUTPUT SHAPE was observed in official MedicalSpace screenshots
 * (see ../fixtures/observed-hypertension-example.json).
 * What this file is NOT: extracted vendor code. The vendor pipeline runs server-side
 * (Supabase Edge Functions) and is not in the APK.
 */

import { compute, CALCULATORS } from "../../05-calculators/calculators.mjs";

/* ------------------------------------------------------------------ 1. context builder */
export function buildVisitContext(visit = {}) {
  const patient = visit.patient || {};
  const v = {
    patient: { age_years: patient.age_years ?? null, sex: patient.sex ?? null,
      pregnant: patient.pregnant === true, weight_kg: patient.weight_kg ?? null, height_cm: patient.height_cm ?? null },
    reason: visit.complaint || visit.reason || "",
    history: visit.history || "",
    examination: visit.examination || "",
    vitals: Array.isArray(visit.vitals) ? visit.vitals : [],
    labs: visit.labs || {},
    documented_diagnosis: visit.diagnosis || "",
    treatment_plan: visit.plan || "",
    prescriptions: Array.isArray(visit.prescriptions) ? visit.prescriptions : [],
    allergies: visit.allergies || [],
    notes: visit.notes || "",
  };
  v.derived = deriveCalculations(v);
  v.missing = findMissing(v);
  return v;
}

export function deriveCalculations(v) {
  const out = {};
  const p = v.patient, lastVital = v.vitals.at(-1) || {};
  const tryc = (id, args) => { try { out[id] = compute(id, args); } catch { /* not enough data */ } };

  if (p.weight_kg && p.height_cm) { tryc("bmi", { weight_kg: p.weight_kg, height_cm: p.height_cm }); tryc("bsa", { weight_kg: p.weight_kg, height_cm: p.height_cm }); }
  if (p.age_years && p.sex && v.labs.creatinine) {
    tryc("egfr_ckdepi_2021", { age: p.age_years, sex: p.sex, scr_mgdl: v.labs.creatinine });
    if (p.weight_kg) tryc("cockcroft_gault", { age: p.age_years, weight_kg: p.weight_kg, scr_mgdl: v.labs.creatinine, sex: p.sex });
  }
  if (lastVital.sbp && lastVital.dbp) { tryc("map", { sbp: lastVital.sbp, dbp: lastVital.dbp }); }
  if (lastVital.hr && lastVital.sbp) tryc("shock_index", { hr: lastVital.hr, sbp: lastVital.sbp });
  if (p.age_years && p.sex) tryc("cha2ds2_vasc", { age: p.age_years, female: p.sex === "female", ...(v.riskFactors || {}) });
  if (v.labs.sodium && v.labs.glucose) tryc("corrected_sodium", { sodium: v.labs.sodium, glucose: v.labs.glucose });
  if (v.labs.sodium && v.labs.chloride && v.labs.bicarbonate) tryc("anion_gap", { sodium: v.labs.sodium, chloride: v.labs.chloride, bicarbonate: v.labs.bicarbonate, albumin: v.labs.albumin });
  if (v.labs.calcium && v.labs.albumin) tryc("corrected_calcium", { calcium: v.labs.calcium, albumin: v.labs.albumin });
  if (v.labs.tc && v.labs.hdl && v.labs.tg) tryc("ldl_friedewald", { tc: v.labs.tc, hdl: v.labs.hdl, tg: v.labs.tg });
  if (v.labs.hba1c) tryc("a1c_eag", { a1c: v.labs.hba1c });
  if (v.labs.sodium && v.labs.glucose && v.labs.bun) tryc("osmolality", { sodium: v.labs.sodium, glucose: v.labs.glucose, bun: v.labs.bun });
  if (lastVital.qt_ms && lastVital.hr) tryc("qtc", { qt_ms: lastVital.qt_ms, hr: lastVital.hr });
  return out;
}

export function findMissing(v) {
  const m = [];
  if (!v.reason) m.push("سبب الزيارة/الشكوى الرئيسية غير موثّق");
  if (!v.vitals.length) m.push("لا توجد علامات حيوية مسجّلة");
  if (!Object.keys(v.labs).length) m.push("لا توجد نتائج مخبرية");
  if (!v.documented_diagnosis) m.push("التشخيص الموثّق غير مكتوب");
  if (!v.allergies.length) m.push("الحساسية غير موثّقة (سجّل «لا يوجد» صراحةً)");
  if (!v.patient.age_years) m.push("عمر المريض غير مسجّل");
  if (v.patient.sex === "female" && v.patient.pregnant === null) m.push("حالة الحمل غير محدّدة");
  return m;
}

/* ------------------------------------------------------------------ 2. pre-checks (deterministic safety) */
const RED_FLAG_RULES = [
  { id: "chest_pain", test: (v) => /ألم صدر|chest pain/i.test(v.reason + " " + v.history + " " + v.examination), msg: "ألم صدر — استبعد ACS فورًا (ECG + تروبونين)", level: "high" },
  { id: "neuro_deficit", test: (v) => /ضعف نصف|تنميل|تلعثم|تشوّش فجائي|facial droop|weakness|aphasia/i.test(v.examination), msg: "عجز عصبي بؤري حاد — مسار سكتة", level: "high" },
  { id: "sepsis", test: (v) => { const x = v.vitals.at(-1) || {}; return x.rr >= 22 && x.sbp <= 100 && x.gcs < 15; }, msg: "qSOFA ≥2 — حزمة الإنتان", level: "high" },
  { id: "hypoglycaemia", test: (v) => typeof v.labs.glucose === "number" && v.labs.glucose < 54, msg: "نقص سكر حاد — ديxtrose فورًا", level: "high" },
  { id: "severe_hypertension", test: (v) => { const x = v.vitals.at(-1) || {}; return (x.sbp >= 180 || x.dbp >= 120) && /ألم صدر|صداع شديد|ضيق|رؤية|chest pain|dyspnoea/i.test(v.reason + v.examination); }, msg: "ضغط ≥180/120 مع أعراض إصابة أعضاء — طارئ", level: "high" },
  { id: "gi_bleed", test: (v) => /قيء دم|براز أسود|hematemesis|melaena/i.test(v.reason + v.history), msg: "نزف هضمي علوي محتمل", level: "high" },
  { id: "suicidal", test: (v) => /إيذاء نفس|انتحار|suicid/i.test(v.history + v.notes), msg: "خطر إيذاء نفس — تقييم فوري", level: "high" },
];

export function redFlagPrecheck(v) {
  const hits = RED_FLAG_RULES.filter(r => { try { return r.test(v); } catch { return false; } })
    .map(r => ({ id: r.id, message: r.msg, level: r.level }));
  return { present: hits.length > 0, items: hits,
    rendered_text: hits.length ? undefined : "No clinically important red flags identified." };
}

/* ------------------------------------------------------------------ 3. drug safety (uses 07-knowledge-base) */
export async function drugCheck(v, { kb } = {}) {
  const data = kb || await loadKB();
  const names = v.prescriptions.map(p => String(p.drug || p.name || "").toLowerCase()).filter(Boolean);
  const issues = [];
  const dict = Object.fromEntries((data.drugs?.items || []).map(d => [d.id, d]));
  for (const n of names) {
    const id = Object.keys(dict).find(k => n.includes(k) || n.includes(dict[k].name_en.toLowerCase().split(" ")[0]));
    const d = id && dict[id];
    if (d && v.allergies.some(a => n.includes(String(a).toLowerCase()))) {
      issues.push({ drug: n, issue: `حساسية مسجّلة (${v.allergies.join(", ")})`, severity: "high" });
      continue;
    }
    if (d && /ممنوع/.test(d.pregnancy || "") && v.patient.pregnant) issues.push({ drug: n, issue: "ممنوع في الحمل", severity: "high" });
    if (d && /eGFR<30|تجنّب إذا CrCl<30/.test(d.renal || "") && v.derived?.egfr_ckdepi_2021?.value < 30) issues.push({ drug: n, issue: "يُضبط/يُمنع مع قصور كلوي شديد", severity: "high" });
  }
  for (const pair of data.interactions?.items || []) {
    const hit = names.filter(n => n.includes(pair.a) || n.includes(pair.b));
    if (hit.length >= 2) issues.push({ drug: hit.join(" + "), issue: pair.note, severity: pair.severity });
  }
  return issues;
}

let _kb;
async function loadKB() {
  if (_kb) return _kb;
  const root = new URL("../../07-knowledge-base/", import.meta.url);
  const read = async (f) => JSON.parse(await (await fetch(new URL(f, root))).text());
  _kb = { drugs: await read("drugs.json"), interactions: await read("interactions.json") };
  return _kb;
}

/* ------------------------------------------------------------------ 4. prompt assembly */
export function buildMessages(v, { schema, locale = "ar" } = {}) {
  const system = locale === "ar"
    ? "أنت المساعد الطبي داخل منصة سجلات طبية للأطباء. لا تصدر قرارًا سريريًا. استخدم فقط معطيات السياق. أخرج JSON صارمًا فقط بحسب المخطّط: clinical_summary, important_for_you, red_flags{present,items}, differential_diagnoses[{diagnosis,priority,rationale}], suggested_investigations[{item,priority,rationale}], treatment_review{notes,prescription_issues}, missing_information, voice_summary, meta{language,confidence,disclaimer}. الأولويات: high|moderate|low. إن لم توجد علامات حمراء اكتب حرفيًا: No clinically important red flags identified."
    : "You are the AI medical assistant inside a physician-facing records platform. Never issue a clinical decision. Use only the supplied context. Return strict JSON per schema: clinical_summary, important_for_you, red_flags{present,items}, differential_diagnoses[{diagnosis,priority,rationale}], suggested_investigations[{item,priority,rationale}], treatment_review{notes,prescription_issues}, missing_information, voice_summary, meta{language,confidence,disclaimer}. Priorities high|moderate|low. If no red flags, output verbatim: No clinically important red flags identified.";
  const user = JSON.stringify({ visit: v, schema_excerpt: schema ? Object.keys(schema.properties || {}) : undefined }, null, 0);
  return [{ role: "system", content: system }, { role: "user", content: user }];
}

/* ------------------------------------------------------------------ 5. schema validation (no deps) */
export function validateAnalysis(obj) {
  const errs = [];
  const req = ["clinical_summary", "important_for_you", "red_flags", "differential_diagnoses", "suggested_investigations", "treatment_review", "missing_information", "voice_summary", "meta"];
  for (const k of req) if (obj?.[k] === undefined) errs.push(`مفقود: ${k}`);
  if (typeof obj?.clinical_summary !== "string") errs.push("clinical_summary ليس نصًّا");
  if (!obj?.red_flags || typeof obj.red_flags.present !== "boolean" || !Array.isArray(obj.red_flags.items)) errs.push("red_flags غير صالح");
  if (obj?.red_flags?.present === true && obj.red_flags.items.length === 0) errs.push("red_flags.present=true بلا عناصر");
  const prio = new Set(["high", "moderate", "low"]);
  (obj?.differential_diagnoses || []).forEach((d, i) => { if (!prio.has(d.priority)) errs.push(`differential[${i}].priority غير صالح: ${d.priority}`); if (!d.diagnosis) errs.push(`differential[${i}] بلا تشخيص`); });
  (obj?.suggested_investigations || []).forEach((d, i) => { if (!prio.has(d.priority)) errs.push(`investigations[${i}].priority غير صالح`); if (!d.item) errs.push(`investigations[${i}] بلا بند`); });
  if (typeof obj?.voice_summary === "string") { const w = obj.voice_summary.trim().split(/\s+/).length; if (w > 60) errs.push(`voice_summary طويل (${w} كلمة، الحد 45–60)`); }
  if (!obj?.meta?.language || typeof obj?.meta?.confidence !== "number") errs.push("meta ناقص");
  if (obj?.meta?.disclaimer === undefined) errs.push("بلا disclaimer");
  return { valid: errs.length === 0, errors: errs };
}

/* ------------------------------------------------------------------ 6. offline deterministic analysis (no LLM) */
/** Produces the same JSON contract without any model — useful as a fallback, a unit-test target,
 *  and as a guardrail baseline to compare an LLM answer against. */
export function offlineAnalysis(v) {
  const last = v.vitals.at(-1) || {};
  const flagged = redFlagPrecheck(v);
  const ddef = [];

  if (last.sbp && last.dbp && (last.sbp >= 140 || last.dbp >= 90)) {
    ddef.push({ diagnosis: "ارتفاع ضغط غير مضبوط", priority: "high", rationale: `قياس العيادة ${last.sbp}/${last.dbp} mmHg${v.derived?.map?.value ? `، MAP ${v.derived.map.value}` : ""}` });
  }
  if (v.labs.hba1c >= 6.5) ddef.push({ diagnosis: "سكري نمط 2", priority: "high", rationale: `HbA1c ${v.labs.hba1c}% (eAG ≈ ${v.derived?.a1c_eag?.value} mg/dL)` });
  if (v.derived?.egfr_ckdepi_2021 && v.derived.egfr_ckdepi_2021.value < 60) ddef.push({ diagnosis: "قصور كلوي مزمن محتمل", priority: "moderate", rationale: `eGFR ${v.derived.egfr_ckdepi_2021.value} mL/min/1.73m²` });
  if (v.labs.hemoglobin && v.labs.hemoglobin < (v.patient.sex === "female" ? 12 : 13.5)) ddef.push({ diagnosis: "فقر دم", priority: "moderate", rationale: `Hb ${v.labs.hemoglobin} g/dL` });
  if (v.documented_diagnosis && !ddef.some(d => d.diagnosis === v.documented_diagnosis)) ddef.push({ diagnosis: v.documented_diagnosis, priority: "high", rationale: "التشخيص الموثّق من الطبيب" });
  if (!ddef.length) ddef.push({ diagnosis: "تقييم أولي — لا معطيات كافية", priority: "low", rationale: "أكمل المدخلات" });

  const inv = [];
  if (v.labs.creatinine && v.prescriptions.some(p => /losartan|enalapril|arb|acei/i.test(String(p.drug)))) inv.push({ item: "الكرياتينين والبوتاسيوم بعد 1–2 أسبوع من بدء ARB/ACEi", priority: "high", rationale: "مراقبة الوظيفة الكلوية والبوتاسيوم بعد البدء" });
  if (v.labs.hba1c === undefined && (v.diagnosis || "").match(/سكري|diabet/i)) inv.push({ item: "HbA1c", priority: "moderate", rationale: "لتحديد درجة التحكم" });
  if (!v.labs.lipids && (last.sbp >= 140)) inv.push({ item: "تقييم خطر قلبي وعائي مع دهون الدم", priority: "low", rationale: "لتقدير الخطورة الإجمالية" });

  const summary = `${v.patient.age_years || "؟"}-year-old ${v.patient.sex === "female" ? "woman" : "man"} attending ${v.reason || "visit"}` +
    (v.vitals.length ? `; last recorded BP ${last.sbp}/${last.dbp} mmHg, HR ${last.hr ?? "?"}` : "") + ".";

  return {
    clinical_summary: summary,
    important_for_you: flagged.present ? flagged.items[0].message : `لا أعلام حمراء؛ التحكم بالعاملين ${(v.documented_diagnosis || "الشكوى") } يحتاج مراجعة.`,
    red_flags: flagged,
    differential_diagnoses: ddef,
    suggested_investigations: inv,
    treatment_review: { notes: [], prescription_issues: [] },
    missing_information: v.missing,
    voice_summary: (flagged.present ? flagged.items[0].message : "راجع الضغط والتاريخ").slice(0, 180),
    meta: { language: "ar", confidence: 0.45, disclaimer: "مخرجات مساندة للقرار؛ القرار السريري مسؤولية الطبيب المعالج.", engine: "offline-rules" },
  };
}
