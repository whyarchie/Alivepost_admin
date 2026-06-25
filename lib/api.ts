const API_BASE = "/api/v1";

// ─── Generic Fetch Wrapper ─────────────────────────────────────
async function apiFetch<T = any>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...((options.headers as Record<string, string>) || {}),
    },
    ...options,
  });

  const json = await res.json();

  if (!res.ok) {
    // The backend returns zod failures as { errors: [{ field, message }] };
    // surface those messages instead of a generic "Request failed".
    const zodMsg = Array.isArray(json?.errors)
      ? json.errors.map((e: { message?: string }) => e.message).filter(Boolean).join(", ")
      : null;
    throw new Error(
      json.message || json.error || zodMsg || `Request failed (${res.status})`
    );
  }

  return json;
}

// ─── Admin ─────────────────────────────────────────────────────
export interface Admin {
  id: number;
  name: string;
  userId: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminLoginResponse {
  success: boolean;
  data: Admin;
}

export async function adminLogin(userId: string, password: string) {
  return apiFetch<AdminLoginResponse>("/admin/login", {
    method: "POST",
    body: JSON.stringify({ userId, password }),
  });
}

export interface CreateAdminData {
  name: string;
  userId: string;
  password: string;
}

export interface CreateAdminResponse {
  success: boolean;
  data: Admin;
}

export async function createAdmin(data: CreateAdminData) {
  return apiFetch<CreateAdminResponse>("/admin/create", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

// ─── Hospital ──────────────────────────────────────────────────
export interface EnrollHospitalData {
  name: string;
  helplineNumber: string;
  address: string;
  userId: string;
  password: string;
}

export interface Hospital {
  id: number;
  name: string;
  helplineNumber: string;
  address: string;
  userId: string;
  createdAt: string;
  updatedAt: string;
}

export interface EnrollHospitalResponse {
  success: boolean;
  data: Hospital;
}

// Backend route: POST /hospital/create — requires an admin token.
export async function enrollHospital(data: EnrollHospitalData) {
  return apiFetch<EnrollHospitalResponse>("/hospital/create", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

// ─── Patient progress data (admin) ─────────────────────────────
export interface AdminProgressEntry {
  id: number;
  patientConditionId?: number;
  description: string | null;
  followUpStatus: string;
  scheduledDate: string;
  percentageRecovery: number | null;
  jsonField: unknown;
  createdAt: string;
}

export interface AdminPatientCondition {
  id: number;
  status: string;
  startDate: string;
  endDate: string | null;
  disease?: { id: number; name: string; type?: string } | null;
  patientProgress: AdminProgressEntry[];
}

export interface AdminPatientProfile {
  id: number;
  name: string;
  mobileNumber: string;
  dateOfBirth?: string;
  gender?: string;
  bloodGroup?: string;
  conditions: AdminPatientCondition[];
}

// Backend route: GET /admin/patient?mobile= — requires an admin token.
export async function adminGetPatientByMobile(mobile: string) {
  return apiFetch<{ success: boolean; data: AdminPatientProfile }>(
    `/admin/patient?mobile=${encodeURIComponent(mobile)}`
  );
}

// Follow-up status values mirror the FollowUpStatus enum in the backend.
export const FOLLOW_UP_STATUSES = [
  "SUCCESSFUL",
  "SCHEDULED",
  "NOT_ANSWERING",
  "FAILED",
  "SUSPEND",
] as const;

export type FollowUpStatus = (typeof FOLLOW_UP_STATUSES)[number];

// Backend route: PATCH /admin/progress/jsonfield — requires an admin token.
// followUpStatus is optional; when provided it's updated alongside jsonField.
export async function adminUpdateProgressJson(
  progressId: number,
  jsonField: unknown,
  followUpStatus?: FollowUpStatus
) {
  return apiFetch<{ success: boolean; data: AdminProgressEntry }>(
    `/admin/progress/jsonfield`,
    {
      method: "PATCH",
      body: JSON.stringify({
        progressId,
        jsonField,
        ...(followUpStatus ? { followUpStatus } : {}),
      }),
    }
  );
}

// Backend route: DELETE /admin/patient — requires an admin token.
// Permanently deletes the patient and all their conditions, progress and history.
export async function adminDeletePatient(patientId: number) {
  return apiFetch<{ success: boolean; data: { id: number; name: string } }>(
    `/admin/patient`,
    {
      method: "DELETE",
      body: JSON.stringify({ patientId }),
    }
  );
}

// Backend route: DELETE /admin/condition — requires an admin token.
// Deletes a single patient condition (its progress and medicines cascade).
export async function adminDeleteCondition(patientConditionId: number) {
  return apiFetch<{ success: boolean; data: { id: number } }>(
    `/admin/condition`,
    {
      method: "DELETE",
      body: JSON.stringify({ patientConditionId }),
    }
  );
}
