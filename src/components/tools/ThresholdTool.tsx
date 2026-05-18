'use client';

import { useEffect, useState } from 'react';
import { ResultCardRenderer } from '@/components/cards/ResultCardRenderer';
import type { Comparator, StatKey } from '@/lib/parser/schema';
import type { ResultCard } from '@/types/resultCard';

interface ThresholdToolProps {
  initialPlayer?: string;
}

interface ThresholdResponse {
  card: ResultCard;
}

const stats: Array<{ key: StatKey; label: string }> = [
  { key: 'pts', label: 'PTS' },
  { key: 'reb', label: 'REB' },
  { key: 'ast', label: 'AST' },
  { key: 'pra', label: 'PRA' },
  { key: 'fg3m', label: '3PM' },
  { key: 'blk', label: 'BLK' },
  { key: 'stl', label: 'STL' },
];

const comparators: Array<{ key: Comparator; label: string }> = [
  { key: 'gte', label: 'At least' },
  { key: 'gt', label: 'Over' },
  { key: 'lte', label: 'At most' },
  { key: 'lt', label: 'Under' },
];

export function ThresholdTool({ initialPlayer = '' }: ThresholdToolProps) {
  const [player, setPlayer] = useState(initialPlayer);
  const [stat, setStat] = useState<StatKey>('pts');
  const [threshold, setThreshold] = useState('25.5');
  const [comparator, setComparator] = useState<Comparator>('gte');
  const [season, setSeason] = useState('2025-26');
  const [opponent, setOpponent] = useState('');
  const [card, setCard] = useState<ResultCard | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setPlayer(initialPlayer);
  }, [initialPlayer]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const n = Number(threshold);
    if (!player.trim() || Number.isNaN(n)) return;

    setLoading(true);
    setError(null);
    setCard(null);
    try {
      const response = await fetch('/api/threshold', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          player: player.trim(),
          stat,
          threshold: n,
          comparator,
          season,
          ...(opponent.trim() ? { opponent: opponent.trim() } : {}),
        }),
      });
      if (!response.ok) throw new Error(`Threshold failed (${response.status})`);
      const data = (await response.json()) as ThresholdResponse;
      setCard(data.card);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
      <form
        onSubmit={submit}
        className="h-fit rounded-md border border-neutral-800 bg-neutral-950 p-5"
      >
        <h1 className="text-2xl font-bold tracking-normal text-neutral-50">Threshold Tool</h1>

        <label className="mt-5 block text-sm font-medium text-neutral-300">
          Player
          <input
            value={player}
            onChange={(event) => setPlayer(event.target.value)}
            placeholder="Luka Doncic"
            className="mt-2 h-11 w-full rounded border border-neutral-800 bg-neutral-900 px-3 text-neutral-100 outline-none focus:border-league-accent"
          />
        </label>

        <div className="mt-5">
          <p className="text-sm font-medium text-neutral-300">Stat</p>
          <div className="mt-2 grid grid-cols-4 gap-2">
            {stats.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setStat(item.key)}
                className={`h-10 rounded border text-sm font-semibold ${
                  stat === item.key
                    ? 'border-league-accent bg-league-accent text-white'
                    : 'border-neutral-800 bg-neutral-900 text-neutral-300 hover:border-neutral-700'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-[1fr_110px] gap-3">
          <label className="block text-sm font-medium text-neutral-300">
            Comparator
            <select
              value={comparator}
              onChange={(event) => setComparator(event.target.value as Comparator)}
              className="mt-2 h-11 w-full rounded border border-neutral-800 bg-neutral-900 px-3 text-neutral-100 outline-none focus:border-league-accent"
            >
              {comparators.map((item) => (
                <option key={item.key} value={item.key}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-medium text-neutral-300">
            Line
            <input
              value={threshold}
              onChange={(event) => setThreshold(event.target.value)}
              type="number"
              step="0.5"
              className="mt-2 h-11 w-full rounded border border-neutral-800 bg-neutral-900 px-3 text-neutral-100 outline-none focus:border-league-accent"
            />
          </label>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <label className="block text-sm font-medium text-neutral-300">
            Season
            <input
              value={season}
              onChange={(event) => setSeason(event.target.value)}
              className="mt-2 h-11 w-full rounded border border-neutral-800 bg-neutral-900 px-3 text-neutral-100 outline-none focus:border-league-accent"
            />
          </label>
          <label className="block text-sm font-medium text-neutral-300">
            Opponent
            <input
              value={opponent}
              onChange={(event) => setOpponent(event.target.value)}
              placeholder="Warriors"
              className="mt-2 h-11 w-full rounded border border-neutral-800 bg-neutral-900 px-3 text-neutral-100 outline-none focus:border-league-accent"
            />
          </label>
        </div>

        <button
          type="submit"
          disabled={loading || !player.trim()}
          className="mt-6 h-11 w-full rounded bg-league-accent text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-neutral-800 disabled:text-neutral-500"
        >
          Run Threshold
        </button>
      </form>

      <div>
        {loading && (
          <div className="h-64 animate-pulse rounded-md border border-neutral-800 bg-neutral-900" />
        )}
        {error && (
          <section className="rounded-md border border-red-950 bg-red-950/30 p-5">
            <p className="text-sm font-medium text-red-100">{error}</p>
          </section>
        )}
        {!loading && !error && card && <ResultCardRenderer card={card} />}
        {!loading && !error && !card && (
          <section className="rounded-md border border-neutral-800 bg-neutral-950 p-5">
            <p className="text-sm text-neutral-500">
              Enter a player and line to calculate season hit rates.
            </p>
          </section>
        )}
      </div>
    </div>
  );
}
