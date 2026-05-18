'use client';

import { useEffect, useState } from 'react';

interface TeamProfile {
  id: string;
  name: string;
  city: string;
  abbreviation: string;
  conference: string | null;
  division: string | null;
  logoUrl: string | null;
  slug: string;
}

interface Standing {
  wins: number;
  losses: number;
  pct: number;
  gb: number | null;
  confRank: number | null;
  divRank: number | null;
  last10: string | null;
  streak: string | null;
  season: { year: string; seasonType: string };
}

interface RosterPlayer {
  id: string;
  fullName: string;
  slug: string;
  position: string | null;
  headshotUrl: string | null;
}

interface TeamProfileResponse {
  team: TeamProfile;
  standing: Standing | null;
  roster: RosterPlayer[];
}

interface TeamProfileClientProps {
  league: string;
  slug: string;
}

export function TeamProfileClient({ league, slug }: TeamProfileClientProps) {
  const [data, setData] = useState<TeamProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    fetch(`/api/team/${league}/${slug}`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error(`Team not found (${response.status})`);
        return (await response.json()) as TeamProfileResponse;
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
        <p className="text-sm font-medium text-neutral-100">{error ?? 'Team not found'}</p>
      </section>
    );
  }

  const { team, standing, roster } = data;
  const recordTotal = standing ? standing.wins + standing.losses : 0;
  const teamName = team.name.toLowerCase().startsWith(team.city.toLowerCase())
    ? team.name
    : `${team.city} ${team.name}`;

  return (
    <div className="space-y-6">
      <section className="rounded-md border border-neutral-800 bg-neutral-950 p-5">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded border border-neutral-800 bg-neutral-900 text-xl font-semibold text-neutral-400">
              {team.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={team.logoUrl} alt="" className="h-full w-full object-contain p-2" />
              ) : (
                team.abbreviation
              )}
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-3xl font-bold tracking-normal text-neutral-50">
                {teamName}
              </h1>
              <p className="mt-1 text-sm text-neutral-500">
                {[team.conference, team.division, team.abbreviation].filter(Boolean).join(' / ')}
              </p>
            </div>
          </div>
          {standing && (
            <div className="sm:text-right">
              <p className="text-xs uppercase tracking-normal text-neutral-500">
                {standing.season.year}
              </p>
              <p className="text-4xl font-bold text-neutral-50">
                {standing.wins}-{standing.losses}
              </p>
            </div>
          )}
        </div>
      </section>

      {standing && (
        <section className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {[
            ['Win %', `${Math.round(standing.pct * 100)}%`],
            ['Games', recordTotal.toString()],
            ['Conf Rank', standing.confRank?.toString() ?? '-'],
            ['Last 10', standing.last10 ?? '-'],
            ['Streak', standing.streak ?? '-'],
          ].map(([label, value]) => (
            <div key={label} className="rounded-md border border-neutral-800 bg-neutral-950 p-4">
              <p className="text-xs uppercase tracking-normal text-neutral-500">{label}</p>
              <p className="mt-1 text-2xl font-bold text-neutral-50">{value}</p>
            </div>
          ))}
        </section>
      )}

      <section className="rounded-md border border-neutral-800 bg-neutral-950 p-5">
        <h2 className="text-sm font-semibold text-neutral-100">Roster</h2>
        <div className="mt-4 overflow-hidden rounded border border-neutral-800">
          <table className="w-full table-fixed text-sm">
            <thead className="bg-neutral-900 text-xs uppercase tracking-normal text-neutral-500">
              <tr>
                <th className="px-3 py-2 text-left">Player</th>
                <th className="w-24 px-3 py-2 text-left">Pos</th>
              </tr>
            </thead>
            <tbody>
              {roster.map((player) => (
                <tr key={player.id} className="border-t border-neutral-800">
                  <td className="truncate px-3 py-3">
                    <a
                      href={`/player/${league}/${player.slug}`}
                      className="text-neutral-100 hover:text-league-accent"
                    >
                      {player.fullName}
                    </a>
                  </td>
                  <td className="px-3 py-3 text-neutral-400">{player.position ?? '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
