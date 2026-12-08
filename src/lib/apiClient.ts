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

const getCache = new Map<string, { ts: number; result: ApiResult<unknown> }>();
const CACHE_TTL_MS = 15_000;

export function invalidateApiCache(prefix?: string) {
  if (!prefix) {
    getCache.clear();
    return;
  }
  for (const key of getCache.keys()) {
    if (key.startsWith(prefix)) getCache.delete(key);
  }
}

export async function apiFetch<T>(url: string, init: RequestInit = {}): Promise<ApiResult<T>> {
  const method = (init.method || 'GET').toUpperCase();
  if (method !== 'GET') {
    getCache.clear();
  } else if (typeof window !== 'undefined') {
    const cached = getCache.get(url);
    if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
      return cached.result as ApiResult<T>;
    }
  }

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

  const result = { data: payload.data, meta: payload.meta };
  if (method === 'GET' && typeof window !== 'undefined') {
    getCache.set(url, { ts: Date.now(), result });
  }
  return result;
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

export function extractErrorMessage(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (!error) return fallback;
  if (typeof error === 'string') return error.trim() || fallback;
  if (error instanceof ApiClientError) {
    return typeof error.info?.message === 'string' && error.info.message.trim()
      ? error.info.message
      : fallback;
  }
  if (error instanceof Error) {
    if (error.name === 'TypeError' && /fetch|network/i.test(error.message)) {
      return 'Network connection failed. Please check your internet and try again.';
    }
    return error.message?.trim() || fallback;
  }
  if (typeof error === 'object') {
    const obj = error as Record<string, unknown>;
    if (typeof obj.message === 'string' && obj.message.trim()) return obj.message;
    if (obj.error !== undefined) return extractErrorMessage(obj.error, fallback);
    if (typeof obj.detail === 'string' && obj.detail.trim()) return obj.detail;
  }
  return fallback;
}

export function errorMessage(error: unknown): string {
  return extractErrorMessage(error);
}
