import type { PrismaClient } from '@prisma/client';
import type { ParsedQuery } from '@/lib/parser/schema';
import type { ResultCard } from '@/types/resultCard';
import { toGameLogRow, toPlayerRef } from '../format';
import { findPlayerByName } from '../resolve';

export async function playerLastN(prisma: PrismaClient, parsed: ParsedQuery): Promise<ResultCard> {
  if (!parsed.player) return { kind: 'invalid', reason: 'missing-player' };
  const n = parsed.window?.type === 'last_n_games' ? parsed.window.n : 5;

  const player = await findPlayerByName(prisma, parsed.player);
  if (!player) return { kind: 'invalid', reason: 'unknown-player' };

  const logs = await prisma.playerGameLog.findMany({
    where: { playerId: player.id },
    orderBy: { gameDate: 'desc' },
    take: n,
    include: {
      opponent: true,
      game: { select: { homeScore: true, awayScore: true } },
    },
  });
  if (logs.length === 0) return { kind: 'invalid', reason: 'no-game-data' };

  const playerWithTeam = await prisma.player.findUnique({
    where: { id: player.id },
    include: { currentTeam: true },
  });

  return {
    kind: 'game-log',
    player: toPlayerRef(playerWithTeam ?? { ...player, currentTeam: null }),
    season: `last-${logs.length}`,
    rows: logs.map(toGameLogRow),
  };
}
