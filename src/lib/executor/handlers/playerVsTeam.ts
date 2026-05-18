import type { PrismaClient } from '@prisma/client';
import type { ParsedQuery, StatKey } from '@/lib/parser/schema';
import type { ResultCard } from '@/types/resultCard';
import { toPlayerRef } from '../format';
import { findPlayerByName, findTeamByName } from '../resolve';
import { getStatValue, STAT_LABEL } from '../statMap';

export async function playerVsTeam(prisma: PrismaClient, parsed: ParsedQuery): Promise<ResultCard> {
  if (!parsed.player) return { kind: 'invalid', reason: 'missing-player' };
  if (!parsed.opponent) return { kind: 'invalid', reason: 'missing-opponent' };
  const stat: StatKey = parsed.stat ?? 'pts';

  const [player, opponent] = await Promise.all([
    findPlayerByName(prisma, parsed.player),
    findTeamByName(prisma, parsed.opponent),
  ]);
  if (!player) return { kind: 'invalid', reason: 'unknown-player' };
  if (!opponent) return { kind: 'invalid', reason: 'unknown-team' };

  const logs = await prisma.playerGameLog.findMany({
    where: { playerId: player.id, opponentId: opponent.id },
    orderBy: { gameDate: 'desc' },
  });

  if (logs.length === 0) {
    return { kind: 'invalid', reason: 'no-matchup-data' };
  }

  const total = logs.reduce((sum, l) => sum + getStatValue(l, stat), 0);
  const avg = total / logs.length;

  const playerWithTeam = await prisma.player.findUnique({
    where: { id: player.id },
    include: { currentTeam: true },
  });

  return {
    kind: 'stat-line',
    player: toPlayerRef(playerWithTeam ?? { ...player, currentTeam: null }),
    stat,
    value: Math.round(avg * 10) / 10,
    label: `${STAT_LABEL[stat]} per game vs ${opponent.city} ${opponent.name} (career)`,
    extras: { gp: logs.length, total },
  };
}
