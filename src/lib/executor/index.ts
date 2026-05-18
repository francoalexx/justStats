import { createHash } from 'node:crypto';
import type { PrismaClient } from '@prisma/client';
import { cacheGet, cacheSet, TTL } from '@/lib/cache/redis';
import type { ParsedQuery } from '@/lib/parser/schema';
import type { ResultCard } from '@/types/resultCard';
import { playerCareer } from './handlers/playerCareer';
import { playerGameLog } from './handlers/playerGameLog';
import { playerLastN } from './handlers/playerLastN';
import { playerSeasonStats } from './handlers/playerSeasonStats';
import { playerThreshold } from './handlers/playerThreshold';
import { playerVsTeam } from './handlers/playerVsTeam';
import { leagueLeader } from './handlers/leagueLeader';
import { teamRecord } from './handlers/teamRecord';

export interface ExecuteOptions {
  prisma?: PrismaClient;
  cache?: {
    get<T>(key: string): Promise<T | null>;
    set<T>(key: string, value: T, ttlSeconds: number): Promise<void>;
  };
  /** Skip Redis cache (read + write). */
  skipCache?: boolean;
}

const CURRENT_SEASON = '2025-26';
const CACHE_PREFIX = 'exec:v1:';

function canonicalize(parsed: ParsedQuery): string {
  // Stable JSON: sort keys.
  const sorted: Record<string, unknown> = {};
  for (const k of Object.keys(parsed).sort()) {
    sorted[k] = (parsed as Record<string, unknown>)[k];
  }
  return JSON.stringify(sorted);
}

function cacheKey(parsed: ParsedQuery): string {
  const hash = createHash('sha256').update(canonicalize(parsed)).digest('hex').slice(0, 24);
  return `${CACHE_PREFIX}${parsed.intent}:${hash}`;
}

function ttlFor(parsed: ParsedQuery): number {
  return parsed.season && parsed.season !== CURRENT_SEASON
    ? TTL.historicalExecutor
    : TTL.liveExecutor;
}

async function dispatch(prisma: PrismaClient, parsed: ParsedQuery): Promise<ResultCard> {
  switch (parsed.intent) {
    case 'player_season_stats':
      return playerSeasonStats(prisma, parsed);
    case 'player_career':
      return playerCareer(prisma, parsed);
    case 'player_game_log':
      return playerGameLog(prisma, parsed);
    case 'player_vs_team':
      return playerVsTeam(prisma, parsed);
    case 'player_last_n_games':
      return playerLastN(prisma, parsed);
    case 'player_threshold':
      return playerThreshold(prisma, parsed);
    case 'league_leader':
      return leagueLeader(prisma, parsed);
    case 'team_record':
      return teamRecord(prisma, parsed);
    case 'team_vs_team':
      // Reuse teamRecord which already handles head-to-head when opponent is set.
      return teamRecord(prisma, parsed);
    case 'player_on_date':
    case 'player_rank':
      return { kind: 'invalid', reason: `unsupported-intent:${parsed.intent}` };
    case 'invalid':
      return { kind: 'invalid', reason: parsed.reason ?? 'invalid' };
  }
}

export async function execute(parsed: ParsedQuery, opts: ExecuteOptions = {}): Promise<ResultCard> {
  // Lazy-import the default Prisma singleton so tests that pass `opts.prisma`
  // don't fail loading this module just because DATABASE_URL isn't set.
  const prisma = opts.prisma ?? ((await import('@/lib/db/prisma')).prisma as PrismaClient);
  const cache = opts.cache ?? { get: cacheGet, set: cacheSet };
  const useCache = !opts.skipCache && parsed.intent !== 'invalid';
  const key = useCache ? cacheKey(parsed) : '';

  if (useCache) {
    const cached = await cache.get<ResultCard>(key);
    if (cached) return cached;
  }

  const card = await dispatch(prisma, parsed);

  if (useCache && card.kind !== 'invalid') {
    await cache.set(key, card, ttlFor(parsed));
  }

  return card;
}

export { cacheKey };
