import type { Comparator, StatKey } from '@/lib/parser/schema';

export interface PlayerRef {
  id: string;
  fullName: string;
  slug: string;
  teamAbbrev?: string;
  headshotUrl?: string | null;
}

export interface TeamRef {
  id: string;
  name: string;
  city: string;
  abbreviation: string;
  slug: string;
  logoUrl?: string | null;
}

export interface GameLogRow {
  date: string; // ISO date (yyyy-mm-dd)
  opponent: TeamRef;
  homeAway: 'H' | 'A';
  result?: 'W' | 'L' | null;
  min: number | null;
  pts: number;
  reb: number;
  ast: number;
  stl: number;
  blk: number;
  tov: number;
  fg: string; // "11-19"
  fg3: string;
  ft: string;
  plusMinus: number | null;
}

export interface SplitRow {
  games: number;
  hits: number;
  rate: number; // 0..1
  avg: number;
}

export interface ThresholdSplits {
  l5: SplitRow;
  l10: SplitRow;
  l20: SplitRow;
  home: SplitRow;
  away: SplitRow;
  vsOpponent?: SplitRow & { opponent: string };
}

export type ResultCard =
  | {
      kind: 'stat-line';
      player: PlayerRef;
      season?: string;
      stat: StatKey;
      value: number;
      label: string;
      extras?: Record<string, number | string | null>;
    }
  | {
      kind: 'stat-table';
      title: string;
      columns: string[];
      rows: (string | number | null)[][];
    }
  | {
      kind: 'game-log';
      player: PlayerRef;
      season: string;
      rows: GameLogRow[];
    }
  | {
      kind: 'threshold';
      player: PlayerRef;
      stat: StatKey;
      threshold: number;
      comparator: Comparator;
      season: string;
      overall: SplitRow;
      splits: ThresholdSplits;
    }
  | {
      kind: 'leader-board';
      stat: StatKey;
      season: string;
      rows: { rank: number; player: PlayerRef; value: number; team?: TeamRef }[];
    }
  | {
      kind: 'team-record';
      team: TeamRef;
      season: string;
      wins: number;
      losses: number;
      pct: number;
      gb: number | null;
      lastTen: string | null;
      streak: string | null;
      confRank: number | null;
    }
  | { kind: 'invalid'; reason: string };

export type ResultCardKind = ResultCard['kind'];
