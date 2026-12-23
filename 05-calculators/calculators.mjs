// 27 clinical calculators — pure ESM, zero dependencies, runs in Node / Vercel / Vite / Deno.
// NOTE (honesty): MedicalSpace 1.1.23 ships NO calculators (see 01-findings/03-calculators-findings.md).
// This library was written for "منصة الصحة اليمنية" using standard published formulas; each entry names its source.
// Every formula here is exercised by calculators.test.mjs.

const n = (v, name) => { const x = Number(v); if (!Number.isFinite(x)) throw new Error(`قيمة غير صالحة: ${name}`); return x; };
const r = (x, d = 1) => Math.round(x * 10 ** d) / 10 ** d;
const T = (v) => v === true || v === 1 || v === "1" || v === "true" || v === "yes";
const clampPri = (p) => Math.max(0, Math.min(9, p));

export const CALCULATORS = {
  bmi: {
    id: "bmi", name_ar: "مؤشر كتلة الجسم", name_en: "Body Mass Index", category: "أنثروبومترية",
    source: "WHO BMI classification",
    inputs: [
      { key: "weight_kg", label_ar: "الوزن", unit: "kg", required: true, min: 2, max: 400 },
      { key: "height_cm", label_ar: "الطول", unit: "cm", required: true, min: 40, max: 250 },
    ],
    notes_ar: "لا يعتمد على العمر/الجنس؛ يُفسَّر بحدود WHO للمناطق غير الآسيوية مثلًا.",
    compute({ weight_kg, height_cm }) {
      const w = n(weight_kg, "الوزن"), h = n(height_cm, "الطول") / 100;
      const bmi = w / (h * h);
      let cat;
      if (bmi < 18.5) cat = "نقص وزن";
      else if (bmi < 25) cat = "وزن طبيعي";
      else if (bmi < 30) cat = "زيادة وزن";
      else if (bmi < 35) cat = "سمنة درجة أولى";
      else if (bmi < 40) cat = "سمنة درجة ثانية";
      else cat = "سمنة درجة ثالثة";
      return { value: r(bmi, 2), unit: "kg/m²", interpretation: cat, ranges: { "<18.5": "نقص وزن", "18.5–24.9": "طبيعي", "25–29.9": "زيادة وزن", "≥30": "سمنة" } };
    },
  },

  bsa: {
    id: "bsa", name_ar: "مساحة سطح الجسم", name_en: "Body Surface Area", category: "أنثروبومترية",
    source: "Mosteller (1987); Du Bois & Du Bois (1916)",
    inputs: [
      { key: "weight_kg", label_ar: "الوزن", unit: "kg", required: true },
      { key: "height_cm", label_ar: "الطول", unit: "cm", required: true },
    ],
    compute({ weight_kg, height_cm }) {
      const w = n(weight_kg, "الوزن"), h = n(height_cm, "الطول");
      const mosteller = Math.sqrt((h * w) / 3600);
      const dubois = 0.007184 * Math.pow(w, 0.425) * Math.pow(h, 0.725);
      return { value: r(mosteller, 2), unit: "m²", interpretation: "Mosteller", details: { mosteller: r(mosteller, 2), dubois: r(dubois, 2) } };
    },
  },

  egfr_ckdepi_2021: {
    id: "egfr_ckdepi_2021", name_ar: "معدل الترشيح الكبيبي (CKD-EPI 2021 بلا عِرق)", name_en: "eGFR CKD-EPI 2021", category: "كلية",
    source: "Inker LA et al. NEJM 2021;385:1737 — race-free equation",
    inputs: [
      { key: "age", label_ar: "العمر", unit: "سنة", required: true, min: 18, max: 120 },
      { key: "sex", label_ar: "الجنس", type: "enum", options: ["male", "female"], required: true },
      { key: "scr_mgdl", label_ar: "الكرياتينين", unit: "mg/dL", required: true, min: 0.1, max: 25 },
    ],
    notes_ar: "لا تُستخدم في AKI أو الحمل أو الأطفال؛ القيم <60 تحتاج تأكيدًا بعد 3 أشهر.",
    compute({ age, sex, scr_mgdl }) {
      const a = n(age, "العمر"), s = n(scr_mgdl, "الكرياتينين");
      const female = String(sex) === "female";
      const k = female ? 0.7 : 0.9, al = female ? -0.241 : -0.302;
      const val = 142 * Math.pow(Math.min(s / k, 1), al) * Math.pow(Math.max(s / k, 1), -1.2) * Math.pow(0.9938, a) * (female ? 1.012 : 1);
      const g = val >= 90 ? "G1 طبيعي" : val >= 60 ? "G2 انخفاض طفيف" : val >= 45 ? "G3a" : val >= 30 ? "G3b" : val >= 15 ? "G4" : "G5 فشل كلوي";
      return { value: r(val, 1), unit: "mL/min/1.73m²", interpretation: g };
    },
  },

  cockcroft_gault: {
    id: "cockcroft_gault", name_ar: "تصفية الكرياتينين (Cockcroft-Gault)", name_en: "Creatinine Clearance", category: "كلية",
    source: "Cockcroft DW, Gault MH. Nephron 1976;16:31",
    inputs: [
      { key: "age", label_ar: "العمر", unit: "سنة", required: true },
      { key: "weight_kg", label_ar: "الوزن", unit: "kg", required: true },
      { key: "scr_mgdl", label_ar: "الكرياتينين", unit: "mg/dL", required: true },
      { key: "sex", label_ar: "الجنس", type: "enum", options: ["male", "female"], required: true },
    ],
    notes_ar: "يُستخدم لضبط جرعة الأدوية؛ يبالغ بتقدير الوظيفة عند السمنة/الوذمة.",
    compute({ age, weight_kg, scr_mgdl, sex }) {
      const a = n(age, "العمر"), w = n(weight_kg, "الوزن"), s = n(scr_mgdl, "الكرياتينين");
      let crcl = ((140 - a) * w) / (72 * s);
      if (String(sex) === "female") crcl *= 0.85;
      const band = crcl >= 90 ? "طبيعي" : crcl >= 60 ? "خفيف" : crcl >= 30 ? "متوسط" : crcl >= 15 ? "شديد" : "فشل كلوي";
      return { value: r(crcl, 1), unit: "mL/min", interpretation: band };
    },
  },

  corrected_sodium: {
    id: "corrected_sodium", name_ar: "الصوديوم المصحّح للغلوكوز", name_en: "Corrected Sodium", category: "استقلاب",
    source: "Katz MA. Am J Med 1973;54:37 (+1.6 per 100 mg/dL)",
    inputs: [
      { key: "sodium", label_ar: "الصوديوم المقاس", unit: "mmol/L", required: true },
      { key: "glucose", label_ar: "الغلوكوز", unit: "mg/dL", required: true },
    ],
    compute({ sodium, glucose }) {
      const na = n(sodium, "الصوديوم"), g = n(glucose, "الغلوكوز");
      return { value: r(na + 1.6 * ((g - 100) / 100), 1), unit: "mmol/L", interpretation: "تصحيح بارتفاع الغلوكوز" };
    },
  },

  anion_gap: {
    id: "anion_gap", name_ar: "فجوة الأنيونات (+ تصحيح الألبومين)", name_en: "Anion Gap", category: "استقلاب",
    source: "Figge J et al. Ann Intern Med 1998 (albumin correction +2.5 per 1 g/dL)",
    inputs: [
      { key: "sodium", label_ar: "Na⁺", unit: "mmol/L", required: true },
      { key: "chloride", label_ar: "Cl⁻", unit: "mmol/L", required: true },
      { key: "bicarbonate", label_ar: "HCO₃⁻", unit: "mmol/L", required: true },
      { key: "albumin", label_ar: "الألبومين", unit: "g/dL", required: false },
    ],
    compute({ sodium, chloride, bicarbonate, albumin }) {
      const ag = n(sodium, "Na") - n(chloride, "Cl") - n(bicarbonate, "HCO3");
      let corrected = null;
      if (albumin !== undefined && albumin !== "") corrected = r(ag + 2.5 * (4.0 - n(albumin, "الألبومين")), 1);
      const interp = ag <= 12 ? "طبيعي" : "مرتفع (حماض استقلابي بفجوة مرتفعة)";
      return { value: r(ag, 1), unit: "mmol/L", interpretation: interp, details: { albumin_corrected: corrected } };
    },
  },

  corrected_calcium: {
    id: "corrected_calcium", name_ar: "الكالسيوم المصحّح للألبومين", name_en: "Corrected Calcium", category: "استقلاب",
    source: "Payne RB et al. BMJ 1973;4:643 (0.8 mg/dL per 1 g/dL albumin below 4)",
    inputs: [
      { key: "calcium", label_ar: "الكالسيوم الكلي", unit: "mg/dL", required: true },
      { key: "albumin", label_ar: "الألبومين", unit: "g/dL", required: true },
    ],
    compute({ calcium, albumin }) {
      const v = n(calcium, "الكالسيوم") + 0.8 * (4.0 - n(albumin, "الألبومين"));
      return { value: r(v, 2), unit: "mg/dL", interpretation: v < 8.6 ? "منخفض" : v <= 10.2 ? "طبيعي" : "مرتفع" };
    },
  },

  qtc: {
    id: "qtc", name_ar: "زمن QT المصحّح (4 صيغ)", name_en: "QTc — Bazett / Fridericia / Framingham / Hodges", category: "قلب",
    source: "Bazett 1920; Fridericia 1920; Sagie (Framingham) 1992; Hodges 1983",
    inputs: [
      { key: "qt_ms", label_ar: "QT", unit: "ms", required: true },
      { key: "hr", label_ar: "النبض", unit: "نبضة/دقيقة", required: true },
    ],
    notes_ar: "Bazett يتجاوز على النبض المرتفع؛ Fridericia أفضل عند ≥100. الحد التطبيقي للطول ≈ 450ms (رجل) / 460ms (امرأة).",
    compute({ qt_ms, hr }) {
      const qt = n(qt_ms, "QT"), h = n(hr, "النبض");
      const rr = 60 / h, rrms = rr * 1000;
      const bazett = qt / Math.sqrt(rr);
      const fridericia = qt / Math.cbrt(rr);
      const framingham = qt + 0.154 * (1000 - rrms);
      const hodges = qt + 1.75 * (h - 60);
      return { value: r(bazett, 1), unit: "ms", interpretation: bazett > 450 ? "ممدود (Bazett)" : "طبيعي (Bazett)", details: { bazett: r(bazett), fridericia: r(fridericia), framingham: r(framingham), hodges: r(hodges), rr_s: r(rr, 3) } };
    },
  },

  map: {
    id: "map", name_ar: "متوسط الضغط الشرياني", name_en: "Mean Arterial Pressure", category: "حيوية",
    source: "تعريف قياسي: MAP = DBP + 1/3(SBP−DBP)",
    inputs: [
      { key: "sbp", label_ar: "الانقباضي", unit: "mmHg", required: true },
      { key: "dbp", label_ar: "الانبساطي", unit: "mmHg", required: true },
    ],
    compute({ sbp, dbp }) {
      const s = n(sbp, "SBP"), d = n(dbp, "DBP");
      const m = d + (s - d) / 3;
      return { value: r(m, 1), unit: "mmHg", interpretation: m < 65 ? "منخفض (خطر إرواء)" : m > 100 ? "مرتفع" : "طبيعي" };
    },
  },

  shock_index: {
    id: "shock_index", name_ar: "مؤشر الصدمة", name_en: "Shock Index", category: "حيوية",
    source: "Allgöwer & Burri (1967); SI > 0.9–1.0 ينبئ بشدة",
    inputs: [
      { key: "hr", label_ar: "النبض", unit: "نبضة/دقيقة", required: true },
      { key: "sbp", label_ar: "الانقباضي", unit: "mmHg", required: true },
    ],
    compute({ hr, sbp }) {
      const v = n(hr, "النبض") / n(sbp, "SBP");
      return { value: r(v, 2), unit: "", interpretation: v >= 1.0 ? "مرتفع (خطر)" : v >= 0.9 ? "حدّي" : "طبيعي" };
    },
  },

  cha2ds2_vasc: {
    id: "cha2ds2_vasc", name_ar: "CHA₂DS₂-VASc", name_en: "CHA2DS2-VASc", category: "قلب",
    source: "Lip GYH et al. Chest 2010;137:263",
    inputs: [
      { key: "chf", label_ar: "قصور قلب", type: "bool" }, { key: "htn", label_ar: "فرط ضغط", type: "bool" },
      { key: "age", label_ar: "العمر", unit: "سنة", required: true }, { key: "dm", label_ar: "سكري", type: "bool" },
      { key: "stroke", label_ar: "سكتة/TIA/انصمام", type: "bool" }, { key: "vascular", label_ar: "مرض وعائي", type: "bool" },
      { key: "female", label_ar: "أنثى", type: "bool" },
    ],
    compute(i) {
      const a = n(i.age, "العمر"); let s = 0;
      if (T(i.chf)) s += 1; if (T(i.htn)) s += 1;
      s += a >= 75 ? 2 : a >= 65 ? 1 : 0;
      if (T(i.dm)) s += 1; if (T(i.stroke)) s += 2; if (T(i.vascular)) s += 1; if (T(i.female)) s += 1;
      return { value: clampPri(s), unit: "نقاط", interpretation: s === 0 ? "منخفض" : s === 1 ? "منخفض–متوسط" : "مرتفع — يُنظر في مضاد تخثر" };
    },
  },

  has_bleed: {
    id: "has_bleed", name_ar: "HAS-BLED", name_en: "HAS-BLED", category: "قلب",
    source: "Pisters R et al. Chest 2010;138:1093",
    inputs: [
      { key: "htn", label_ar: "فرط ضغط غير مضبوط", type: "bool" }, { key: "renal", label_ar: "خلل كلوي", type: "bool" },
      { key: "liver", label_ar: "خلل كبدي", type: "bool" }, { key: "stroke", label_ar: "سكتة سابقة", type: "bool" },
      { key: "bleeding", label_ar: "نزف سابق/قابلية", type: "bool" }, { key: "labile_inr", label_ar: "INR غير مستقر", type: "bool" },
      { key: "age", label_ar: "العمر", unit: "سنة", required: true }, { key: "drugs", label_ar: "مضاد صفائح/NSAID", type: "bool" },
      { key: "alcohol", label_ar: "كحول ≥8 وحدات/أسبوع", type: "bool" },
    ],
    compute(i) {
      let s = 0; for (const k of ["htn", "renal", "liver", "stroke", "bleeding", "labile_inr", "drugs", "alcohol"]) if (T(i[k])) s += 1;
      if (n(i.age, "العمر") > 65) s += 1;
      return { value: clampPri(s), unit: "نقاط", interpretation: s >= 3 ? "خطر نزف مرتفع — تعديل عوامل قابلة للتصحيح" : "خطر نزف منخفض–متوسط" };
    },
  },

  wells_dvt: {
    id: "wells_dvt", name_ar: "Wells لتخثر الأوردة العميقة", name_en: "Wells Score — DVT", category: "طوارئ",
    source: "Wells PS et al. Lancet 1997;350:1795",
    inputs: [
      { key: "cancer", label_ar: "سرطان نشط", type: "bool" }, { key: "paralysis", label_ar: "شلل/تجبيس", type: "bool" },
      { key: "bedridden", label_ar: "ملازم الفراش 3 أيام", type: "bool" }, { key: "tenderness", label_ar: "ألم بطول وريد عميق", type: "bool" },
      { key: "whole_leg", label_ar: "تورم الساق كلها", type: "bool" }, { key: "calf_3cm", label_ar: "فرق محيط >3 سم", type: "bool" },
      { key: "pitting", label_ar: "وذمة انطباعية", type: "bool" }, { key: "collateral", label_ar: "أوردة جانبية", type: "bool" },
      { key: "prev_dvt", label_ar: "DVT سابق", type: "bool" }, { key: "alt_dx", label_ar: "تشخيص بديل محتمل", type: "bool" },
    ],
    compute(i) {
      let s = 0; for (const k of ["cancer", "paralysis", "bedridden", "tenderness", "whole_leg", "calf_3cm", "pitting", "collateral", "prev_dvt"]) if (T(i[k])) s += 1;
      if (T(i.alt_dx)) s -= 2;
      return { value: s, unit: "نقاط", interpretation: s >= 2 ? "محتمل (≥2) — تصوير/دوبلر" : "غير محتمل (≤1)" };
    },
  },

  wells_pe: {
    id: "wells_pe", name_ar: "Wells للانصمام الرئوي", name_en: "Wells Score — PE", category: "طوارئ",
    source: "Wells PS et al. Thromb Haemost 2000;83:416",
    inputs: [
      { key: "dvt_signs", label_ar: "علامات DVT", type: "bool" }, { key: "pe_likely", label_ar: "PE أكثر الاحتمالات", type: "bool" },
      { key: "hr", label_ar: "النبض", unit: "نبضة/دقيقة", required: true }, { key: "immobilization", label_ar: "تثبيت/جراحة ≤4 أسابيع", type: "bool" },
      { key: "prev_pe", label_ar: "PE/DVT سابق", type: "bool" }, { key: "hemoptysis", label_ar: "نفث الدم", type: "bool" },
      { key: "malignancy", label_ar: "سرطان نشط", type: "bool" },
    ],
    compute(i) {
      let s = 0;
      if (T(i.dvt_signs)) s += 3; if (T(i.pe_likely)) s += 3;
      if (n(i.hr, "النبض") > 100) s += 1.5;
      if (T(i.immobilization)) s += 1.5; if (T(i.prev_pe)) s += 1.5;
      if (T(i.hemoptysis)) s += 1; if (T(i.malignancy)) s += 1;
      return { value: r(s, 1), unit: "نقاط", interpretation: s > 4 ? "محتمل (>4)" : "غير محتمل (≤4)" };
    },
  },

  curb_65: {
    id: "curb_65", name_ar: "CURB-65 للالتهاب الرئوي", name_en: "CURB-65", category: "طوارئ",
    source: "Lim WS et al. Thorax 2003;58:377",
    inputs: [
      { key: "confusion", label_ar: "تخليط ذهني", type: "bool" }, { key: "urea", label_ar: "اليوريا", unit: "mg/dL", required: true },
      { key: "rr", label_ar: "معدل التنفس", unit: "/دقيقة", required: true }, { key: "sbp", label_ar: "الانقباضي", unit: "mmHg", required: true },
      { key: "dbp", label_ar: "الانبساطي", unit: "mmHg", required: true }, { key: "age", label_ar: "العمر", unit: "سنة", required: true },
    ],
    notes_ar: "حدّ اليوريا >19 mg/dL (>7 mmol/L).",
    compute(i) {
      let s = 0;
      if (T(i.confusion)) s += 1; if (n(i.urea, "اليوريا") > 19) s += 1;
      if (n(i.rr, "RR") >= 30) s += 1; if (n(i.sbp, "SBP") < 90 || n(i.dbp, "DBP") <= 60) s += 1;
      if (n(i.age, "العمر") >= 65) s += 1;
      return { value: s, unit: "نقاط", interpretation: s <= 1 ? "منخفض — علاج منزلي" : s === 2 ? "متوسط — مستشفى" : "مرتفع — تقييم عناية مركزة" };
    },
  },

  qsofa: {
    id: "qsofa", name_ar: "qSOFA", name_en: "qSOFA", category: "طوارئ",
    source: "Singer M et al. JAMA 2016;315:801 (Sepsis-3)",
    inputs: [
      { key: "rr", label_ar: "معدل التنفس", unit: "/دقيقة", required: true },
      { key: "sbp", label_ar: "الانقباضي", unit: "mmHg", required: true },
      { key: "gcs", label_ar: "GCS", unit: "", required: true },
    ],
    compute(i) {
      let s = 0;
      if (n(i.rr, "RR") >= 22) s += 1; if (n(i.sbp, "SBP") <= 100) s += 1; if (n(i.gcs, "GCS") < 15) s += 1;
      return { value: s, unit: "نقاط", interpretation: s >= 2 ? "خطورة عالية — تقييم إنتان" : "غير مرتفع" };
    },
  },

  gcs: {
    id: "gcs", name_ar: "مقياس غلاسكو للوعي", name_en: "Glasgow Coma Scale", category: "عصبي",
    source: "Teasdale & Jennett 1974 (E4 V5 M6)",
    inputs: [
      { key: "eye", label_ar: "فتح العين", type: "enum", options: [1, 2, 3, 4], required: true },
      { key: "verbal", label_ar: "الاستجابة اللفظية", type: "enum", options: [1, 2, 3, 4, 5], required: true },
      { key: "motor", label_ar: "الاستجابة الحركية", type: "enum", options: [1, 2, 3, 4, 5, 6], required: true },
    ],
    compute(i) {
      const s = n(i.eye, "E") + n(i.verbal, "V") + n(i.motor, "M");
      const sev = s >= 13 ? "خفيف" : s >= 9 ? "متوسط" : "شديد";
      return { value: s, unit: "/15", interpretation: sev, details: { E: n(i.eye, "E"), V: n(i.verbal, "V"), M: n(i.motor, "M") } };
    },
  },

  child_pugh: {
    id: "child_pugh", name_ar: "Child-Pugh", name_en: "Child-Pugh", category: "كبد",
    source: "Pugh RNH et al. Br J Surg 1973;60:646",
    inputs: [
      { key: "bilirubin", label_ar: "البيليروبين الكلي", unit: "mg/dL", required: true },
      { key: "albumin", label_ar: "الألبومين", unit: "g/dL", required: true },
      { key: "inr", label_ar: "INR", unit: "", required: true },
      { key: "ascites", label_ar: "الحبن", type: "enum", options: [1, 2, 3], required: true },
      { key: "encephalopathy", label_ar: "الاعتلال الدماغي", type: "enum", options: [1, 2, 3], required: true },
    ],
    notes_ar: "1=لا شيء/طبيعي، 2=خفيف، 3=شديد.",
    compute(i) {
      const b = n(i.bilirubin, "البيليروبين"), al = n(i.albumin, "الألبومين"), inr = n(i.inr, "INR");
      const bp = b < 2 ? 1 : b <= 3 ? 2 : 3;
      const alp = al > 3.5 ? 1 : al >= 2.8 ? 2 : 3;
      const inrp = inr < 1.7 ? 1 : inr <= 2.3 ? 2 : 3;
      const tot = bp + alp + inrp + n(i.ascites, "الحبن") + n(i.encephalopathy, "الاعتلال");
      const cls = tot <= 6 ? "A" : tot <= 9 ? "B" : "C";
      return { value: tot, unit: "نقاط", interpretation: `Child-Pugh ${cls}`, details: { bilirubin_points: bp, albumin_points: alp, inr_points: inrp } };
    },
  },

  meld_na: {
    id: "meld_na", name_ar: "MELD-Na", name_en: "MELD-Na", category: "كبد",
    source: "Kim WR et al. Hepatology 2008;47:969 (MELD = UNOS 2016)",
    inputs: [
      { key: "bilirubin", label_ar: "البيليروبين", unit: "mg/dL", required: true },
      { key: "inr", label_ar: "INR", unit: "", required: true },
      { key: "creatinine", label_ar: "الكرياتينين", unit: "mg/dL", required: true },
      { key: "sodium", label_ar: "الصوديوم", unit: "mmol/L", required: true },
    ],
    notes_ar: "تُقصّ القيم: بيليروبين/INR≥1، كرياتينين ≥1 (و≤4)، صوديوم 125–137؛ غسيل كلوي ⇒ كرياتينين 4.",
    compute(i) {
      const b = Math.max(n(i.bilirubin, "البيليروبين"), 1), inr = Math.max(n(i.inr, "INR"), 1);
      const cr = Math.min(Math.max(n(i.creatinine, "الكرياتينين"), 1), 4);
      let na = Math.min(Math.max(n(i.sodium, "الصوديوم"), 125), 137);
      let meld = 3.78 * Math.log(b) + 11.2 * Math.log(inr) + 9.57 * Math.log(cr) + 6.43;
      meld = Math.max(6, Math.min(40, meld));
      const meldNa = na < 137 ? Math.max(6, Math.min(40, meld + 1.32 * (137 - na) - 0.033 * meld * (137 - na))) : meld;
      return { value: r(meldNa, 1), unit: "نقاط", interpretation: meldNa >= 25 ? "شدة عالية جدًا" : meldNa >= 15 ? "شدة متوسطة–عالية" : "شدة منخفضة", details: { meld: r(meld, 1) } };
    },
  },

  ibw: {
    id: "ibw", name_ar: "الوزن المثالي/المعدّل", name_en: "Ideal & Adjusted Body Weight", category: "أنثروبومترية",
    source: "Devine 1974 (IBW=45.5+2.3×inches over 60 [M], 45.5+2.3×… [F]); adjBW=IBW+0.4×(ABW−IBW)",
    inputs: [
      { key: "height_cm", label_ar: "الطول", unit: "cm", required: true },
      { key: "sex", label_ar: "الجنس", type: "enum", options: ["male", "female"], required: true },
      { key: "actual_kg", label_ar: "الوزن الفعلي", unit: "kg", required: false },
    ],
    compute(i) {
      const hcm = n(i.height_cm, "الطول"), inches = hcm / 2.54;
      const male = String(i.sex) === "male";
      const ibw = (male ? 50 : 45.5) + 2.3 * Math.max(0, inches - 60);
      let adj = null;
      if (i.actual_kg !== undefined && i.actual_kg !== "") adj = r(ibw + 0.4 * (n(i.actual_kg, "الوزن") - ibw), 1);
      return { value: r(ibw, 1), unit: "kg", interpretation: male ? "ذكر" : "أنثى", details: { adjusted_bw: adj } };
    },
  },

  ldl_friedewald: {
    id: "ldl_friedewald", name_ar: "LDL المحسوب (Friedewald)", name_en: "LDL-C Friedewald", category: "استقلاب",
    source: "Friedewald WT et al. Clin Chem 1972;18:499 — صالح فقط إذا TG < 400 mg/dL",
    inputs: [
      { key: "tc", label_ar: "الكوليسترول الكلي", unit: "mg/dL", required: true },
      { key: "hdl", label_ar: "HDL", unit: "mg/dL", required: true },
      { key: "tg", label_ar: "الدهون الثلاثية", unit: "mg/dL", required: true },
    ],
    compute(i) {
      const tc = n(i.tc, "TC"), hdl = n(i.hdl, "HDL"), tg = n(i.tg, "TG");
      const warn = tg >= 400 ? "TG≥400: الصيغة غير صالحة — استخدم القياس المباشر" : null;
      const ldl = tc - hdl - tg / 5;
      return { value: r(ldl, 1), unit: "mg/dL", interpretation: warn || (ldl < 100 ? "مثالي" : ldl < 130 ? "قريب من المثالي" : ldl < 160 ? "حدّي" : "مرتفع") };
    },
  },

  a1c_eag: {
    id: "a1c_eag", name_ar: "الغلوكوز المُقدَّر من HbA1c", name_en: "eAG from HbA1c", category: "استقلاب",
    source: "Nathan DM et al. Diabetes Care 2008;31:1473: eAG = 28.7×A1c − 46.7",
    inputs: [{ key: "a1c", label_ar: "HbA1c", unit: "%", required: true }],
    compute(i) {
      const a = n(i.a1c, "HbA1c");
      return { value: r(28.7 * a - 46.7, 1), unit: "mg/dL", interpretation: a < 5.7 ? "طبيعي" : a < 6.5 ? "ما قبل السكري" : "سكري" };
    },
  },

  osmolality: {
    id: "osmolality", name_ar: "أسمولالية البلازما المحسوبة", name_en: "Calculated Serum Osmolality", category: "استقلاب",
    source: "2×Na + Glu/18 + BUN/2.8 (الطبيعي 275–295 mOsm/kg)",
    inputs: [
      { key: "sodium", label_ar: "Na⁺", unit: "mmol/L", required: true },
      { key: "glucose", label_ar: "الغلوكوز", unit: "mg/dL", required: true },
      { key: "bun", label_ar: "BUN", unit: "mg/dL", required: true },
    ],
    compute(i) {
      const v = 2 * n(i.sodium, "Na") + n(i.glucose, "الغلوكوز") / 18 + n(i.bun, "BUN") / 2.8;
      return { value: r(v, 1), unit: "mOsm/kg", interpretation: v < 275 ? "منخفض" : v <= 295 ? "طبيعي" : "مرتفع" };
    },
  },

  aa_gradient: {
    id: "aa_gradient", name_ar: "مُفارِق الأكسجين السنخي-الشرياني", name_en: "A–a Gradient", category: "تنفسي",
    source: "PAO₂ = FiO₂×(Patm−47) − PaCO₂/0.8؛ المتوقع للعمر ≈ age/4 − 4",
    inputs: [
      { key: "fio2", label_ar: "FiO₂", unit: "كسر (0.21)", required: true },
      { key: "paco2", label_ar: "PaCO₂", unit: "mmHg", required: true },
      { key: "pao2", label_ar: "PaO₂", unit: "mmHg", required: true },
      { key: "age", label_ar: "العمر", unit: "سنة", required: true },
    ],
    compute(i) {
      const f = n(i.fio2, "FiO2"), co2 = n(i.paco2, "PaCO2"), o2 = n(i.pao2, "PaO2"), a = n(i.age, "العمر");
      const pao2_alv = f * (760 - 47) - co2 / 0.8;
      const grad = pao2_alv - o2;
      const expected = a / 4 - 4;
      return { value: r(grad, 1), unit: "mmHg", interpretation: grad > expected + 10 ? "مرتفع (خلل تبادل)" : "ضمن المتوقع", details: { pao2_alveolar: r(pao2_alv, 1), expected_for_age: r(expected, 1) } };
    },
  },

  parkland: {
    id: "parkland", name_ar: "سوائل الحروق (Parkland)", name_en: "Parkland Formula", category: "طوارئ",
    source: "Baxter CR (1968) — 4 mL×kg×%TBSA/24h، نصفها أول 8 ساعات",
    inputs: [
      { key: "weight_kg", label_ar: "الوزن", unit: "kg", required: true },
      { key: "tbsa", label_ar: "نسبة الحرق", unit: "% TBSA", required: true },
    ],
    compute(i) {
      const total = 4 * n(i.weight_kg, "الوزن") * n(i.tbsa, "TBSA");
      return { value: r(total, 0), unit: "mL/24h", interpretation: "رينغر لاكتات", details: { first_8h_mL: r(total / 2, 0), next_16h_mL: r(total / 2, 0), rate_first_8h_mL_per_h: r(total / 2 / 8, 0) } };
    },
  },

  holliday_segar: {
    id: "holliday_segar", name_ar: "سوائل الصيانة للأطفال", name_en: "Holliday–Segar Maintenance", category: "أطفال",
    source: "Holliday MA, Segar WE. Pediatrics 1957;19:823",
    inputs: [{ key: "weight_kg", label_ar: "الوزن", unit: "kg", required: true }],
    compute(i) {
      const w = n(i.weight_kg, "الوزن");
      const ml = w <= 10 ? 100 * w : w <= 20 ? 1000 + 50 * (w - 10) : 1500 + 20 * (w - 20);
      return { value: r(ml, 0), unit: "mL/يوم", interpretation: `${r(ml / 24, 1)} mL/ساعة`, details: { per_hour: r(ml / 24, 1) } };
    },
  },

  weight_based_dose: {
    id: "weight_based_dose", name_ar: "جرعة بالوزن (صيدلية أولية)", name_en: "Weight-based Dose", category: "دواء",
    source: "بذور جرعات قياسية (BNF/UpToDate adult-common) — ليست بديلًا عن بروتوكولك المحلي",
    inputs: [
      { key: "drug", label_ar: "الدواء", type: "enum", options: ["paracetamol", "ibuprofen", "ceftriaxone", "vancomycin", "azithromycin", "prednisolone", "ondansetron", "enoxaparin"], required: true },
      { key: "weight_kg", label_ar: "الوزن", unit: "kg", required: true },
    ],
    formulary: {
      paracetamol: { mg_per_kg: 15, max_mg: 1000, route: "PO/IV", interval: "q6h", max_daily_mg: 4000 },
      ibuprofen: { mg_per_kg: 10, max_mg: 400, route: "PO", interval: "q6–8h", max_daily_mg: 1200 },
      ceftriaxone: { mg_per_kg: 50, max_mg: 2000, route: "IV/IM", interval: "q24h" },
      vancomycin: { mg_per_kg: 15, max_mg: 2000, route: "IV", interval: "q12h", note: "جرعة تحميل 25–30 mg/kg في الحالات الشديدة" },
      azithromycin: { mg_per_kg: 10, max_mg: 500, route: "PO/IV", interval: "q24h" },
      prednisolone: { mg_per_kg: 1, max_mg: 40, route: "PO", interval: "q24h" },
      ondansetron: { mg_per_kg: 0.15, max_mg: 8, route: "IV/PO", interval: "q8h" },
      enoxaparin: { mg_per_kg: 1, max_mg: 100, route: "SC", interval: "q12h", note: "جرعة علاجية للتخثر" },
    },
    compute(i) {
      const f = CALCULATORS.weight_based_dose.formulary[String(i.drug)];
      if (!f) throw new Error("دواء غير موجود في القائمة الأولية");
      const w = n(i.weight_kg, "الوزن");
      const raw = f.mg_per_kg * w;
      const capped = Math.min(raw, f.max_mg);
      return { value: r(capped, 1), unit: "mg", interpretation: `${f.route} ${f.interval}${f.note ? " — " + f.note : ""}`, details: { uncapped_mg: r(raw, 1), max_mg: f.max_mg, mg_per_kg: f.mg_per_kg, daily_max: f.max_daily_mg ?? null } };
    },
  },
};

export function compute(id, inputs = {}) {
  const c = CALCULATORS[id];
  if (!c) throw new Error(`حاسبة غير معروفة: ${id}`);
  for (const f of c.inputs) {
    if (f.required && (inputs[f.key] === undefined || inputs[f.key] === "")) throw new Error(`حقل مطلوب: ${f.label_ar}`);
    if (inputs[f.key] !== undefined && inputs[f.key] !== "" && f.min !== undefined && Number(inputs[f.key]) < f.min) throw new Error(`${f.label_ar} أقل من الحد (${f.min})`);
    if (inputs[f.key] !== undefined && inputs[f.key] !== "" && f.max !== undefined && Number(inputs[f.key]) > f.max) throw new Error(`${f.label_ar} أعلى من الحد (${f.max})`);
  }
  return { id, name_ar: c.name_ar, name_en: c.name_en, ...c.compute(inputs) };
}

export function registry() {
  return Object.values(CALCULATORS).map(({ id, name_ar, name_en, category, source, inputs, notes_ar }) => ({ id, name_ar, name_en, category, source, inputs, notes_ar }));
}
