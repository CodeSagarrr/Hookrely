export interface RateLimiterOptions {
  capacity: number;
  refillPerMs: number;
  ttlMs?: number; // Evict idle buckets to prevent memory leaks
  cleanupIntervalMs?: number;
}

interface Bucket {
  tokens: number;
  lastRefillMs: number;
  lastSeenMs: number;
}

export class TokenBucketLimiter {
  private readonly buckets = new Map<string, Bucket>();
  private readonly capacity: number;
  private readonly refillPerMs: number;
  private readonly ttlMs: number;
  private readonly cleanupTimer: NodeJS.Timeout;

  constructor(options: RateLimiterOptions) {
    this.capacity = options.capacity;
    this.refillPerMs = options.refillPerMs / 1000;
    this.ttlMs = options.ttlMs ?? 10 * 60 * 1000;

    const cleanupIntervalMs = options.cleanupIntervalMs ?? 60 * 1000;
    this.cleanupTimer = setInterval(() => this.prune(), cleanupIntervalMs);
    this.cleanupTimer.unref();
  }

  consume(
    key: string,
    cost = 1,
    nowMs = Date.now(),
  ): {
    allowed: boolean;
    remaining: number;
    retryAfterSec: number;
  } {
    let bucket = this.buckets.get(key);

    if (!bucket) {
      bucket = {
        tokens: this.capacity,
        lastRefillMs: nowMs,
        lastSeenMs: nowMs,
      };
      this.buckets.set(key, bucket);
    } else {
      const elapsedMs = Math.max(0, nowMs - bucket.lastRefillMs);
      bucket.tokens = Math.min(
        this.capacity,
        bucket.tokens + elapsedMs * this.refillPerMs,
      );
      bucket.lastRefillMs = nowMs;
      bucket.lastSeenMs = nowMs;
    }

    if (bucket.tokens >= cost) {
      bucket.tokens -= cost;
      return {
        allowed: true,
        remaining: Math.floor(bucket.tokens),
        retryAfterSec: 0,
      };
    }

    const deficit = cost - bucket.tokens;
    const retryAfterMs =
      this.refillPerMs > 0 ? deficit / this.refillPerMs : 1000;

    return {
      allowed: false,
      remaining: 0,
      retryAfterSec: Math.max(1, Math.ceil(retryAfterMs / 1000)),
    };
  }

  private prune(nowMs = Date.now()): void {
    for (const [key, bucket] of this.buckets) {
      if (nowMs - bucket.lastSeenMs > this.ttlMs) {
        this.buckets.delete(key);
      }
    }
  }

  destroy(): void {
    clearInterval(this.cleanupTimer);
    this.buckets.clear();
  }
}
