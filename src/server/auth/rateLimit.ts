import { ApiError } from '@/server/http';

interface Bucket {
  count: number;
  resetAt: number;
}

// Process-local limiter. For multi-instance deployments, replace this Map with a
// shared store (Redis or a MongoDB counter); callers do not need to change.
const buckets = new Map<string, Bucket>();

export function rateLimit(key: string, limit: number, windowMs: number): void {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }
  bucket.count += 1;
  if (bucket.count > limit) {
    throw new ApiError(429, 'RATE_LIMITED', 'Too many requests. Please try again shortly.');
  }
}

export function clearRateLimits(): void {
  buckets.clear();
}
