'use client';

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { GameLogRow } from '@/types/resultCard';

interface PlayerStatLineChartProps {
  rows: GameLogRow[];
  stat: 'pts' | 'reb' | 'ast';
}

const labels = {
  pts: 'Points',
  reb: 'Rebounds',
  ast: 'Assists',
};

export function PlayerStatLineChart({ rows, stat }: PlayerStatLineChartProps) {
  const data = rows
    .slice()
    .reverse()
    .map((row) => ({
      date: row.date.slice(5),
      opponent: row.opponent.abbreviation,
      value: row[stat],
    }));

  if (data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-md border border-neutral-800 bg-neutral-950 text-sm text-neutral-500">
        No game log data
      </div>
    );
  }

  return (
    <div className="h-64 rounded-md border border-neutral-800 bg-neutral-950 p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-neutral-100">Last 10 {labels[stat]}</h2>
        <span className="text-xs uppercase tracking-normal text-neutral-500">NBA</span>
      </div>
      <ResponsiveContainer width="100%" height={200} minWidth={0}>
        <LineChart data={data} margin={{ left: -16, right: 8, top: 8, bottom: 0 }}>
          <CartesianGrid stroke="#262626" vertical={false} />
          <XAxis
            dataKey="date"
            tick={{ fill: '#a3a3a3', fontSize: 12 }}
            tickLine={false}
            axisLine={{ stroke: '#404040' }}
          />
          <YAxis
            tick={{ fill: '#a3a3a3', fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            width={36}
          />
          <Tooltip
            cursor={{ stroke: '#737373' }}
            contentStyle={{
              background: '#0a0a0a',
              border: '1px solid #262626',
              borderRadius: 6,
              color: '#f5f5f5',
            }}
            labelFormatter={(label, payload) => {
              const item = payload?.[0]?.payload as { opponent?: string } | undefined;
              return `${label}${item?.opponent ? ` vs ${item.opponent}` : ''}`;
            }}
            formatter={(value) => [value, labels[stat]]}
          />
          <Line
            type="monotone"
            dataKey="value"
            stroke="#c8102e"
            strokeWidth={2}
            dot={{ r: 3, strokeWidth: 0, fill: '#f5f5f5' }}
            activeDot={{ r: 5, fill: '#c8102e' }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
