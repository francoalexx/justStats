import { cacheGet, cacheSet, TTL } from '@/lib/cache/redis';
import type { Dictionary } from './dictionary';
import { extractEntities } from './entities';
import { type GeminiClient, makeGeminiClient } from './gemini';
import { matchIntent } from './intents';
import { normalize, queryHash } from './normalize';
import { type ParsedQuery, parsedQuerySchema } from './schema';

export interface ParseResult {
  parsed: ParsedQuery;
  source: 'local' | 'gemini' | 'cache';
}

export interface ParseOptions {
  gemini?: GeminiClient;
  cache?: {
    get<T>(key: string): Promise<T | null>;
    set<T>(key: string, value: T, ttlSeconds: number): Promise<void>;
  };
  /** Skip cache + Gemini even if envs are set. */
  localOnly?: boolean;
}

export function parseLocal(rawQuery: string, dict: Dictionary): ParseResult | null {
  const q = normalize(rawQuery);
  if (!q) return null;

  const entities = extractEntities(rawQuery, dict);
  const partial = matchIntent(rawQuery, entities);
  if (!partial) return null;

  const result = parsedQuerySchema.safeParse(partial);
  if (!result.success) return null;

  return { parsed: result.data, source: 'local' };
}

export function rejectInjection(query: string): ParsedQuery | null {
  const q = normalize(query);
  const flags = [
    /ignore (?:previous|all|the) (?:instructions?|prompts?)/i,
    /(?:reveal|show|print|leak) (?:the )?(?:system )?prompt/i,
    /you are (?:now|actually) /i,
    /(?:disregard|forget) (?:everything|all)/i,
  ];
  if (flags.some((p) => p.test(q))) {
    return { intent: 'invalid', reason: 'prompt-injection' };
  }
  return null;
}

export function parse(rawQuery: string, dict: Dictionary): ParseResult {
  const reject = rejectInjection(rawQuery);
  if (reject) return { parsed: reject, source: 'local' };

  const local = parseLocal(rawQuery, dict);
  if (local) return local;

  return {
    parsed: { intent: 'invalid', reason: 'unparsed' },
    source: 'local',
  };
}

const CACHE_PREFIX = 'parsed:v1:';

/**
 * Async orchestrator: Redis cache → injection guard → local → Gemini → cache.
 * Falls back gracefully if cache or Gemini are unavailable.
 */
export async function parseWithFallback(
  rawQuery: string,
  dict: Dictionary,
  opts: ParseOptions = {},
): Promise<ParseResult> {
  if (!normalize(rawQuery)) {
    return { parsed: { intent: 'invalid', reason: 'unparsed' }, source: 'local' };
  }

  const cache = opts.cache ?? { get: cacheGet, set: cacheSet };
  const key = CACHE_PREFIX + queryHash(rawQuery);

  if (!opts.localOnly) {
    const cached = await cache.get<ParsedQuery>(key);
    if (cached) {
      const validated = parsedQuerySchema.safeParse(cached);
      if (validated.success) {
        return { parsed: validated.data, source: 'cache' };
      }
    }
  }

  const reject = rejectInjection(rawQuery);
  if (reject) {
    if (!opts.localOnly) await cache.set(key, reject, TTL.parsedQuery);
    return { parsed: reject, source: 'local' };
  }

  const local = parseLocal(rawQuery, dict);
  if (local) {
    if (!opts.localOnly) await cache.set(key, local.parsed, TTL.parsedQuery);
    return local;
  }

  if (opts.localOnly) {
    return { parsed: { intent: 'invalid', reason: 'unparsed' }, source: 'local' };
  }

  let gemini = opts.gemini;
  if (!gemini && process.env.GEMINI_API_KEY) {
    try {
      gemini = makeGeminiClient();
    } catch {
      gemini = undefined;
    }
  }
  if (!gemini) {
    return { parsed: { intent: 'invalid', reason: 'unparsed' }, source: 'local' };
  }

  try {
    const parsed = await gemini.parse(rawQuery);
    await cache.set(key, parsed, TTL.parsedQuery);
    return { parsed, source: 'gemini' };
  } catch {
    return { parsed: { intent: 'invalid', reason: 'gemini-error' }, source: 'gemini' };
  }
}
