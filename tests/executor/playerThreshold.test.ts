import { describe, it, expect } from 'vitest';
import { playerThreshold } from '@/lib/executor/handlers/playerThreshold';
import type { ParsedQuery } from '@/lib/parser/schema';
import {
  FAKE_CELTICS,
  FAKE_LAKERS,
  FAKE_LEBRON,
  FAKE_SEASON,
  makeGameLog,
  makeMockPrisma,
} from './fixtures';

const baseParsed: ParsedQuery = {
  intent: 'player_threshold',
  player: 'LeBron James',
  stat: 'pts',
  threshold: 25,
  comparator: 'gte',
  season: '2025-26',
};

describe('playerThreshold handler', () => {
  it('computes hit rate, L5/L10/L20, home/away splits', async () => {
    const prisma = makeMockPrisma();

    // 12 games: 7 with pts >= 25, 5 below; alternate home/away
    const games = Array.from({ length: 12 }).map((_, i) =>
      makeGameLog({
        gameDate: new Date(2026, 0, 20 - i),
        pts: i < 7 ? 28 + i : 10 + i, // first 7 hit (>=25), last 5 miss (10..14)
        homeAway: i % 2 === 0 ? 'H' : 'A',
      }),
    );

    prisma.player.findFirst.mockResolvedValue(FAKE_LEBRON as never);
    prisma.season.findFirst.mockResolvedValue(FAKE_SEASON as never);
    prisma.season.findMany.mockResolvedValue([FAKE_SEASON] as never);
    prisma.team.findMany.mockResolvedValue([FAKE_LAKERS, FAKE_CELTICS] as never);
    prisma.playerGameLog.findMany.mockResolvedValue(games as never);
    prisma.player.findUnique.mockResolvedValue({
      ...FAKE_LEBRON,
      currentTeam: FAKE_LAKERS,
    } as never);

    const card = await playerThreshold(prisma, baseParsed);
    expect(card.kind).toBe('threshold');
    if (card.kind !== 'threshold') return;
    expect(card.overall.games).toBe(12);
    expect(card.overall.hits).toBe(7);
    expect(card.overall.rate).toBeCloseTo(7 / 12);
    expect(card.splits.l5.games).toBe(5);
    expect(card.splits.l10.games).toBe(10);
    expect(card.splits.l20.games).toBe(12);
    expect(card.splits.home.games + card.splits.away.games).toBe(12);
    expect(card.player.fullName).toBe('LeBron James');
    expect(card.threshold).toBe(25);
    expect(card.comparator).toBe('gte');
  });

  it('returns invalid when player is missing', async () => {
    const prisma = makeMockPrisma();
    const card = await playerThreshold(prisma, { ...baseParsed, player: undefined });
    expect(card).toEqual({ kind: 'invalid', reason: 'missing-player' });
  });

  it('returns invalid when player not found in DB', async () => {
    const prisma = makeMockPrisma();
    prisma.player.findFirst.mockResolvedValue(null as never);
    prisma.season.findFirst.mockResolvedValue(FAKE_SEASON as never);
    prisma.season.findMany.mockResolvedValue([FAKE_SEASON] as never);
    const card = await playerThreshold(prisma, baseParsed);
    expect(card).toEqual({ kind: 'invalid', reason: 'unknown-player' });
  });

  it('includes vsOpponent split when opponent provided', async () => {
    const prisma = makeMockPrisma();
    const games = [
      makeGameLog({ pts: 30, opponent: FAKE_CELTICS, opponentId: FAKE_CELTICS.id }),
      makeGameLog({ pts: 22, opponent: FAKE_CELTICS, opponentId: FAKE_CELTICS.id }),
      makeGameLog({ pts: 35, opponent: FAKE_LAKERS, opponentId: FAKE_LAKERS.id }),
    ];
    prisma.player.findFirst.mockResolvedValue(FAKE_LEBRON as never);
    prisma.season.findFirst.mockResolvedValue(FAKE_SEASON as never);
    prisma.season.findMany.mockResolvedValue([FAKE_SEASON] as never);
    prisma.team.findMany.mockResolvedValue([FAKE_LAKERS, FAKE_CELTICS] as never);
    prisma.playerGameLog.findMany.mockResolvedValue(games as never);
    prisma.player.findUnique.mockResolvedValue({
      ...FAKE_LEBRON,
      currentTeam: FAKE_LAKERS,
    } as never);

    const card = await playerThreshold(prisma, {
      ...baseParsed,
      opponent: 'Boston Celtics',
    });
    expect(card.kind).toBe('threshold');
    if (card.kind !== 'threshold') return;
    expect(card.splits.vsOpponent).toBeDefined();
    expect(card.splits.vsOpponent?.games).toBe(2);
    expect(card.splits.vsOpponent?.hits).toBe(1);
    expect(card.splits.vsOpponent?.opponent).toContain('Celtics');
  });
});
