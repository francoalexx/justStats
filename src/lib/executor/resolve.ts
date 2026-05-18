import type { PrismaClient } from '@prisma/client';
import { normalize, resolvePlayerAlias, resolveTeamAlias } from '@/lib/parser/normalize';

export type Awaited<T> = T extends Promise<infer U> ? U : T;

export type ResolvedPlayer = NonNullable<Awaited<ReturnType<PrismaClient['player']['findFirst']>>>;
export type ResolvedTeam = NonNullable<Awaited<ReturnType<PrismaClient['team']['findFirst']>>>;
export type ResolvedSeason = NonNullable<Awaited<ReturnType<PrismaClient['season']['findFirst']>>>;

export async function findPlayerByName(
  prisma: PrismaClient,
  name: string,
): Promise<ResolvedPlayer | null> {
  const trimmed = resolvePlayerAlias(name) ?? name.trim();
  if (!trimmed) return null;
  // Case-insensitive exact match against fullName.
  const exact = await prisma.player.findFirst({
    where: { fullName: { equals: trimmed, mode: 'insensitive' } },
  });
  if (exact) return exact;

  const contains = await prisma.player.findFirst({
    where: { fullName: { contains: trimmed, mode: 'insensitive' } },
    orderBy: [{ active: 'desc' }, { lastName: 'asc' }],
  });
  if (contains) return contains;

  const normalized = normalize(trimmed);
  const players =
    (await prisma.player.findMany({
      where: { league: { code: 'NBA' } },
      orderBy: [{ active: 'desc' }, { lastName: 'asc' }],
    })) ?? [];
  return (
    players.find((player) => normalize(player.fullName) === normalized) ??
    players.find((player) => normalize(player.fullName).includes(normalized)) ??
    null
  );
}

export async function findTeamByName(
  prisma: PrismaClient,
  name: string,
): Promise<ResolvedTeam | null> {
  const norm = normalize(resolveTeamAlias(name) ?? name);
  if (!norm) return null;
  // Pull all NBA teams once (~30 rows) and filter in memory; avoids fragile concat SQL.
  const teams = await prisma.team.findMany({
    where: { league: { code: 'NBA' } },
  });
  return (
    teams.find(
      (t) =>
        normalize(`${t.city} ${t.name}`) === norm ||
        normalize(t.name) === norm ||
        normalize(t.city) === norm ||
        normalize(t.abbreviation) === norm,
    ) ?? null
  );
}

export async function findSeason(
  prisma: PrismaClient,
  year: string,
  seasonType?: string,
): Promise<ResolvedSeason | null> {
  if (seasonType) {
    const exact = await prisma.season.findFirst({
      where: { league: { code: 'NBA' }, year, seasonType },
    });
    if (exact) return exact;
  }
  // Prefer regular season if multiple types stored.
  const seasons = await prisma.season.findMany({
    where: { league: { code: 'NBA' }, year },
  });
  const reg = seasons.find((s) => /regular/i.test(s.seasonType));
  return reg ?? seasons[0] ?? null;
}
