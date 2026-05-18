import type { PrismaClient } from '@prisma/client';
import type { ParsedQuery, StatKey } from '@/lib/parser/schema';
import type { ResultCard } from '@/types/resultCard';
import { toPlayerRef } from '../format';
import { findPlayerByName, findSeason } from '../resolve';
import { STAT_AVG_FIELD, STAT_LABEL } from '../statMap';

export async function playerSeasonStats(
  prisma: PrismaClient,
  parsed: ParsedQuery,
): Promise<ResultCard> {
  if (!parsed.player) return { kind: 'invalid', reason: 'missing-player' };
  const season = parsed.season ?? '2025-26';
  const stat: StatKey = parsed.stat ?? 'pts';

  const [player, seasonRow] = await Promise.all([
    findPlayerByName(prisma, parsed.player),
    findSeason(prisma, season),
  ]);
  if (!player) return { kind: 'invalid', reason: 'unknown-player' };
  if (!seasonRow) return { kind: 'invalid', reason: 'unknown-season' };

  const avg = await prisma.playerSeasonAverage.findUnique({
    where: { playerId_seasonId: { playerId: player.id, seasonId: seasonRow.id } },
    include: { player: { include: { currentTeam: true } } },
  });
  if (!avg) return { kind: 'invalid', reason: 'no-season-data' };

  const field = STAT_AVG_FIELD[stat];
  const value = field ? Number(avg[field] ?? 0) : 0;

  return {
    kind: 'stat-line',
    player: toPlayerRef(avg.player),
    season,
    stat,
    value,
    label: `${STAT_LABEL[stat]} per game (${season})`,
    extras: {
      gp: avg.gp,
      ppg: avg.ppg,
      rpg: avg.rpg,
      apg: avg.apg,
      spg: avg.spg,
      bpg: avg.bpg,
      fgPct: avg.fgPct,
      fg3Pct: avg.fg3Pct,
      ftPct: avg.ftPct,
    },
  };
}
