// Run: node calculators.test.mjs
import { compute, registry } from "./calculators.mjs";

let pass = 0, fail = 0;
const T = [];
function ok(label, actual, expected, tol = 0.05) {
  const good = Math.abs(actual - expected) <= tol;
  T.push(`${good ? "PASS" : "FAIL"}  ${label}  →  ${actual} (متوقع ${expected} ±${tol})`);
  good ? pass++ : fail++;
  if (!good) console.log("✗", label, "{ got:", actual, " expected:", expected, "}");
}
function eq(label, actual, expected) {
  const good = actual === expected;
  T.push(`${good ? "PASS" : "FAIL"}  ${label}  →  ${actual} (متوقع ${expected})`);
  good ? pass++ : fail++;
  if (!good) console.log("✗", label, "{ got:", actual, " expected:", expected, "}");
}

console.log("عدد الحاسبات في السجل:", registry().length);

/* ---------- anthropometrics ---------- */
ok("BMI 70kg/175cm", compute("bmi", { weight_kg: 70, height_cm: 175 }).value, 22.86, 0.02);
eq("BMI تصنيف", compute("bmi", { weight_kg: 70, height_cm: 175 }).interpretation, "وزن طبيعي");
ok("BSA Mosteller", compute("bsa", { weight_kg: 70, height_cm: 175 }).value, 1.84, 0.01);
ok("BSA DuBois", compute("bsa", { weight_kg: 70, height_cm: 175 }).details.dubois, 1.85, 0.01);
ok("IBW ذكر 178cm", compute("ibw", { height_cm: 178, sex: "male" }).value, 73.2, 0.2);
ok("adjBW 90kg", compute("ibw", { height_cm: 178, sex: "male", actual_kg: 90 }).details.adjusted_bw, 79.9, 0.2);

/* ---------- renal ---------- */
ok("eGFR CKD-EPI 2021 ذكر 60y Scr1.0", compute("egfr_ckdepi_2021", { age: 60, sex: "male", scr_mgdl: 1.0 }).value, 86.2, 0.6);
ok("eGFR CKD-EPI 2021 أنثى 60y Scr0.8", compute("egfr_ckdepi_2021", { age: 60, sex: "female", scr_mgdl: 0.8 }).value, 84.3, 0.7);
ok("CrCl Cockcroft-Gault ذكر", compute("cockcroft_gault", { age: 60, weight_kg: 70, scr_mgdl: 1.0, sex: "male" }).value, 77.8, 0.2);
ok("CrCl Cockcroft-Gault أنثى ×0.85", compute("cockcroft_gault", { age: 60, weight_kg: 70, scr_mgdl: 1.0, sex: "female" }).value, 66.1, 0.2);

/* ---------- metabolic ---------- */
ok("Na مصحّح (130, glu500)", compute("corrected_sodium", { sodium: 130, glucose: 500 }).value, 136.4, 0.1);
ok("Anion gap", compute("anion_gap", { sodium: 140, chloride: 100, bicarbonate: 24 }).value, 16, 0.05);
ok("Anion gap مصحّح ألبومين 3.0", compute("anion_gap", { sodium: 140, chloride: 100, bicarbonate: 24, albumin: 3.0 }).details.albumin_corrected, 18.5, 0.05);
ok("Ca مصحّح (8.0, alb 2.5)", compute("corrected_calcium", { calcium: 8.0, albumin: 2.5 }).value, 9.2, 0.05);
ok("LDL Friedewald (220/45/150)", compute("ldl_friedewald", { tc: 220, hdl: 45, tg: 150 }).value, 145, 0.1);
ok("eAG من A1c 7%", compute("a1c_eag", { a1c: 7 }).value, 154.2, 0.2);
ok("Osm (140/180/28)", compute("osmolality", { sodium: 140, glucose: 180, bun: 28 }).value, 300, 0.2);

