import type { PrismaClient } from '@prisma/client';
import type { ParsedQuery } from '@/lib/parser/schema';
import type { ResultCard } from '@/types/resultCard';
import { toTeamRef } from '../format';
import { findSeason, findTeamByName } from '../resolve';

export async function teamRecord(prisma: PrismaClient, parsed: ParsedQuery): Promise<ResultCard> {
  if (!parsed.team) return { kind: 'invalid', reason: 'missing-team' };
  const season = parsed.season ?? '2025-26';

  const [team, seasonRow] = await Promise.all([
    findTeamByName(prisma, parsed.team),
    findSeason(prisma, season),
  ]);
  if (!team) return { kind: 'invalid', reason: 'unknown-team' };
  if (!seasonRow) return { kind: 'invalid', reason: 'unknown-season' };

  // If an opponent was specified, derive head-to-head record from team game logs.
  if (parsed.opponent) {
    const opp = await findTeamByName(prisma, parsed.opponent);
    if (!opp) return { kind: 'invalid', reason: 'unknown-opponent' };
    const logs = await prisma.teamGameLog.findMany({
      where: { teamId: team.id, opponentId: opp.id, seasonId: seasonRow.id },
    });
    if (logs.length === 0) return { kind: 'invalid', reason: 'no-matchup-data' };
    const wins = logs.filter((l) => l.won).length;
    const losses = logs.length - wins;
    return {
      kind: 'team-record',
      team: toTeamRef(team),
      season,
      wins,
      losses,
      pct: wins / logs.length,
      gb: null,
      lastTen: null,
      streak: null,
      confRank: null,
    };
  }

  const standing = await prisma.standing.findUnique({
    where: { seasonId_teamId: { seasonId: seasonRow.id, teamId: team.id } },
  });
  if (!standing) return { kind: 'invalid', reason: 'no-standing' };

  return {
    kind: 'team-record',
    team: toTeamRef(team),
    season,
    wins: standing.wins,
    losses: standing.losses,
    pct: standing.pct,
    gb: standing.gb,
    lastTen: standing.last10,
    streak: standing.streak,
    confRank: standing.confRank,
  };
}
