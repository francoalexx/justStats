import type { ExtractedEntities } from './entities';
import { normalize } from './normalize';
import type { Comparator, Intent, ParsedQuery, StatKey } from './schema';

interface IntentTemplate {
  intent: Intent;
  patterns: RegExp[];
  build: (q: string, ents: ExtractedEntities) => Partial<ParsedQuery> | null;
}

const COMPARATOR_RE =
  /\b(\d+(?:\.\d+)?)\s*(\+|or more|or fewer|or less|and over|and up)(?=\s|$)|\b(over|under|at least|at most|more than|less than)\s+(\d+(?:\.\d+)?)\b/i;

function parseComparator(query: string): { threshold: number; comparator: Comparator } | null {
  const m = query.match(COMPARATOR_RE);
  if (!m) return null;
  if (m[1]) {
    const tail = (m[2] ?? '').toLowerCase();
    const n = Number(m[1]);
    if (tail === 'or fewer' || tail === 'or less') return { threshold: n, comparator: 'lte' };
    return { threshold: n, comparator: 'gte' };
  }
  const word = (m[3] ?? '').toLowerCase();
  const n = Number(m[4]);
  if (word === 'over' || word === 'more than') return { threshold: n, comparator: 'gt' };
  if (word === 'under' || word === 'less than') return { threshold: n, comparator: 'lt' };
  if (word === 'at least') return { threshold: n, comparator: 'gte' };
  if (word === 'at most') return { threshold: n, comparator: 'lte' };
  return null;
}

const TEMPLATES: IntentTemplate[] = [
  // ---- player_threshold (BEFORE player_game_log etc. — most specific) ----
  {
    intent: 'player_threshold',
    patterns: [
      /\b(over|under|at least|at most|more than|less than|or more|or fewer)\b/i,
      /\b\d+\+(?=\s|$)/,
    ],
    build: (q, e) => {
      if (e.players.length === 0 || e.stats.length === 0) return null;
      const cmp = parseComparator(q);
      if (!cmp) return null;
      return {
        intent: 'player_threshold',
        player: e.players[0],
        stat: e.stats[0] as StatKey,
        threshold: cmp.threshold,
        comparator: cmp.comparator,
        season: e.seasons[0] ?? '2025-26',
        opponent: e.teams[0],
      };
    },
  },

  // ---- player_vs_team ----
  {
    intent: 'player_vs_team',
    patterns: [/\bvs\.?\b/, /\bagainst\b/, /\bv\.?\b/],
    build: (q, e) => {
      if (e.players.length === 0 || e.teams.length === 0) return null;
      return {
        intent: 'player_vs_team',
        player: e.players[0],
        opponent: e.teams[0],
        stat: (e.stats[0] as StatKey | undefined) ?? 'pts',
        season: e.seasons[0] ?? '2025-26',
      };
    },
  },

  // ---- player_last_n_games ----
  {
    intent: 'player_last_n_games',
    patterns: [/\blast\s+\d+\s+games?\b/i, /\blast\s+\d+\b/i, /\brecent\s+games?\b/i],
    build: (q, e) => {
      if (e.players.length === 0) return null;
      const m = q.match(/last\s+(\d+)/i);
      const n = m ? Number(m[1]) : 5;
      return {
        intent: 'player_last_n_games',
        player: e.players[0],
        stat: (e.stats[0] as StatKey | undefined) ?? 'pts',
        window: { type: 'last_n_games', n },
      };
    },
  },

  // ---- player_game_log ----
  {
    intent: 'player_game_log',
    patterns: [/\bgame log\b/i, /\bevery game\b/i, /\bgame[- ]by[- ]game\b/i],
    build: (q, e) => {
      if (e.players.length === 0) return null;
      return {
        intent: 'player_game_log',
        player: e.players[0],
        season: e.seasons[0] ?? '2025-26',
      };
    },
  },

  // ---- player_on_date ----
  {
    intent: 'player_on_date',
    patterns: [
      /\bon\s+\d{1,2}[\/\-]\d{1,2}(?:[\/\-]\d{2,4})?\b/i,
      /\bon\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i,
    ],
    build: (q, e) => {
      if (e.players.length === 0) return null;
      const m = q.match(/on\s+([\w\s\/\-]+?)(?:\s|$)/i);
      return {
        intent: 'player_on_date',
        player: e.players[0],
        // date parsing deferred to executor (Date.parse fallback)
        ...(m ? { season: '2025-26' } : {}),
      };
    },
  },

  // ---- player_career ----
  {
    intent: 'player_career',
    patterns: [/\bcareer\b/i, /\ball[- ]time\b/i, /\bever\b/i, /\bin his career\b/i],
    build: (q, e) => {
      if (e.players.length === 0) return null;
      return {
        intent: 'player_career',
        player: e.players[0],
        stat: (e.stats[0] as StatKey | undefined) ?? 'pts',
        window: { type: 'career' },
      };
    },
  },

  // ---- league_leader ----
  {
    intent: 'league_leader',
    patterns: [
      /\bwho leads\b/i,
      /\blead(?:er|ers|ing)\b/i,
      /\btop\s+\d+\b/i,
      /\bhighest\b/i,
      /\bbest\b.*\b(in|at)\b/i,
    ],
    build: (q, e) => {
      const m = q.match(/top\s+(\d+)/i);
      return {
        intent: 'league_leader',
        stat: (e.stats[0] as StatKey | undefined) ?? 'pts',
        season: e.seasons[0] ?? '2025-26',
        rank: m ? Number(m[1]) : 10,
      };
    },
  },

  // ---- player_rank (e.g. "tallest player", "youngest player") ----
  {
    intent: 'player_rank',
    patterns: [/\btallest\b/i, /\byoungest\b/i, /\boldest\b/i, /\brookie of the year\b/i],
    build: () => ({ intent: 'player_rank' }),
  },

  // ---- team_record ----
  {
    intent: 'team_record',
    patterns: [/\brecord\b/i, /\bstandings?\b/i, /\bwins?\s+(?:and|&)\s+losses?\b/i],
    build: (q, e) => {
      if (e.teams.length === 0) return null;
      return {
        intent: 'team_record',
        team: e.teams[0],
        season: e.seasons[0] ?? '2025-26',
        opponent: e.teams[1],
      };
    },
  },

  // ---- team_vs_team ----
  {
    intent: 'team_vs_team',
    patterns: [/\bvs\.?\b/, /\bagainst\b/],
    build: (q, e) => {
      if (e.teams.length < 2) return null;
      return {
        intent: 'team_vs_team',
        team: e.teams[0],
        opponent: e.teams[1],
        season: e.seasons[0] ?? '2025-26',
      };
    },
  },

  // ---- player_season_stats (catch-all when player + stat present) ----
  {
    intent: 'player_season_stats',
    patterns: [/.*/], // matches anything
    build: (q, e) => {
      if (e.players.length === 0) return null;
      return {
        intent: 'player_season_stats',
        player: e.players[0],
        stat: (e.stats[0] as StatKey | undefined) ?? 'pts',
        season: e.seasons[0] ?? '2025-26',
        window: { type: 'season' },
      };
    },
  },
];

export function matchIntent(
  rawQuery: string,
  entities: ExtractedEntities,
): Partial<ParsedQuery> | null {
  const q = normalize(rawQuery);
  for (const tmpl of TEMPLATES) {
    if (tmpl.patterns.some((p) => p.test(q))) {
      const built = tmpl.build(q, entities);
      if (built) return built;
    }
  }
  return null;
}

export { TEMPLATES };