/* ---------- cardiac ---------- */
ok("QTc Bazett 400ms@75", compute("qtc", { qt_ms: 400, hr: 75 }).details.bazett, 447.2, 0.3);
ok("QTc Fridericia", compute("qtc", { qt_ms: 400, hr: 75 }).details.fridericia, 430.9, 0.3);
ok("QTc Hodges", compute("qtc", { qt_ms: 400, hr: 75 }).details.hodges, 426.3, 0.3);
ok("QTc Framingham", compute("qtc", { qt_ms: 400, hr: 75 }).details.framingham, 430.8, 0.3);
ok("MAP 120/80", compute("map", { sbp: 120, dbp: 80 }).value, 93.3, 0.1);
ok("Shock index 120/90", compute("shock_index", { hr: 120, sbp: 90 }).value, 1.33, 0.01);
eq("CHA2DS2-VASc (75y, أنثى, HTN, DM)", compute("cha2ds2_vasc", { age: 75, female: true, htn: true, dm: true }).value, 5);
eq("HAS-BLED (5 عوامل)", compute("has_bleed", { age: 70, htn: true, renal: true, labile_inr: true, drugs: true }).value, 5);

/* ---------- emergency / scores ---------- */
eq("Wells DVT = 3", compute("wells_dvt", { cancer: true, tenderness: true, whole_leg: true }).value, 3);
ok("Wells PE = 2.5", compute("wells_pe", { hr: 110, hemoptysis: true }).value, 2.5, 0.001);
eq("CURB-65 = 3", compute("curb_65", { confusion: true, urea: 30, rr: 20, sbp: 120, dbp: 80, age: 70 }).value, 3);
eq("qSOFA = 3", compute("qsofa", { rr: 24, sbp: 95, gcs: 14 }).value, 3);
eq("GCS 4+5+6", compute("gcs", { eye: 4, verbal: 5, motor: 6 }).value, 15);
eq("Child-Pugh = 11 (C)", compute("child_pugh", { bilirubin: 3.5, albumin: 2.6, inr: 2.0, ascites: 2, encephalopathy: 1 }).value, 11);
eq("Child-Pugh تصنيف", compute("child_pugh", { bilirubin: 3.5, albumin: 2.6, inr: 2.0, ascites: 2, encephalopathy: 1 }).interpretation, "Child-Pugh C");
ok("MELD-Na (2.0/1.5/1.2/130)", compute("meld_na", { bilirubin: 2.0, inr: 1.5, creatinine: 1.2, sodium: 130 }).value, 21.0, 0.5);

/* ---------- respiratory / acute ---------- */
ok("A–a gradient 0.21/40/90", compute("aa_gradient", { fio2: 0.21, paco2: 40, pao2: 90, age: 40 }).value, 9.7, 0.2);
ok("Parkland 70kg 30%", compute("parkland", { weight_kg: 70, tbsa: 30 }).value, 8400, 1);
ok("Parkland أول 8 ساعات", compute("parkland", { weight_kg: 70, tbsa: 30 }).details.first_8h_mL, 4200, 1);
ok("Holliday-Segar 25kg", compute("holliday_segar", { weight_kg: 25 }).value, 1600, 1);

/* ---------- dosing ---------- */
ok("Paracetamol 70kg → 1000 (سقف)", compute("weight_based_dose", { drug: "paracetamol", weight_kg: 70 }).value, 1000, 0.01);
ok("Ibuprofen 70kg → 400 (سقف)", compute("weight_based_dose", { drug: "ibuprofen", weight_kg: 70 }).value, 400, 0.01);
ok("Ceftriaxone 20kg → 1000", compute("weight_based_dose", { drug: "ceftriaxone", weight_kg: 20 }).value, 1000, 0.01);

/* ---------- guards ---------- */
let threw = false;
try { compute("bmi", { weight_kg: 70 }); } catch { threw = true; }
eq("رفض حقل مطلوب ناقص", threw, true);

console.log("\n" + T.join("\n"));
console.log(`\n== النتيجة: ${pass} نجح / ${fail} فشل ==`);
process.exit(fail ? 1 : 0);
