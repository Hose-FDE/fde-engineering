export type RateLimitResult = {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
  retryAfterSec: number;
};

/**
 * 轻量内存滑动窗口限流器（适用于单节点 / 开发环境；多实例部署需替换为 Redis）。
 */
export function createRateLimiter({
  limit,
  windowMs,
  now = () => Date.now(),
}: {
  limit: number;
  windowMs: number;
  now?: () => number;
}) {
  const buckets = new Map<string, number[]>();

  return {
    check(key: string): RateLimitResult {
      const current = now();
      const cutoff = current - windowMs;
      const hits = (buckets.get(key) ?? []).filter((ts) => ts > cutoff);

      if (hits.length >= limit) {
        const oldest = hits[0] ?? current;
        const resetAt = oldest + windowMs;
        buckets.set(key, hits);
        return {
          allowed: false,
          limit,
          remaining: 0,
          resetAt,
          retryAfterSec: Math.max(1, Math.ceil((resetAt - current) / 1000)),
        };
      }

      hits.push(current);
      buckets.set(key, hits);
      return {
        allowed: true,
        limit,
        remaining: Math.max(0, limit - hits.length),
        resetAt: current + windowMs,
        retryAfterSec: 0,
      };
    },
    reset(key?: string) {
      if (key) buckets.delete(key);
      else buckets.clear();
    },
  };
}
