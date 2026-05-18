import type { GameLogRow, PlayerRef, TeamRef } from '@/types/resultCard';

interface PlayerLike {
  id: string;
  fullName: string;
  slug: string;
  headshotUrl: string | null;
  currentTeam?: { abbreviation: string } | null;
}

interface TeamLike {
  id: string;
  name: string;
  city: string;
  abbreviation: string;
  slug: string;
  logoUrl: string | null;
}

export function toPlayerRef(p: PlayerLike): PlayerRef {
  return {
    id: p.id,
    fullName: p.fullName,
    slug: p.slug,
    teamAbbrev: p.currentTeam?.abbreviation,
    headshotUrl: p.headshotUrl,
  };
}

export function toTeamRef(t: TeamLike): TeamRef {
  return {
    id: t.id,
    name: t.name,
    city: t.city,
    abbreviation: t.abbreviation,
    slug: t.slug,
    logoUrl: t.logoUrl,
  };
}

interface GameLogLike {
  gameDate: Date;
  homeAway: string; // "H" | "A"
  min: number | null;
  pts: number;
  reb: number;
  ast: number;
  stl: number;
  blk: number;
  tov: number;
  fgm: number;
  fga: number;
  fg3m: number;
  fg3a: number;
  ftm: number;
  fta: number;
  plusMinus: number | null;
  opponent: TeamLike;
  game?: { homeScore: number | null; awayScore: number | null } | null;
}

export function toGameLogRow(g: GameLogLike): GameLogRow {
  let result: 'W' | 'L' | null = null;
  if (g.game?.homeScore != null && g.game.awayScore != null) {
    const homeWin = g.game.homeScore > g.game.awayScore;
    const wasHome = g.homeAway === 'H';
    result = homeWin === wasHome ? 'W' : 'L';
  }
  return {
    date: g.gameDate.toISOString().slice(0, 10),
    opponent: toTeamRef(g.opponent),
    homeAway: g.homeAway === 'H' ? 'H' : 'A',
    result,
    min: g.min,
    pts: g.pts,
    reb: g.reb,
    ast: g.ast,
    stl: g.stl,
    blk: g.blk,
    tov: g.tov,
    fg: `${g.fgm}-${g.fga}`,
    fg3: `${g.fg3m}-${g.fg3a}`,
    ft: `${g.ftm}-${g.fta}`,
    plusMinus: g.plusMinus,
  };
}
