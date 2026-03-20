import { Patient, ResponseForPatient } from "./types";
import { apiFetchJson } from "./api";
import { processPatient } from "./process";

type AlertLists = {
  high_risk_patients: string[];
  fever_patients: string[];
  data_quality_issues: string[];
};

export type BuildAlertListsResult = {
  meta: { fetched_count: number; processed_count: number };
  alert_lists: AlertLists;
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const uniq = (arr: string[]) => Array.from(new Set(arr));

/** Fetch all patients across pages (typed), using JSON only */
async function fetchAllPatientsAllPages(
  limit = 20,
  interPageDelayMs = 500
): Promise<Patient[]> {
  let page = 1;
  let totalPages = 1;
  const out: Patient[] = [];

  do {
    const resp = await apiFetchJson<ResponseForPatient>(
      `/patients?page=${page}&limit=${limit}`
    );

    if (Array.isArray(resp.data)) {
      out.push(...resp.data);
    }

    totalPages =
      resp.pagination?.totalPages ??
      (resp.pagination?.limit && resp.pagination?.total
        ? Math.ceil(resp.pagination.total / resp.pagination.limit)
        : page);

    page += 1;
    if (page <= totalPages) await sleep(interPageDelayMs);
  } while (page <= totalPages);

  return out;
}

/** Build the three alert lists required by the assessment */
export async function buildAlertLists(): Promise<BuildAlertListsResult> {
  const patients = await fetchAllPatientsAllPages(20); // use API max to minimize calls
  const processed = patients.map(processPatient);
  const high_risk_patients = uniq(
    processed.filter((x) => x.scores.total >= 4).map((x) => x.id)
  );

  const fever_patients = uniq(
    processed.filter((x) => x.hasFever).map((x) => x.id)
  );

  const data_quality_issues = uniq(
    processed
      .filter(
        (x) => x.invalidFlags.bp || x.invalidFlags.temp || x.invalidFlags.age
      )
      .map((x) => x.id)
  );

  return {
    meta: {
      fetched_count: patients.length,
      processed_count: processed.length,
    },
    alert_lists: { high_risk_patients, fever_patients, data_quality_issues },
  };
}

/** POST the alert lists to the assessment API */
export async function submitAlertLists(payload: AlertLists) {
  return apiFetchJson(`/submit-assessment`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
