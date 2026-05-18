import type { PrismaClient } from '@prisma/client';
import { mockDeep, type DeepMockProxy } from 'vitest-mock-extended';

export type MockPrisma = DeepMockProxy<PrismaClient>;

export function makeMockPrisma(): MockPrisma {
  return mockDeep<PrismaClient>();
}

export const memCache = () => {
  const map = new Map<string, unknown>();
  return {
    map,
    get: async <T>(key: string): Promise<T | null> => (map.has(key) ? (map.get(key) as T) : null),
    set: async <T>(key: string, value: T) => {
      map.set(key, value);
    },
  };
};

export const FAKE_LEBRON = {
  id: 'p_lebron',
  leagueId: 'l_nba',
  nbaApiId: 2544n,
  firstName: 'LeBron',
  lastName: 'James',
  fullName: 'LeBron James',
  slug: 'lebron-james-2544',
  position: 'F',
  heightInches: 81,
  weightLbs: 250,
  birthDate: new Date('1984-12-30'),
  college: null,
  draftYear: 2003,
  draftPick: 1,
  active: true,
  headshotUrl: null,
  currentTeamId: 't_lal',
};

export const FAKE_LAKERS = {
  id: 't_lal',
  leagueId: 'l_nba',
  nbaApiId: 1610612747n,
  name: 'Lakers',
  abbreviation: 'LAL',
  city: 'Los Angeles',
  conference: 'West',
  division: 'Pacific',
  logoUrl: null,
  slug: 'lakers',
};

export const FAKE_CELTICS = {
  id: 't_bos',
  leagueId: 'l_nba',
  nbaApiId: 1610612738n,
  name: 'Celtics',
  abbreviation: 'BOS',
  city: 'Boston',
  conference: 'East',
  division: 'Atlantic',
  logoUrl: null,
  slug: 'celtics',
};

export const FAKE_SEASON = {
  id: 's_2025_26',
  leagueId: 'l_nba',
  year: '2025-26',
  seasonType: 'Regular Season',
  startDate: new Date('2025-10-21'),
  endDate: new Date('2026-04-12'),
};

export function makeGameLog(
  overrides: Partial<{
    gameDate: Date;
    homeAway: 'H' | 'A';
    pts: number;
    reb: number;
    ast: number;
    stl: number;
    blk: number;
    tov: number;
    fgm: number;
    fga: number;
    fg3m: number;
    fg3a: number;
    ftm: number;
    fta: number;
    min: number;
    plusMinus: number | null;
    opponentId: string;
    opponent: typeof FAKE_LAKERS;
  }> = {},
) {
  const opp = overrides.opponent ?? FAKE_CELTICS;
  return {
    id: 'gl_' + Math.random().toString(36).slice(2),
    playerId: FAKE_LEBRON.id,
    gameId: 'g_' + Math.random().toString(36).slice(2),
    teamId: FAKE_LAKERS.id,
    opponentId: overrides.opponentId ?? opp.id,
    seasonId: FAKE_SEASON.id,
    gameDate: overrides.gameDate ?? new Date('2026-01-15'),
    homeAway: overrides.homeAway ?? 'H',
    min: overrides.min ?? 36,
    pts: overrides.pts ?? 28,
    reb: overrides.reb ?? 8,
    ast: overrides.ast ?? 7,
    stl: overrides.stl ?? 1,
    blk: overrides.blk ?? 1,
    tov: overrides.tov ?? 3,
    fgm: overrides.fgm ?? 10,
    fga: overrides.fga ?? 18,
    fgPct: 0.555,
    fg3m: overrides.fg3m ?? 2,
    fg3a: overrides.fg3a ?? 5,
    fg3Pct: 0.4,
    ftm: overrides.ftm ?? 6,
    fta: overrides.fta ?? 8,
    ftPct: 0.75,
    oreb: 1,
    dreb: 7,
    pf: 2,
    plusMinus: overrides.plusMinus ?? 5,
    extraStats: null,
    opponent: opp,
    game: { homeScore: 110, awayScore: 105 },
  };
}
