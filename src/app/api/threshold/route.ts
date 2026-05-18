import { NextResponse } from 'next/server';
import { z } from 'zod';
import { execute } from '@/lib/executor';
import { comparatorEnum, statKeyEnum, type ParsedQuery } from '@/lib/parser/schema';

export const dynamic = 'force-dynamic';

const thresholdBodySchema = z.object({
  player: z.string().trim().min(1).max(120),
  stat: statKeyEnum.default('pts'),
  threshold: z.number().finite(),
  comparator: comparatorEnum.default('gte'),
  season: z.string().trim().min(4).max(12).default('2025-26'),
  opponent: z.string().trim().min(1).max(120).optional(),
});

export async function POST(request: Request) {
  const body = thresholdBodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return NextResponse.json(
      { error: 'invalid-request', issues: body.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const parsed: ParsedQuery = {
    intent: 'player_threshold',
    player: body.data.player,
    stat: body.data.stat,
    threshold: body.data.threshold,
    comparator: body.data.comparator,
    season: body.data.season,
    ...(body.data.opponent ? { opponent: body.data.opponent } : {}),
  };

  const card = await execute(parsed);
  return NextResponse.json({ parsed, card });
}
