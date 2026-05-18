import { describe, expect, it, vi } from 'vitest';
import type { ResultCard } from '@/types/resultCard';

const execute = vi.fn();

vi.mock('@/lib/executor', () => ({ execute }));

describe('/api/threshold', () => {
  it('rejects malformed threshold requests', async () => {
    const { POST } = await import('@/app/api/threshold/route');

    const response = await POST(
      new Request('http://localhost/api/threshold', {
        method: 'POST',
        body: JSON.stringify({ player: 'Nikola Jokic' }),
      }),
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ error: 'invalid-request' });
  });

  it('builds a player_threshold query and executes it', async () => {
    const { POST } = await import('@/app/api/threshold/route');
    const card: ResultCard = {
      kind: 'threshold',
      player: { id: 'p1', fullName: 'Nikola Jokic', slug: 'nikola-jokic' },
      stat: 'ast',
      threshold: 9.5,
      comparator: 'gte',
      season: '2025-26',
      overall: { games: 20, hits: 12, rate: 0.6, avg: 10.1 },
      splits: {
        l5: { games: 5, hits: 4, rate: 0.8, avg: 11 },
        l10: { games: 10, hits: 7, rate: 0.7, avg: 10.4 },
        l20: { games: 20, hits: 12, rate: 0.6, avg: 10.1 },
        home: { games: 10, hits: 6, rate: 0.6, avg: 10.2 },
        away: { games: 10, hits: 6, rate: 0.6, avg: 10 },
      },
    };
    execute.mockResolvedValue(card);

    const response = await POST(
      new Request('http://localhost/api/threshold', {
        method: 'POST',
        body: JSON.stringify({
          player: 'Nikola Jokic',
          stat: 'ast',
          threshold: 9.5,
          opponent: 'Lakers',
        }),
      }),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      parsed: {
        intent: 'player_threshold',
        player: 'Nikola Jokic',
        stat: 'ast',
        threshold: 9.5,
        comparator: 'gte',
        season: '2025-26',
        opponent: 'Lakers',
      },
      card,
    });
    expect(execute).toHaveBeenCalledWith({
      intent: 'player_threshold',
      player: 'Nikola Jokic',
      stat: 'ast',
      threshold: 9.5,
      comparator: 'gte',
      season: '2025-26',
      opponent: 'Lakers',
    });
  });
});
