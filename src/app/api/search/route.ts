import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { z } from 'zod';
import { authOptions } from '@/lib/auth/options';
import { prisma } from '@/lib/db/prisma';
import { execute } from '@/lib/executor';
import { loadDictionary } from '@/lib/parser/loadDictionary';
import { parseWithFallback } from '@/lib/parser/parse';

export const dynamic = 'force-dynamic';

const searchBodySchema = z.object({
  query: z.string().trim().min(1).max(240),
  localOnly: z.boolean().optional(),
  save: z.boolean().default(true),
});

export async function POST(request: Request) {
  const body = searchBodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return NextResponse.json(
      { error: 'invalid-request', issues: body.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const dict = await loadDictionary();
  const parsed = await parseWithFallback(body.data.query, dict, {
    localOnly: body.data.localOnly,
  });
  const card = await execute(parsed.parsed);
  let savedSearchId: string | null = null;

  if (body.data.save && card.kind !== 'invalid') {
    const session = await getServerSession(authOptions);
    if (session?.user?.id) {
      const saved = await prisma.savedSearch.create({
        data: {
          userId: session.user.id,
          query: body.data.query,
          parsedJson: parsed.parsed,
        },
        select: { id: true },
      });
      savedSearchId = saved.id;
    }
  }

  return NextResponse.json({
    query: body.data.query,
    source: parsed.source,
    parsed: parsed.parsed,
    card,
    savedSearchId,
  });
}
