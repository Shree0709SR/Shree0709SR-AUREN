import { NextResponse } from 'next/server';
import { ZodError } from 'zod';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export const errors = {
  unauthorized: () => new ApiError(401, 'UNAUTHORIZED', 'You must be signed in to continue.'),
  forbidden: (message = 'You do not have permission to perform this action.') =>
    new ApiError(403, 'FORBIDDEN', message),
  notFound: (resource = 'Resource') => new ApiError(404, 'NOT_FOUND', `${resource} not found.`),
  badRequest: (message: string, details?: unknown) => new ApiError(400, 'BAD_REQUEST', message, details),
  conflict: (message: string) => new ApiError(409, 'CONFLICT', message),
  tooMany: (message = 'Too many requests. Please try again shortly.') =>
    new ApiError(429, 'RATE_LIMITED', message),
};

export function ok<T>(data: T, meta?: Record<string, unknown>, status = 200) {
  return NextResponse.json({ success: true, data, ...(meta ? { meta } : {}) }, { status });
}

export function fail(status: number, code: string, message: string, details?: unknown) {
  return NextResponse.json(
    { success: false, error: { code, message, ...(details ? { details } : {}) } },
    { status },
  );
}

/** Wrap a route handler so all failures produce the same JSON envelope. */
export async function handleRoute<T>(handler: () => Promise<T>): Promise<T | NextResponse> {
  try {
    return await handler();
  } catch (error) {
    if (error instanceof ApiError) {
      return fail(error.status, error.code, error.message, error.details);
    }
    if (error instanceof ZodError) {
      return fail(400, 'VALIDATION_ERROR', 'Please check the submitted fields.', error.issues);
    }
    if (
      error &&
      typeof error === 'object' &&
      'code' in error &&
      error.code === 11000 &&
      'name' in error &&
      error.name === 'MongoServerError'
    ) {
      return fail(409, 'DUPLICATE', 'A record with those unique details already exists.');
    }
    if (error && typeof error === 'object' && 'name' in error && error.name === 'ValidationError') {
      const validation = error as { errors?: Record<string, { message: string }> };
      const details = Object.fromEntries(
        Object.entries(validation.errors ?? {}).map(([key, value]) => [key, value.message]),
      );
      return fail(400, 'VALIDATION_ERROR', 'Please check the submitted fields.', details);
    }
    console.error('[API ERROR]', error);
    return fail(500, 'INTERNAL_ERROR', 'Something went wrong. Please try again.');
  }
}

export function parsePagination(searchParams: URLSearchParams, defaultLimit = 12) {
  const page = Math.max(1, Number(searchParams.get('page') ?? '1') || 1);
  const rawLimit = Number(searchParams.get('limit') ?? String(defaultLimit)) || defaultLimit;
  const limit = Math.min(100, Math.max(1, rawLimit));
  return { page, limit, skip: (page - 1) * limit };
}
