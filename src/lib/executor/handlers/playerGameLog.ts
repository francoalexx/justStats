import type { PrismaClient } from '@prisma/client';
import type { ParsedQuery } from '@/lib/parser/schema';
import type { ResultCard } from '@/types/resultCard';
import { toGameLogRow, toPlayerRef } from '../format';
import { findPlayerByName, findSeason } from '../resolve';

export async function playerGameLog(
  prisma: PrismaClient,
  parsed: ParsedQuery,
): Promise<ResultCard> {
  if (!parsed.player) return { kind: 'invalid', reason: 'missing-player' };
  const season = parsed.season ?? '2025-26';
  const [player, seasonRow] = await Promise.all([
    findPlayerByName(prisma, parsed.player),
    findSeason(prisma, season),
  ]);
  if (!player) return { kind: 'invalid', reason: 'unknown-player' };
  if (!seasonRow) return { kind: 'invalid', reason: 'unknown-season' };

  const logs = await prisma.playerGameLog.findMany({
    where: { playerId: player.id, seasonId: seasonRow.id },
    orderBy: { gameDate: 'desc' },
    include: {
      opponent: true,
      game: { select: { homeScore: true, awayScore: true } },
    },
  });

  const playerWithTeam = await prisma.player.findUnique({
    where: { id: player.id },
    include: { currentTeam: true },
  });

  return {
    kind: 'game-log',
    player: toPlayerRef(playerWithTeam ?? { ...player, currentTeam: null }),
    season,
    rows: logs.map(toGameLogRow),
  };
}
