'use client';

import { useEffect, useState } from 'react';
import { PlayerStatLineChart } from '@/components/charts/PlayerStatLineChart';
import type { GameLogRow, TeamRef } from '@/types/resultCard';

interface PlayerProfile {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  slug: string;
  position: string | null;
  heightInches: number | null;
  weightLbs: number | null;
  birthDate: string | null;
  college: string | null;
  draftYear: number | null;
  draftPick: number | null;
  active: boolean;
  headshotUrl: string | null;
  currentTeam: TeamRef | null;
}

interface SeasonAverage {
  gp: number;
  mpg: number;
  ppg: number;
  rpg: number;
  apg: number;
  spg: number;
  bpg: number;
  topg: number;
  fgPct: number | null;
  fg3Pct: number | null;
  ftPct: number | null;
  tsPct: number | null;
  season: { year: string; seasonType: string };
}

interface PlayerProfileResponse {
  player: PlayerProfile;
  currentSeasonAverage: SeasonAverage | null;
  lastTenGameLogs: GameLogRow[];
}

interface PlayerProfileClientProps {
  league: string;
  slug: string;
}

function fmt(value: number | null | undefined, digits = 1) {
  if (value == null) return '-';
  return Number.isInteger(value) ? value.toString() : value.toFixed(digits);
}

function percent(value: number | null) {
  return value == null ? '-' : `${(value * 100).toFixed(1)}%`;
}

function height(value: number | null) {
  if (!value) return '-';
  return `${Math.floor(value / 12)}'${value % 12}"`;
}

export function PlayerProfileClient({ league, slug }: PlayerProfileClientProps) {
  const [data, setData] = useState<PlayerProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    fetch(`/api/player/${league}/${slug}`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error(`Player not found (${response.status})`);
        return (await response.json()) as PlayerProfileResponse;
      })
      .then(setData)
      .catch((err) => {
        if ((err as Error).name !== 'AbortError') setError((err as Error).message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [league, slug]);

  if (loading) {
    return (
      <div className="h-72 animate-pulse rounded-md border border-neutral-800 bg-neutral-900" />
    );
  }

  if (error || !data) {
    return (
      <section className="rounded-md border border-neutral-800 bg-neutral-950 p-5">
        <p className="text-sm font-medium text-neutral-100">{error ?? 'Player not found'}</p>
      </section>
    );
  }

  const { player, currentSeasonAverage, lastTenGameLogs } = data;
  const stats = currentSeasonAverage
    ? [
        ['PPG', fmt(currentSeasonAverage.ppg)],
        ['RPG', fmt(currentSeasonAverage.rpg)],
        ['APG', fmt(currentSeasonAverage.apg)],
        ['SPG', fmt(currentSeasonAverage.spg)],
        ['BPG', fmt(currentSeasonAverage.bpg)],
        ['GP', currentSeasonAverage.gp.toString()],
      ]
    : [];

  return (
    <div className="space-y-6">
      <section className="rounded-md border border-neutral-800 bg-neutral-950 p-5">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded border border-neutral-800 bg-neutral-900 text-xl font-semibold text-neutral-400">
              {player.headshotUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={player.headshotUrl} alt="" className="h-full w-full object-contain" />
              ) : (
                player.fullName
                  .split(' ')
                  .map((part) => part[0])
                  .join('')
                  .slice(0, 2)
              )}
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-3xl font-bold tracking-normal text-neutral-50">
                {player.fullName}
              </h1>
              <p className="mt-1 text-sm text-neutral-500">
                {[
                  player.position,
                  player.currentTeam?.abbreviation,
                  player.active ? 'Active' : null,
                ]
                  .filter(Boolean)
                  .join(' / ')}
              </p>
            </div>
          </div>
          <a
            href={`/tools/threshold?player=${encodeURIComponent(player.fullName)}`}
            className="rounded bg-league-accent px-4 py-2 text-center text-sm font-semibold text-white transition hover:bg-red-700"
          >
            Threshold
          </a>
        </div>
      </section>

      {stats.length > 0 && (
        <section className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {stats.map(([label, value]) => (
            <div key={label} className="rounded-md border border-neutral-800 bg-neutral-950 p-4">
              <p className="text-xs uppercase tracking-normal text-neutral-500">{label}</p>
              <p className="mt-1 text-2xl font-bold text-neutral-50">{value}</p>
            </div>
          ))}
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <PlayerStatLineChart rows={lastTenGameLogs} stat="pts" />
        <section className="rounded-md border border-neutral-800 bg-neutral-950 p-5">
          <h2 className="text-sm font-semibold text-neutral-100">Profile</h2>
          <dl className="mt-4 space-y-3 text-sm">
            {[
              ['Height', height(player.heightInches)],
              ['Weight', player.weightLbs ? `${player.weightLbs} lbs` : '-'],
              ['College', player.college ?? '-'],
              [
                'Draft',
                player.draftYear ? `${player.draftYear} / Pick ${player.draftPick ?? '-'}` : '-',
              ],
              ['FG%', percent(currentSeasonAverage?.fgPct ?? null)],
              ['3P%', percent(currentSeasonAverage?.fg3Pct ?? null)],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4">
                <dt className="text-neutral-500">{label}</dt>
                <dd className="text-right font-medium text-neutral-100">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      <section className="rounded-md border border-neutral-800 bg-neutral-950 p-5">
        <h2 className="text-sm font-semibold text-neutral-100">Last 10 Games</h2>
        <div className="mt-4 overflow-x-auto rounded border border-neutral-800">
          <table className="w-full min-w-[720px] table-fixed text-sm">
            <thead className="bg-neutral-900 text-xs uppercase tracking-normal text-neutral-500">
              <tr>
                {['Date', 'Opp', 'PTS', 'REB', 'AST', 'STL', 'BLK', 'FG', '3P'].map((col) => (
                  <th key={col} className="px-3 py-2 text-left">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {lastTenGameLogs.map((row) => (
                <tr key={`${row.date}:${row.opponent.id}`} className="border-t border-neutral-800">
                  <td className="px-3 py-3 text-neutral-400">{row.date}</td>
                  <td className="px-3 py-3 text-neutral-100">{row.opponent.abbreviation}</td>
                  <td className="px-3 py-3 font-semibold text-neutral-50">{row.pts}</td>
                  <td className="px-3 py-3 text-neutral-300">{row.reb}</td>
                  <td className="px-3 py-3 text-neutral-300">{row.ast}</td>
                  <td className="px-3 py-3 text-neutral-300">{row.stl}</td>
                  <td className="px-3 py-3 text-neutral-300">{row.blk}</td>
                  <td className="px-3 py-3 text-neutral-300">{row.fg}</td>
                  <td className="px-3 py-3 text-neutral-300">{row.fg3}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
