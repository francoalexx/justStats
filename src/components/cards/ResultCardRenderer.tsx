import type { ResultCard, SplitRow } from '@/types/resultCard';

interface ResultCardRendererProps {
  card: ResultCard;
}

const statLabel: Record<string, string> = {
  pts: 'PTS',
  reb: 'REB',
  ast: 'AST',
  stl: 'STL',
  blk: 'BLK',
  tov: 'TOV',
  fg3m: '3PM',
  fgm: 'FGM',
  ftm: 'FTM',
  min: 'MIN',
  pra: 'PRA',
  pr: 'PR',
  pa: 'PA',
};

function fmt(value: number) {
  return Number.isInteger(value) ? value.toString() : value.toFixed(1);
}

function pct(value: number) {
  return `${Math.round(value * 100)}%`;
}

function teamName(team: { city: string; name: string }) {
  return team.name.toLowerCase().startsWith(team.city.toLowerCase())
    ? team.name
    : `${team.city} ${team.name}`;
}

function PlayerIdentity({
  player,
}: {
  player: { fullName: string; teamAbbrev?: string; headshotUrl?: string | null };
}) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded border border-neutral-800 bg-neutral-900 text-sm font-semibold text-neutral-400">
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
        <p className="truncate text-lg font-semibold text-neutral-100">{player.fullName}</p>
        {player.teamAbbrev && (
          <p className="text-xs uppercase tracking-normal text-neutral-500">{player.teamAbbrev}</p>
        )}
      </div>
    </div>
  );
}

function Split({ label, row }: { label: string; row: SplitRow }) {
  return (
    <div className="rounded border border-neutral-800 bg-neutral-950 p-3">
      <p className="text-xs uppercase tracking-normal text-neutral-500">{label}</p>
      <p className="mt-1 text-lg font-semibold text-neutral-100">{pct(row.rate)}</p>
      <p className="mt-1 text-xs text-neutral-500">
        {row.hits}/{row.games} hits, {fmt(row.avg)} avg
      </p>
    </div>
  );
}

export function ResultCardRenderer({ card }: ResultCardRendererProps) {
  if (card.kind === 'invalid') {
    return (
      <section className="rounded-md border border-neutral-800 bg-neutral-950 p-5">
        <p className="text-sm font-medium text-neutral-100">No result</p>
        <p className="mt-1 text-sm text-neutral-500">{card.reason.replaceAll('-', ' ')}</p>
      </section>
    );
  }

  if (card.kind === 'stat-line') {
    const extras = card.extras ? Object.entries(card.extras).slice(0, 6) : [];
    return (
      <section className="rounded-md border border-neutral-800 bg-neutral-950 p-5">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <PlayerIdentity player={card.player} />
          <div className="sm:text-right">
            <p className="text-xs uppercase tracking-normal text-neutral-500">{card.label}</p>
            <p className="mt-1 text-5xl font-bold text-neutral-50">{fmt(card.value)}</p>
          </div>
        </div>
        {extras.length > 0 && (
          <dl className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {extras.map(([key, value]) => (
              <div key={key} className="rounded border border-neutral-800 bg-neutral-900/60 p-3">
                <dt className="text-xs uppercase tracking-normal text-neutral-500">{key}</dt>
                <dd className="mt-1 text-sm font-semibold text-neutral-100">{value ?? '-'}</dd>
              </div>
            ))}
          </dl>
        )}
      </section>
    );
  }

  if (card.kind === 'threshold') {
    return (
      <section className="rounded-md border border-neutral-800 bg-neutral-950 p-5">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <PlayerIdentity player={card.player} />
          <div className="sm:text-right">
            <p className="text-xs uppercase tracking-normal text-neutral-500">
              {statLabel[card.stat]} {card.comparator.toUpperCase()} {card.threshold}
            </p>
            <p className="mt-1 text-5xl font-bold text-neutral-50">{pct(card.overall.rate)}</p>
            <p className="mt-1 text-sm text-neutral-500">
              {card.overall.hits}/{card.overall.games} games
            </p>
          </div>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-2 lg:grid-cols-5">
          <Split label="Last 5" row={card.splits.l5} />
          <Split label="Last 10" row={card.splits.l10} />
          <Split label="Last 20" row={card.splits.l20} />
          <Split label="Home" row={card.splits.home} />
          <Split label="Away" row={card.splits.away} />
        </div>
      </section>
    );
  }

  if (card.kind === 'leader-board') {
    return (
      <section className="rounded-md border border-neutral-800 bg-neutral-950 p-5">
        <h2 className="text-lg font-semibold text-neutral-100">
          NBA {statLabel[card.stat]} leaders
        </h2>
        <div className="mt-4 overflow-hidden rounded border border-neutral-800">
          <table className="w-full table-fixed text-sm">
            <thead className="bg-neutral-900 text-xs uppercase tracking-normal text-neutral-500">
              <tr>
                <th className="w-14 px-3 py-2 text-left">Rank</th>
                <th className="px-3 py-2 text-left">Player</th>
                <th className="w-20 px-3 py-2 text-right">Value</th>
              </tr>
            </thead>
            <tbody>
              {card.rows.map((row) => (
                <tr key={`${row.rank}:${row.player.id}`} className="border-t border-neutral-800">
                  <td className="px-3 py-3 text-neutral-500">{row.rank}</td>
                  <td className="truncate px-3 py-3 text-neutral-100">{row.player.fullName}</td>
                  <td className="px-3 py-3 text-right font-semibold text-neutral-50">
                    {fmt(row.value)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    );
  }

  if (card.kind === 'game-log') {
    return (
      <section className="rounded-md border border-neutral-800 bg-neutral-950 p-5">
        <PlayerIdentity player={card.player} />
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
              {card.rows.map((row) => (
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
    );
  }

  if (card.kind === 'team-record') {
    return (
      <section className="rounded-md border border-neutral-800 bg-neutral-950 p-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-lg font-semibold text-neutral-100">{teamName(card.team)}</p>
            <p className="text-xs uppercase tracking-normal text-neutral-500">{card.season}</p>
          </div>
          <p className="text-4xl font-bold text-neutral-50">
            {card.wins}-{card.losses}
          </p>
        </div>
        <dl className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Split
            label="Win pct"
            row={{ games: card.wins + card.losses, hits: card.wins, rate: card.pct, avg: card.pct }}
          />
          <div className="rounded border border-neutral-800 bg-neutral-950 p-3">
            <dt className="text-xs uppercase tracking-normal text-neutral-500">Last 10</dt>
            <dd className="mt-1 text-lg font-semibold text-neutral-100">{card.lastTen ?? '-'}</dd>
          </div>
          <div className="rounded border border-neutral-800 bg-neutral-950 p-3">
            <dt className="text-xs uppercase tracking-normal text-neutral-500">Streak</dt>
            <dd className="mt-1 text-lg font-semibold text-neutral-100">{card.streak ?? '-'}</dd>
          </div>
          <div className="rounded border border-neutral-800 bg-neutral-950 p-3">
            <dt className="text-xs uppercase tracking-normal text-neutral-500">Conf rank</dt>
            <dd className="mt-1 text-lg font-semibold text-neutral-100">{card.confRank ?? '-'}</dd>
          </div>
        </dl>
      </section>
    );
  }

  return (
    <section className="rounded-md border border-neutral-800 bg-neutral-950 p-5">
      <p className="text-sm text-neutral-500">Unsupported result type.</p>
    </section>
  );
}
