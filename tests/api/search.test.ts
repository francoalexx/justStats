import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ParsedQuery } from '@/lib/parser/schema';
import type { ResultCard } from '@/types/resultCard';

const loadDictionary = vi.fn();
const parseWithFallback = vi.fn();
const execute = vi.fn();
const getServerSession = vi.fn();
const savedSearchCreate = vi.fn();

vi.mock('@/lib/parser/loadDictionary', () => ({ loadDictionary }));
vi.mock('@/lib/parser/parse', () => ({ parseWithFallback }));
vi.mock('@/lib/executor', () => ({ execute }));
vi.mock('next-auth', () => ({ getServerSession }));
vi.mock('@/lib/auth/options', () => ({ authOptions: {} }));
vi.mock('@/lib/db/prisma', () => ({
  prisma: {
    savedSearch: {
      create: savedSearchCreate,
    },
  },
}));

describe('/api/search', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects invalid request bodies', async () => {
    const { POST } = await import('@/app/api/search/route');

    const response = await POST(
      new Request('http://localhost/api/search', {
        method: 'POST',
        body: JSON.stringify({ query: '' }),
      }),
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ error: 'invalid-request' });
  });

  it('parses and executes a valid natural-language query', async () => {
    const { POST } = await import('@/app/api/search/route');
    const dict = { canonicalPlayers: [], canonicalTeams: [] };
    const parsed: ParsedQuery = {
      intent: 'player_season_stats',
      player: 'LeBron James',
      stat: 'pts',
      season: '2025-26',
    };
    const card: ResultCard = {
      kind: 'stat-line',
      player: { id: 'p1', fullName: 'LeBron James', slug: 'lebron-james' },
      stat: 'pts',
      season: '2025-26',
      value: 25.4,
      label: 'Points per game',
    };

    loadDictionary.mockResolvedValue(dict);
    parseWithFallback.mockResolvedValue({ parsed, source: 'local' });
    execute.mockResolvedValue(card);

    const response = await POST(
      new Request('http://localhost/api/search', {
        method: 'POST',
        body: JSON.stringify({ query: 'LeBron ppg' }),
      }),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      query: 'LeBron ppg',
      source: 'local',
      parsed,
      card,
      savedSearchId: null,
    });
    expect(loadDictionary).toHaveBeenCalledOnce();
    expect(parseWithFallback).toHaveBeenCalledWith('LeBron ppg', dict, {
      localOnly: undefined,
    });
    expect(execute).toHaveBeenCalledWith(parsed);
    expect(savedSearchCreate).not.toHaveBeenCalled();
  });

  it('persists successful searches for authenticated users', async () => {
    const { POST } = await import('@/app/api/search/route');
    const dict = { canonicalPlayers: [], canonicalTeams: [] };
    const parsed: ParsedQuery = {
      intent: 'league_leader',
      stat: 'ast',
      season: '2025-26',
    };
    const card: ResultCard = {
      kind: 'leader-board',
      stat: 'ast',
      season: '2025-26',
      rows: [],
    };

    loadDictionary.mockResolvedValue(dict);
    parseWithFallback.mockResolvedValue({ parsed, source: 'local' });
    execute.mockResolvedValue(card);
    getServerSession.mockResolvedValue({ user: { id: 'u_123' } });
    savedSearchCreate.mockResolvedValue({ id: 'ss_123' });

    const response = await POST(
      new Request('http://localhost/api/search', {
        method: 'POST',
        body: JSON.stringify({ query: 'who leads the NBA in assists' }),
      }),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      savedSearchId: 'ss_123',
    });
    expect(savedSearchCreate).toHaveBeenCalledWith({
      data: {
        userId: 'u_123',
        query: 'who leads the NBA in assists',
        parsedJson: parsed,
      },
      select: { id: true },
    });
  });
});
