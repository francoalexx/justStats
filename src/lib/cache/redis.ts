import { Redis } from '@upstash/redis';

let _client: Redis | null = null;

export function getRedis(): Redis {
  if (_client) return _client;
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) {
    throw new Error('UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN must be set');
  }
  _client = new Redis({ url, token });
  return _client;
}

export async function cacheGet<T>(key: string): Promise<T | null> {
  try {
    const v = await getRedis().get<T>(key);
    return v ?? null;
  } catch {
    return null;
  }
}

export async function cacheSet<T>(key: string, value: T, ttlSeconds: number): Promise<void> {
  try {
    await getRedis().set(key, value, { ex: ttlSeconds });
  } catch {
    // swallow — cache is best-effort
  }
}

export const TTL = {
  parsedQuery: 60 * 60 * 24 * 7, // 7 days
  liveExecutor: 60 * 60, // 1h
  historicalExecutor: 60 * 60 * 24 * 30, // 30d
  autocomplete: 60 * 60, // 1h
  dictionary: 60 * 60 * 24, // 24h
} as const;
