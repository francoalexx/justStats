import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';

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

  const team = await prisma.team.findFirst({
    where: { slug: params.slug, league: { code: 'NBA' } },
    select: {
      id: true,
      name: true,
      city: true,
      abbreviation: true,
      conference: true,
      division: true,
      logoUrl: true,
      slug: true,
      standings: {
        where: { season: { year: '2025-26', league: { code: 'NBA' } } },
        select: {
          wins: true,
          losses: true,
          pct: true,
          gb: true,
          confRank: true,
          divRank: true,
          last10: true,
          streak: true,
          season: { select: { year: true, seasonType: true } },
        },
        take: 1,
      },
      players: {
        where: { active: true },
        select: {
          id: true,
          fullName: true,
          slug: true,
          position: true,
          headshotUrl: true,
        },
        orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
      },
    },
  });

  if (!team) {
    return NextResponse.json({ error: 'team-not-found' }, { status: 404 });
  }

  const { standings, players, ...profile } = team;

  return NextResponse.json({
    team: profile,
    standing: standings[0] ?? null,
    roster: players,
  });
}
