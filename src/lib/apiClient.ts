export interface ApiErrorInfo {
  code: string;
  message: string;
  details?: unknown;
}

export class ApiClientError extends Error {
  constructor(
    public readonly status: number,
    public readonly info: ApiErrorInfo,
  ) {
    super(info.message);
    this.name = 'ApiClientError';
  }
}

export interface ApiResult<T> {
  data: T;
  meta?: Record<string, unknown>;
}

type Envelope<T> =
  | { success: true; data: T; meta?: Record<string, unknown> }
  | { success: false; error: ApiErrorInfo };

export async function apiFetch<T>(url: string, init: RequestInit = {}): Promise<ApiResult<T>> {
  const headers = new Headers(init.headers);
  if (typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const response = await fetch(url, {
    ...init,
    headers,
    credentials: 'same-origin',
    cache: 'no-store',
  });

  if (response.status === 204) return { data: undefined as T };

  const text = await response.text();
  let payload: Envelope<T> | null = null;
  if (text) {
    try {
      payload = JSON.parse(text) as Envelope<T>;
    } catch {
      throw new ApiClientError(response.status, {
        code: 'INVALID_RESPONSE',
        message: 'The server returned an unreadable response.',
      });
    }
  }

  if (!response.ok || !payload || payload.success === false) {
    const info = payload && payload.success === false
      ? payload.error
      : { code: 'REQUEST_FAILED', message: `Request failed (${response.status}).` };
    throw new ApiClientError(response.status, info);
  }

  return { data: payload.data, meta: payload.meta };
}

export function jsonBody(body: unknown): string {
  return JSON.stringify(body);
}

export async function apiPost<T>(url: string, body?: unknown): Promise<ApiResult<T>> {
  return apiFetch<T>(url, { method: 'POST', body: body === undefined ? undefined : jsonBody(body) });
}

export async function apiPatch<T>(url: string, body?: unknown): Promise<ApiResult<T>> {
  return apiFetch<T>(url, { method: 'PATCH', body: body === undefined ? undefined : jsonBody(body) });
}

export async function apiDelete<T>(url: string, body?: unknown): Promise<ApiResult<T>> {
  return apiFetch<T>(url, { method: 'DELETE', body: body === undefined ? undefined : jsonBody(body) });
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiClientError) return error.info.message;
  if (error instanceof Error) return error.message;
  return 'Something went wrong. Please try again.';
}
