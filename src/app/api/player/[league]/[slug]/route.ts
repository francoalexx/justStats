import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { toGameLogRow } from '@/lib/executor/format';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: {
    league: string;
    slug: string;
  };
}

export async function GET(_request: Request, { params }: RouteContext) {
  if (params.league.toLowerCase() !== 'nba') {
    return NextResponse.json({ error: 'unsupported-league' }, { status: 404 });
  }

  const [currentSeason, player] = await Promise.all([
    prisma.season.findFirst({
      where: { year: '2025-26', league: { code: 'NBA' } },
      orderBy: { seasonType: 'asc' },
    }),
    prisma.player.findFirst({
      where: { slug: params.slug, league: { code: 'NBA' } },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        fullName: true,
        slug: true,
        position: true,
        heightInches: true,
        weightLbs: true,
        birthDate: true,
        college: true,
        draftYear: true,
        draftPick: true,
        active: true,
        headshotUrl: true,
        currentTeam: {
          select: {
            id: true,
            name: true,
            city: true,
            abbreviation: true,
            slug: true,
            logoUrl: true,
          },
        },
        seasonAvgs: {
          where: { season: { year: '2025-26', league: { code: 'NBA' } } },
          select: {
            gp: true,
            mpg: true,
            ppg: true,
            rpg: true,
            apg: true,
            spg: true,
            bpg: true,
            topg: true,
            fgPct: true,
            fg3Pct: true,
            ftPct: true,
            tsPct: true,
            season: { select: { year: true, seasonType: true } },
          },
          take: 1,
        },
      },
    }),
  ]);

  if (!player) {
    return NextResponse.json({ error: 'player-not-found' }, { status: 404 });
  }

  const recentGameLogs = currentSeason
    ? await prisma.playerGameLog.findMany({
        where: { playerId: player.id, seasonId: currentSeason.id },
        include: {
          opponent: {
            select: {
              id: true,
              name: true,
              city: true,
              abbreviation: true,
              slug: true,
              logoUrl: true,
            },
          },
          game: { select: { homeScore: true, awayScore: true } },
        },
        orderBy: { gameDate: 'desc' },
        take: 10,
      })
    : [];

  const { seasonAvgs, birthDate, ...profile } = player;

  return NextResponse.json({
    player: {
      ...profile,
      birthDate: birthDate?.toISOString().slice(0, 10) ?? null,
    },
    currentSeasonAverage: seasonAvgs[0] ?? null,
    lastTenGameLogs: recentGameLogs.map(toGameLogRow),
  });
}
