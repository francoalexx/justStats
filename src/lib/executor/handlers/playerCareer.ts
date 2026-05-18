import type { PrismaClient } from '@prisma/client';
import type { ParsedQuery, StatKey } from '@/lib/parser/schema';
import type { ResultCard } from '@/types/resultCard';
import { toPlayerRef } from '../format';
import { findPlayerByName } from '../resolve';
import { STAT_LABEL } from '../statMap';

const TOTAL_FIELD: Partial<
  Record<StatKey, 'ptsTotal' | 'rebTotal' | 'astTotal' | 'stlTotal' | 'blkTotal' | 'fg3mTotal'>
> = {
  pts: 'ptsTotal',
  reb: 'rebTotal',
  ast: 'astTotal',
  stl: 'stlTotal',
  blk: 'blkTotal',
  fg3m: 'fg3mTotal',
};

export async function playerCareer(prisma: PrismaClient, parsed: ParsedQuery): Promise<ResultCard> {
  if (!parsed.player) return { kind: 'invalid', reason: 'missing-player' };
  const stat: StatKey = parsed.stat ?? 'pts';

  const player = await findPlayerByName(prisma, parsed.player);
  if (!player) return { kind: 'invalid', reason: 'unknown-player' };

  const career = await prisma.playerCareerStats.findUnique({
    where: { playerId: player.id },
    include: { player: { include: { currentTeam: true } } },
  });
  if (!career) return { kind: 'invalid', reason: 'no-career-data' };

  const field = TOTAL_FIELD[stat];
  const value = field ? Number(career[field] ?? 0) : 0;

  return {
    kind: 'stat-line',
    player: toPlayerRef(career.player),
    stat,
    value,
    label: `Career ${STAT_LABEL[stat]}`,
    extras: {
      gp: career.gp,
      ptsTotal: career.ptsTotal,
      rebTotal: career.rebTotal,
      astTotal: career.astTotal,
      stlTotal: career.stlTotal,
      blkTotal: career.blkTotal,
      fg3mTotal: career.fg3mTotal,
    },
  };
}
