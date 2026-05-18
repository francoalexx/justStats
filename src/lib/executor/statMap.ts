import type { Comparator, StatKey } from '@/lib/parser/schema';

export interface StatBearingRow {
  pts?: number | null;
  reb?: number | null;
  ast?: number | null;
  stl?: number | null;
  blk?: number | null;
  tov?: number | null;
  fgm?: number | null;
  fg3m?: number | null;
  ftm?: number | null;
  min?: number | null;
}

const NUM = (v: unknown): number => (typeof v === 'number' ? v : Number(v ?? 0));

export function getStatValue(row: StatBearingRow, stat: StatKey): number {
  if (stat === 'pra') return NUM(row.pts) + NUM(row.reb) + NUM(row.ast);
  if (stat === 'pr') return NUM(row.pts) + NUM(row.reb);
  if (stat === 'pa') return NUM(row.pts) + NUM(row.ast);
  return NUM(row[stat as keyof StatBearingRow]);
}

export function passesThreshold(value: number, threshold: number, cmp: Comparator): boolean {
  switch (cmp) {
    case 'gte':
      return value >= threshold;
    case 'lte':
      return value <= threshold;
    case 'gt':
      return value > threshold;
    case 'lt':
      return value < threshold;
    case 'eq':
      return value === threshold;
  }
}

export const STAT_LABEL: Record<StatKey, string> = {
  pts: 'Points',
  reb: 'Rebounds',
  ast: 'Assists',
  stl: 'Steals',
  blk: 'Blocks',
  tov: 'Turnovers',
  fg3m: '3-Pointers Made',
  fgm: 'Field Goals Made',
  ftm: 'Free Throws Made',
  min: 'Minutes',
  pra: 'Pts + Reb + Ast',
  pr: 'Pts + Reb',
  pa: 'Pts + Ast',
};

export const STAT_AVG_FIELD: Partial<
  Record<StatKey, 'ppg' | 'rpg' | 'apg' | 'spg' | 'bpg' | 'topg' | 'mpg'>
> = {
  pts: 'ppg',
  reb: 'rpg',
  ast: 'apg',
  stl: 'spg',
  blk: 'bpg',
  tov: 'topg',
  min: 'mpg',
};
