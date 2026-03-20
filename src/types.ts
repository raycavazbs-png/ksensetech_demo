export type Patient = {
  patient_id: string;
  name: string;
  age: number;
  gender: "F" | "M";
  blood_pressure: string;
  temperature: number;
  visit_date: string | Date;
  diagnosis: string;
  medications: string;
};

export type Pagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
};

export type Metadata = {
  timestamp: string | Date;
  version: string;
  requestId: string;
};

export type ResponseForPatient = {
  data: Patient[];
  pagination: Pagination;
  metadata: Metadata;
};
