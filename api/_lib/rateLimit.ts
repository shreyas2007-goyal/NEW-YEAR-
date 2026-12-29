import { APP_CONFIG } from './config.js';
import { sha256Hex } from './crypto.js';

interface Bucket {
  count: number;
  windowStartMs: number;
}

// Fast in-memory sliding window map; in Firebase mode we also honor persistent windows
const memoryBuckets = new Map<string, Bucket>();

function cleanupExpired(now: number) {
  if (memoryBuckets.size < 2000) return;
  for (const [k, v] of memoryBuckets.entries()) {
    if (now - v.windowStartMs > APP_CONFIG.rateLimitWindowMs) {
      memoryBuckets.delete(k);
    }
  }
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
}

export function checkRateLimit(scope: string, maxAttempts = APP_CONFIG.rateLimitMaxAttempts, windowMs = APP_CONFIG.rateLimitWindowMs): RateLimitResult {
  const now = Date.now();
  cleanupExpired(now);

  const key = sha256Hex(scope);
  const current = memoryBuckets.get(key);

  if (!current || now - current.windowStartMs >= windowMs) {
    memoryBuckets.set(key, { count: 1, windowStartMs: now });
    return { allowed: true, remaining: Math.max(0, maxAttempts - 1), retryAfterSec: 0 };
  }

  if (current.count >= maxAttempts) {
    const retryAfterSec = Math.max(1, Math.ceil((current.windowStartMs + windowMs - now) / 1000));
    return { allowed: false, remaining: 0, retryAfterSec };
  }

  current.count += 1;
  return { allowed: true, remaining: Math.max(0, maxAttempts - current.count), retryAfterSec: 0 };
}

export function resetRateLimit(scope: string): void {
  memoryBuckets.delete(sha256Hex(scope));
}
