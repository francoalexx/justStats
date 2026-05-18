import { prisma } from '@/lib/db/prisma';
import { buildDictionary, type Dictionary } from './dictionary';

let _cached: { dict: Dictionary; expiresAt: number } | null = null;
const TTL_MS = 5 * 60 * 1000;

export async function loadDictionary(): Promise<Dictionary> {
  if (_cached && Date.now() < _cached.expiresAt) return _cached.dict;

  const [players, teams] = await Promise.all([
    prisma.player.findMany({
      where: { active: true, league: { code: 'NBA' } },
      select: { fullName: true, slug: true },
    }),
    prisma.team.findMany({
      where: { league: { code: 'NBA' } },
      select: { name: true, city: true, abbreviation: true, slug: true },
    }),
  ]);

  const dict = buildDictionary({ players, teams });
  _cached = { dict, expiresAt: Date.now() + TTL_MS };
  return dict;
}
