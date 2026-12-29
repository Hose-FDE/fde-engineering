export type RateLimitResult = {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
  retryAfterSec: number;
};

/**
 * 轻量内存滑动窗口限流器（适用于单节点 / 开发环境；多实例部署需替换为 Redis）。
 * 内置过期桶扫描与基于 Map 插入顺序的容量上限（LRU 淘汰），避免高基数 key 持续占用内存。
 */
export function createRateLimiter({
  limit,
  windowMs,
  maxKeys = 10_000,
  now = () => Date.now(),
}: {
  limit: number;
  windowMs: number;
  maxKeys?: number;
  now?: () => number;
}) {
  const buckets = new Map<string, number[]>();
  let lastPruneAt = now();

  function pruneExpired(current: number, cutoff: number) {
    for (const [entryKey, timestamps] of buckets) {
      const fresh = timestamps.filter((ts) => ts > cutoff);
      if (fresh.length === 0) buckets.delete(entryKey);
      else if (fresh.length !== timestamps.length) buckets.set(entryKey, fresh);
    }
    lastPruneAt = current;
  }

  function touchBucket(key: string, hits: number[]) {
    buckets.delete(key);
    buckets.set(key, hits);
    while (buckets.size > maxKeys) {
      const oldestKey = buckets.keys().next().value;
      if (oldestKey === undefined) break;
      buckets.delete(oldestKey);
    }
  }

  return {
    check(key: string): RateLimitResult {
      const current = now();
      const cutoff = current - windowMs;
      if (buckets.size >= maxKeys || current - lastPruneAt >= windowMs) {
        pruneExpired(current, cutoff);
      }

      const hits = (buckets.get(key) ?? []).filter((ts) => ts > cutoff);

      if (hits.length >= limit) {
        const oldest = hits[0] ?? current;
        const resetAt = oldest + windowMs;
        touchBucket(key, hits);
        return {
          allowed: false,
          limit,
          remaining: 0,
          resetAt,
          retryAfterSec: Math.max(1, Math.ceil((resetAt - current) / 1000)),
        };
      }

      hits.push(current);
      touchBucket(key, hits);
      return {
        allowed: true,
        limit,
        remaining: Math.max(0, limit - hits.length),
        resetAt: current + windowMs,
        retryAfterSec: 0,
      };
    },
    size() {
      return buckets.size;
    },
    reset(key?: string) {
      if (key) buckets.delete(key);
      else buckets.clear();
    },
  };
}
