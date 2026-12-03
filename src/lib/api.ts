// Centralized API client — session Bearer token held strictly in memory (never localStorage/sessionStorage)

let inMemoryToken: string | null = null;
let activeOrganizationId: string | null = null;

export function setAuthToken(token: string | null) {
  inMemoryToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryToken;
}

export function setActiveOrgId(orgId: string | null) {
  activeOrganizationId = orgId;
}

export function getActiveOrgId(): string | null {
  return activeOrganizationId;
}

export class ApiError extends Error {
  status: number;
  data?: unknown;
  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (inMemoryToken) {
    headers.set('Authorization', `Bearer ${inMemoryToken}`);
  }
  if (activeOrganizationId) {
    headers.set('x-organization-id', activeOrganizationId);
  }

  const res = await fetch(path, { ...options, headers });
  const text = await res.text();
  let parsed: Record<string, unknown> = {};
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = { error: text };
    }
  }
  if (!res.ok) {
    throw new ApiError(
      String(parsed.error || `Request failed with status ${res.status}`),
      res.status,
      parsed
    );
  }
  return parsed as T;
}
