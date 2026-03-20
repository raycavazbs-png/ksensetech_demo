import { Patient } from "./types";

type PatientResult = {
  id: string;
  invalidFlags: { bp: boolean; temp: boolean; age: boolean };
  scores: { bp: number; temp: number; age: number; total: number };
  tempF?: number;
  hasFever: boolean;
};

/** ---- Helpers tailored to your typed Patient ---- */

function parseBPString(s: string | null | undefined): {
  valid: boolean;
  systolic?: number;
  diastolic?: number;
} {
  if (!s || typeof s !== "string") return { valid: false };
  const m = s.trim().match(/^\s*(\d+)\s*\/\s*(\d+)\s*$/); // requires both parts; "150/" or "/90" => invalid (per spec)
  if (!m) return { valid: false };
  const systolic = Number(m[1]);
  const diastolic = Number(m[2]);
  if (!Number.isFinite(systolic) || !Number.isFinite(diastolic))
    return { valid: false };
  return { valid: true, systolic, diastolic };
}

function scoreBP(
  systolic?: number,
  diastolic?: number
): {
  score: 0 | 1 | 2 | 3;
  stage: "invalid" | "normal" | "elevated" | "stage_1" | "stage_2";
} {
  if (!Number.isFinite(systolic) || !Number.isFinite(diastolic))
    return { score: 0, stage: "invalid" };
  const s = systolic as number;
  const d = diastolic as number;

  if (s >= 140 || d >= 90) return { score: 3, stage: "stage_2" }; // highest risk first
  if ((s >= 130 && s <= 139) || (d >= 80 && d <= 89)) return { score: 2, stage: "stage_1" };
  if (s >= 120 && s <= 129 && d < 80) return { score: 1, stage: "elevated" };
  if (s < 120 && d < 80) return { score: 0, stage: "normal" };
  return { score: 0, stage: "invalid" };
}

function scoreTempF(t: number | null | undefined): {
  score: 0 | 1 | 2;
  band: "invalid" | "normal" | "low_fever" | "high_fever";
} {
  if (!Number.isFinite(t)) return { score: 0, band: "invalid" };
  else if ((t as number) >= 101) return { score: 2, band: "high_fever" };
  else if ((t as number) > 99.6) return { score: 1, band: "low_fever" };
  return { score: 0, band: "normal" };
}

function scoreAge(age: number | null | undefined): {
  score: 0 | 1 | 2;
  band: "invalid" | "under_40" | "40_to_65" | "over_65";
} {
  if (!Number.isFinite(age) || (age as number) < 0)
    return { score: 0, band: "invalid" };
  const a = Math.floor(age as number);
  if (a > 65) return { score: 2, band: "over_65" };
  else if (a >= 40) return { score: 1, band: "40_to_65" };
  return { score: 0, band: "under_40" };
}

/** ---- Your requested function ---- */
export function processPatient(p: Patient): PatientResult {
  const id = p.patient_id;

  // BP
  const bpParsed = parseBPString(p.blood_pressure);
  const bp = scoreBP(bpParsed.systolic, bpParsed.diastolic);

  // Temperature (already in °F per your latest note)
  const tempScore = scoreTempF(p.temperature);
  const hasFever =
    Number.isFinite(p.temperature) && (p.temperature as number) > 99.6;

  // Age
  const ageScore = scoreAge(p.age);

  // Data-quality flags
  const invalidFlags = {
    bp: bp.stage === "invalid",
    temp: tempScore.band === "invalid",
    age: ageScore.band === "invalid",
  };

  const total = bp.score + tempScore.score + ageScore.score;

  return {
    id,
    invalidFlags,
    scores: { bp: bp.score, temp: tempScore.score, age: ageScore.score, total },
    tempF: Number.isFinite(p.temperature)
      ? (p.temperature as number)
      : undefined,
    hasFever,
  };
}
