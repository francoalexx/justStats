import type { PrismaClient } from '@prisma/client';
import type { ParsedQuery, StatKey } from '@/lib/parser/schema';
import type { ResultCard } from '@/types/resultCard';
import { toPlayerRef, toTeamRef } from '../format';
import { findSeason } from '../resolve';
const SORTABLE: Partial<Record<StatKey, 'ppg' | 'rpg' | 'apg' | 'spg' | 'bpg'>> = {
  pts: 'ppg',
  reb: 'rpg',
  ast: 'apg',
  stl: 'spg',
  blk: 'bpg',
};

export async function leagueLeader(prisma: PrismaClient, parsed: ParsedQuery): Promise<ResultCard> {
  const stat: StatKey = parsed.stat ?? 'pts';
  const season = parsed.season ?? '2025-26';
  const limit = parsed.rank ?? 10;
  const sortField = SORTABLE[stat];
  if (!sortField) return { kind: 'invalid', reason: 'unsupported-leader-stat' };

  const seasonRow = await findSeason(prisma, season);
  if (!seasonRow) return { kind: 'invalid', reason: 'unknown-season' };

  const rows = await prisma.playerSeasonAverage.findMany({
    where: { seasonId: seasonRow.id, gp: { gte: 10 } },
    orderBy: { [sortField]: 'desc' },
    take: limit,
    include: {
      player: { include: { currentTeam: true } },
      team: true,
    },
  });

  return {
    kind: 'leader-board',
    stat,
    season,
    rows: rows.map((r, i) => ({
      rank: i + 1,
      player: toPlayerRef(r.player),
      value: Number(r[sortField] ?? 0),
      team: r.team ? toTeamRef(r.team) : undefined,
    })),
  };
}
