import AhoCorasick from 'modern-ahocorasick';
import { normalize, PLAYER_ALIASES, TEAM_ALIASES } from './normalize';

export interface DictionaryEntry {
  term: string; // matched token (lowercase, normalized)
  type: 'player' | 'team' | 'stat';
  canonical: string; // canonical form (player full name, team full name, stat key)
  aliasOf?: string; // present when term is an alias
}

export interface PlayerSeed {
  fullName: string;
  slug: string;
}

export interface TeamSeed {
  name: string;
  city: string;
  abbreviation: string;
  slug: string;
}

const STAT_KEYWORDS: Record<string, string> = {
  points: 'pts',
  pts: 'pts',
  scoring: 'pts',
  rebounds: 'reb',
  reb: 'reb',
  rebs: 'reb',
  boards: 'reb',
  assists: 'ast',
  ast: 'ast',
  asts: 'ast',
  dimes: 'ast',
  steals: 'stl',
  stl: 'stl',
  stls: 'stl',
  blocks: 'blk',
  blk: 'blk',
  blks: 'blk',
  turnovers: 'tov',
  turnover: 'tov',
  tov: 'tov',
  threes: 'fg3m',
  '3s': 'fg3m',
  '3-pointers': 'fg3m',
  '3 pointers': 'fg3m',
  '3pt': 'fg3m',
  '3pm': 'fg3m',
  threepointers: 'fg3m',
  'three pointers': 'fg3m',
  minutes: 'min',
  min: 'min',
  mpg: 'min',
  ppg: 'pts',
  rpg: 'reb',
  apg: 'ast',
  spg: 'stl',
  bpg: 'blk',
};

export interface Dictionary {
  ac: AhoCorasick;
  entries: Map<string, DictionaryEntry>; // term → entry
  canonicalPlayers: string[];
  canonicalTeams: string[];
}

export function buildDictionary({
  players,
  teams,
}: {
  players: PlayerSeed[];
  teams: TeamSeed[];
}): Dictionary {
  const entries = new Map<string, DictionaryEntry>();
  const canonicalPlayers: string[] = [];
  const canonicalTeams: string[] = [];

  for (const p of players) {
    const canonical = p.fullName;
    const norm = normalize(canonical);
    canonicalPlayers.push(canonical);
    if (!entries.has(norm)) {
      entries.set(norm, { term: norm, type: 'player', canonical });
    }
    // last-name only when unambiguous (skipping de-dupe check for simplicity;
    // can be refined later by counting collisions)
    const last = norm.split(' ').slice(-1)[0];
    if (last && last.length >= 4 && !entries.has(last)) {
      entries.set(last, { term: last, type: 'player', canonical, aliasOf: norm });
    }
  }

  for (const t of teams) {
    const fullName = `${t.city} ${t.name}`.trim();
    const canonical = fullName;
    canonicalTeams.push(canonical);
    const fullNorm = normalize(fullName);
    const nameNorm = normalize(t.name);
    const cityNorm = normalize(t.city);
    const abbrevNorm = normalize(t.abbreviation);
    for (const term of [fullNorm, nameNorm, cityNorm, abbrevNorm]) {
      if (term && !entries.has(term)) {
        entries.set(term, { term, type: 'team', canonical });
      }
    }
  }

  for (const [alias, canonicalNorm] of Object.entries(PLAYER_ALIASES)) {
    if (entries.has(alias)) continue;
    const target = entries.get(canonicalNorm);
    const canonical = target?.canonical ?? canonicalNorm;
    entries.set(alias, { term: alias, type: 'player', canonical, aliasOf: canonicalNorm });
  }
  for (const [alias, canonicalNorm] of Object.entries(TEAM_ALIASES)) {
    if (entries.has(alias)) continue;
    const target = entries.get(canonicalNorm);
    const canonical = target?.canonical ?? canonicalNorm;
    entries.set(alias, { term: alias, type: 'team', canonical, aliasOf: canonicalNorm });
  }

  for (const [keyword, statKey] of Object.entries(STAT_KEYWORDS)) {
    entries.set(keyword, { term: keyword, type: 'stat', canonical: statKey });
  }

  const ac = new AhoCorasick(Array.from(entries.keys()));
  return { ac, entries, canonicalPlayers, canonicalTeams };
}

export const STAT_KEYWORD_MAP = STAT_KEYWORDS;
