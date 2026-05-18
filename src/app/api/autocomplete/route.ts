import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';

export const dynamic = 'force-dynamic';

const MAX_QUERY_LENGTH = 80;

function cleanQuery(value: string | null): string {
  return (value ?? '').trim().slice(0, MAX_QUERY_LENGTH);
}

function teamLabel(team: { city: string; name: string }) {
  return team.name.toLowerCase().startsWith(team.city.toLowerCase())
    ? team.name
    : `${team.city} ${team.name}`;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = cleanQuery(searchParams.get('q'));
  if (q.length < 2) {
    return NextResponse.json({ suggestions: [] });
  }

  const [players, teams] = await Promise.all([
    prisma.player.findMany({
      where: {
        active: true,
        league: { code: 'NBA' },
        fullName: { contains: q, mode: 'insensitive' },
      },
      select: {
        fullName: true,
        slug: true,
        headshotUrl: true,
        currentTeam: { select: { abbreviation: true } },
      },
      orderBy: [{ fullName: 'asc' }],
      take: 6,
    }),
    prisma.team.findMany({
      where: {
        league: { code: 'NBA' },
        OR: [
          { name: { contains: q, mode: 'insensitive' } },
          { city: { contains: q, mode: 'insensitive' } },
          { abbreviation: { equals: q, mode: 'insensitive' } },
        ],
      },
      select: {
        name: true,
        city: true,
        abbreviation: true,
        slug: true,
        logoUrl: true,
      },
      orderBy: [{ city: 'asc' }, { name: 'asc' }],
      take: 4,
    }),
  ]);

  return NextResponse.json({
    suggestions: [
      ...players.map((player) => ({
        type: 'player' as const,
        label: player.fullName,
        slug: player.slug,
        league: 'nba',
        imageUrl: player.headshotUrl,
        detail: player.currentTeam?.abbreviation ?? null,
      })),
      ...teams.map((team) => ({
        type: 'team' as const,
        label: teamLabel(team),
        slug: team.slug,
        league: 'nba',
        imageUrl: team.logoUrl,
        detail: team.abbreviation,
      })),
    ].slice(0, 8),
  });
}
