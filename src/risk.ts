type ParsedBP =
  | { valid: true; systolic: number; diastolic: number }
  | { valid: false };
type BPScore = {
  score: 0 | 1 | 2 | 3 | 4;
  stage: "invalid" | "normal" | "elevated" | "stage_1" | "stage_2";
};

type ParsedTemp = { valid: true; tempF: number } | { valid: false };
type TempScore = {
  score: 0 | 1 | 2;
  band: "invalid" | "normal" | "low_fever" | "high_fever";
};

type ParsedAge = { valid: true; years: number } | { valid: false };
type AgeScore = {
  score: 0 | 1 | 2;
  band: "invalid" | "under_40" | "40_to_65" | "over_65";
};

const isNullish = (v: unknown): v is null | undefined =>
  v === null || v === undefined || (typeof v === "string" && v.trim() === "");

const coerceNumber = (val: unknown): number | undefined => {
  if (typeof val === "number" && Number.isFinite(val)) return val;
  if (typeof val === "string") {
    const m = val.match(/-?\d+(\.\d+)?/);
    if (m) return Number(m[0]);
  }
  return undefined;
};

export function scoreBloodPressure(parsed: ParsedBP): BPScore {
  if (!parsed.valid) return { score: 0, stage: "invalid" };
  const s = parsed.systolic;
  const d = parsed.diastolic;
  if (s >= 140 || d >= 90) return { score: 4, stage: "stage_2" };
  if (s >= 130 || d >= 80) return { score: 3, stage: "stage_1" };
  if (s >= 120 && s <= 129 && d < 80) return { score: 2, stage: "elevated" };
  if (s < 120 && d < 80) return { score: 1, stage: "normal" };
  return { score: 0, stage: "invalid" };
}

export function parseTemperature(tempCandidate: unknown): ParsedTemp {
  if (isNullish(tempCandidate)) return { valid: false };

  if (typeof tempCandidate === "object" && !Array.isArray(tempCandidate)) {
    const obj = tempCandidate as any;
    const nested =
      obj.temperature ??
      obj.temperatureF ??
      obj.tempF ??
      obj.vitals?.temperatureF ??
      obj.vitals?.temperature;
    if (!isNullish(nested)) return parseTemperature(nested);
  }

  const value = coerceNumber(tempCandidate);
  if (value === undefined) return { valid: false };

  const str = String(tempCandidate);
  const looksCelsius = /c\b|°c/i.test(str) || (value <= 45 && value >= -10);
  const tempF = looksCelsius ? (value * 9) / 5 + 32 : value;

  return Number.isFinite(tempF) ? { valid: true, tempF } : { valid: false };
}

export function scoreTemperature(parsed: ParsedTemp): TempScore {
  if (!parsed.valid) return { score: 0, band: "invalid" };
  const t = parsed.tempF;
  if (t >= 101) return { score: 2, band: "high_fever" };
  if (t >= 99.6) return { score: 1, band: "low_fever" };
  return { score: 0, band: "normal" };
}

function parseDate(d: unknown): Date | undefined {
  if (typeof d !== "string" && !(d instanceof Date)) return undefined;
  const dt = new Date(d);
  return Number.isFinite(dt.valueOf()) ? dt : undefined;
}

export function parseAge(
  ageCandidate: unknown,
  dobCandidate: unknown
): ParsedAge {
  const n = coerceNumber(ageCandidate);
  if (Number.isFinite(n) && (n as number) >= 0)
    return { valid: true, years: Math.floor(n!) };

  const dt = parseDate(dobCandidate);
  if (dt) {
    const now = new Date();
    let years = now.getUTCFullYear() - dt.getUTCFullYear();
    const m = now.getUTCMonth() - dt.getUTCMonth();
    if (m < 0 || (m === 0 && now.getUTCDate() < dt.getUTCDate())) years -= 1;
    return { valid: true, years: Math.max(0, years) };
  }
  return { valid: false };
}

export function scoreAge(parsed: ParsedAge): AgeScore {
  if (!parsed.valid) return { score: 0, band: "invalid" };
  const age = parsed.years;
  if (age > 65) return { score: 2, band: "over_65" };
  return { score: 1, band: age < 40 ? "under_40" : "40_to_65" };
}

export function extractPatientId(p: any): string | null {
  return (
    p?.patient_id ??
    p?.paitent_id ?? // accepts typo
    p?.id ??
    p?.patientId ??
    p?.ID ??
    p?.code ??
    null
  );
}

export function extractBP(p: any): unknown {
  return (
    p?.blood_pressure ??
    p?.bp ??
    p?.vitals?.blood_pressure ??
    p?.vitals?.bp ?? {
      systolic: p?.systolic ?? p?.sys,
      diastolic: p?.diastolic ?? p?.dia,
    }
  );
}

export function extractTemp(p: any): unknown {
  return (
    p?.temperature ??
    p?.temperatureF ??
    p?.tempF ??
    p?.vitals?.temperatureF ??
    p?.vitals?.temperature
  );
}

export function extractAgeOrDob(p: any): { age: unknown; dob: unknown } {
  const age = p?.age ?? p?.age_years ?? p?.Age;
  const dob = p?.dob ?? p?.date_of_birth ?? p?.birthdate ?? p?.birthDate;
  return { age, dob };
}
