import type { PrismaClient } from '@prisma/client';
import type { Comparator, ParsedQuery, StatKey } from '@/lib/parser/schema';
import type { ResultCard, SplitRow } from '@/types/resultCard';
import { toPlayerRef } from '../format';
import { findPlayerByName, findSeason, findTeamByName } from '../resolve';
import { getStatValue, passesThreshold, type StatBearingRow } from '../statMap';

interface LogLike extends StatBearingRow {
  homeAway: string;
  opponentId: string;
}

function summarize(logs: LogLike[], stat: StatKey, threshold: number, cmp: Comparator): SplitRow {
  if (logs.length === 0) return { games: 0, hits: 0, rate: 0, avg: 0 };
  let hits = 0;
  let total = 0;
  for (const l of logs) {
    const v = getStatValue(l, stat);
    total += v;
    if (passesThreshold(v, threshold, cmp)) hits++;
  }
  return {
    games: logs.length,
    hits,
    rate: hits / logs.length,
    avg: Math.round((total / logs.length) * 10) / 10,
  };
}

export async function playerThreshold(
  prisma: PrismaClient,
  parsed: ParsedQuery,
): Promise<ResultCard> {
  if (!parsed.player) return { kind: 'invalid', reason: 'missing-player' };
  if (parsed.threshold == null || !parsed.comparator) {
    return { kind: 'invalid', reason: 'missing-threshold' };
  }
  const stat: StatKey = parsed.stat ?? 'pts';
  const season = parsed.season ?? '2025-26';

  const [player, seasonRow, opponent] = await Promise.all([
    findPlayerByName(prisma, parsed.player),
    findSeason(prisma, season),
    parsed.opponent ? findTeamByName(prisma, parsed.opponent) : Promise.resolve(null),
  ]);
  if (!player) return { kind: 'invalid', reason: 'unknown-player' };
  if (!seasonRow) return { kind: 'invalid', reason: 'unknown-season' };

  const logs = await prisma.playerGameLog.findMany({
    where: { playerId: player.id, seasonId: seasonRow.id },
    orderBy: { gameDate: 'desc' },
  });
  if (logs.length === 0) return { kind: 'invalid', reason: 'no-season-data' };

  const overall = summarize(logs, stat, parsed.threshold, parsed.comparator);
  const l5 = summarize(logs.slice(0, 5), stat, parsed.threshold, parsed.comparator);
  const l10 = summarize(logs.slice(0, 10), stat, parsed.threshold, parsed.comparator);
  const l20 = summarize(logs.slice(0, 20), stat, parsed.threshold, parsed.comparator);
  const home = summarize(
    logs.filter((l) => l.homeAway === 'H'),
    stat,
    parsed.threshold,
    parsed.comparator,
  );
  const away = summarize(
    logs.filter((l) => l.homeAway === 'A'),
    stat,
    parsed.threshold,
    parsed.comparator,
  );
  const vsOpponent = opponent
    ? {
        ...summarize(
          logs.filter((l) => l.opponentId === opponent.id),
          stat,
          parsed.threshold,
          parsed.comparator,
        ),
        opponent: `${opponent.city} ${opponent.name}`,
      }
    : undefined;

  const playerWithTeam = await prisma.player.findUnique({
    where: { id: player.id },
    include: { currentTeam: true },
  });

  return {
    kind: 'threshold',
    player: toPlayerRef(playerWithTeam ?? { ...player, currentTeam: null }),
    stat,
    threshold: parsed.threshold,
    comparator: parsed.comparator,
    season,
    overall,
    splits: { l5, l10, l20, home, away, ...(vsOpponent ? { vsOpponent } : {}) },
  };
}
