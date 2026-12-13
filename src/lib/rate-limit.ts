/**
 * Small in-memory fixed-window rate limiter (per server process).
 * Good enough for a single-instance app; with several instances it limits per instance.
 */
type Bucket = { count: number; resetAt: number };

export type RateLimitResult = { ok: boolean; retryAfterMs: number };

export function createRateLimiter(limit: number, windowMs: number, now: () => number = Date.now) {
  const buckets = new Map<string, Bucket>();

  function sweep(t: number) {
    if (buckets.size < 5000) return;
    for (const [k, b] of buckets) if (b.resetAt <= t) buckets.delete(k);
  }

  return {
    /** Counts one attempt for `key`; ok=false once the limit is exceeded in the current window. */
    hit(key: string): RateLimitResult {
      const t = now();
      sweep(t);
      let b = buckets.get(key);
      if (!b || b.resetAt <= t) {
        b = { count: 0, resetAt: t + windowMs };
        buckets.set(key, b);
      }
      b.count++;
      return { ok: b.count <= limit, retryAfterMs: b.count <= limit ? 0 : b.resetAt - t };
    },
    /** Forget a key (e.g. after a successful login). */
    reset(key: string) {
      buckets.delete(key);
    },
  };
}

/** "5 perc múlva" style Hungarian wait text. */
export function retryText(ms: number): string {
  const min = Math.max(1, Math.ceil(ms / 60_000));
  return `${min} perc múlva`;
}
