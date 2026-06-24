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
