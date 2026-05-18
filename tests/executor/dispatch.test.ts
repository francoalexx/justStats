import { describe, it, expect } from 'vitest';
import { execute } from '@/lib/executor';
import type { ParsedQuery } from '@/lib/parser/schema';
import {
  FAKE_LAKERS,
  FAKE_LEBRON,
  FAKE_SEASON,
  makeGameLog,
  makeMockPrisma,
  memCache,
} from './fixtures';

describe('execute dispatcher', () => {
  it('returns invalid card directly without hitting prisma', async () => {
    const prisma = makeMockPrisma();
    const cache = memCache();
    const card = await execute({ intent: 'invalid', reason: 'unparsed' } as ParsedQuery, {
      prisma,
      cache,
    });
    expect(card).toEqual({ kind: 'invalid', reason: 'unparsed' });
    expect(cache.map.size).toBe(0);
  });

  it('caches successful results and serves cache hits', async () => {
    const prisma = makeMockPrisma();
    const cache = memCache();
    const games = [makeGameLog({ pts: 30 }), makeGameLog({ pts: 26 })];

    prisma.player.findFirst.mockResolvedValue(FAKE_LEBRON as never);
    prisma.season.findFirst.mockResolvedValue(FAKE_SEASON as never);
    prisma.season.findMany.mockResolvedValue([FAKE_SEASON] as never);
    prisma.team.findMany.mockResolvedValue([FAKE_LAKERS] as never);
    prisma.playerGameLog.findMany.mockResolvedValue(games as never);
    prisma.player.findUnique.mockResolvedValue({
      ...FAKE_LEBRON,
      currentTeam: FAKE_LAKERS,
    } as never);

    const parsed: ParsedQuery = {
      intent: 'player_threshold',
      player: 'LeBron James',
      stat: 'pts',
      threshold: 25,
      comparator: 'gte',
      season: '2025-26',
    };

    const first = await execute(parsed, { prisma, cache });
    expect(first.kind).toBe('threshold');
    expect(cache.map.size).toBe(1);

    // Second call: clear prisma mocks so we know it came from cache.
    prisma.player.findFirst.mockReset();
    const second = await execute(parsed, { prisma, cache });
    expect(second).toEqual(first);
    expect(prisma.player.findFirst).not.toHaveBeenCalled();
  });

  it('skips cache when skipCache=true', async () => {
    const prisma = makeMockPrisma();
    const cache = memCache();
    prisma.player.findFirst.mockResolvedValue(null as never);
    prisma.season.findFirst.mockResolvedValue(FAKE_SEASON as never);
    prisma.season.findMany.mockResolvedValue([FAKE_SEASON] as never);

    const parsed: ParsedQuery = {
      intent: 'player_season_stats',
      player: 'Nobody',
      stat: 'pts',
      season: '2025-26',
    };
    const card = await execute(parsed, { prisma, cache, skipCache: true });
    expect(card.kind).toBe('invalid');
    expect(cache.map.size).toBe(0);
  });
});
