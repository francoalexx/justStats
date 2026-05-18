import { describe, it, expect } from 'vitest';
import { leagueLeader } from '@/lib/executor/handlers/leagueLeader';
import type { ParsedQuery } from '@/lib/parser/schema';
import { FAKE_LAKERS, FAKE_LEBRON, FAKE_SEASON, makeMockPrisma } from './fixtures';

describe('leagueLeader handler', () => {
  it('returns ranked players sorted by stat avg', async () => {
    const prisma = makeMockPrisma();
    prisma.season.findFirst.mockResolvedValue(FAKE_SEASON as never);
    prisma.season.findMany.mockResolvedValue([FAKE_SEASON] as never);
    const seasonAvgs = [
      {
        playerId: FAKE_LEBRON.id,
        seasonId: FAKE_SEASON.id,
        teamId: FAKE_LAKERS.id,
        gp: 60,
        mpg: 36,
        ppg: 32.1,
        rpg: 8.3,
        apg: 9.1,
        spg: 1.4,
        bpg: 0.8,
        topg: 3.2,
        fgPct: 0.55,
        fg3Pct: 0.39,
        ftPct: 0.78,
        tsPct: 0.62,
        per: 28,
        extra: null,
        player: { ...FAKE_LEBRON, currentTeam: FAKE_LAKERS },
        team: FAKE_LAKERS,
      },
    ];
    prisma.playerSeasonAverage.findMany.mockResolvedValue(seasonAvgs as never);

    const parsed: ParsedQuery = {
      intent: 'league_leader',
      stat: 'pts',
      season: '2025-26',
      rank: 5,
    };
    const card = await leagueLeader(prisma, parsed);
    expect(card.kind).toBe('leader-board');
    if (card.kind !== 'leader-board') return;
    expect(card.rows).toHaveLength(1);
    expect(card.rows[0]?.rank).toBe(1);
    expect(card.rows[0]?.value).toBeCloseTo(32.1);
    expect(card.rows[0]?.player.fullName).toBe('LeBron James');
  });

  it('rejects unsupported leader stats', async () => {
    const prisma = makeMockPrisma();
    const parsed: ParsedQuery = {
      intent: 'league_leader',
      stat: 'pra',
      season: '2025-26',
    };
    const card = await leagueLeader(prisma, parsed);
    expect(card).toEqual({ kind: 'invalid', reason: 'unsupported-leader-stat' });
  });
});
