import Fuse from 'fuse.js';
import type { Dictionary, DictionaryEntry } from './dictionary';
import { normalize } from './normalize';

export interface ExtractedEntities {
  players: string[]; // canonical full names, ordered by first appearance
  teams: string[];
  stats: string[]; // canonical stat keys
  numbers: number[]; // numeric tokens (thresholds, n-games, etc.)
  seasons: string[]; // "2025-26"
}

const SEASON_RE = /\b(20\d{2})[-/](\d{2})\b/g;
const NUMBER_RE = /\b\d{1,3}(?:\.\d+)?\b/g;

function dedupe<T>(arr: T[]): T[] {
  return Array.from(new Set(arr));
}

interface AcMatch {
  start: number;
  end: number;
  term: string;
}

function ahoCorasickMatches(dict: Dictionary, normalizedQuery: string): AcMatch[] {
  // modern-ahocorasick: search returns [endIndex, [matches]] or similar — adapt:
  const raw = (dict.ac as unknown as { search(s: string): unknown[] }).search(normalizedQuery);
  const matches: AcMatch[] = [];
  for (const r of raw) {
    if (Array.isArray(r) && r.length >= 2) {
      const [endIdx, found] = r as [number, string[] | string];
      const terms = Array.isArray(found) ? found : [found];
      for (const term of terms) {
        const start = endIdx - term.length + 1;
        // ensure word-ish boundaries (preceded/followed by space or string edge)
        const before = start === 0 ? ' ' : normalizedQuery[start - 1];
        const after = endIdx + 1 >= normalizedQuery.length ? ' ' : normalizedQuery[endIdx + 1];
        if (/\s/.test(before ?? ' ') && /\s/.test(after ?? ' ')) {
          matches.push({ start, end: endIdx, term });
        }
      }
    }
  }
  // Prefer longest non-overlapping matches
  matches.sort((a, b) => b.term.length - a.term.length);
  const taken: Array<[number, number]> = [];
  const winners: AcMatch[] = [];
  for (const m of matches) {
    const overlap = taken.some(([s, e]) => !(m.end < s || m.start > e));
    if (!overlap) {
      winners.push(m);
      taken.push([m.start, m.end]);
    }
  }
  // Re-sort by start for stable downstream ordering
  winners.sort((a, b) => a.start - b.start);
  return winners;
}

export function extractEntities(rawQuery: string, dict: Dictionary): ExtractedEntities {
  const q = normalize(rawQuery);
  const matches = ahoCorasickMatches(dict, q);

  const players: string[] = [];
  const teams: string[] = [];
  const stats: string[] = [];
  for (const m of matches) {
    const entry = dict.entries.get(m.term);
    if (!entry) continue;
    if (entry.type === 'player') players.push(entry.canonical);
    else if (entry.type === 'team') teams.push(entry.canonical);
    else if (entry.type === 'stat') stats.push(entry.canonical);
  }

  const numbers: number[] = [];
  for (const m of q.matchAll(NUMBER_RE)) {
    const n = Number(m[0]);
    if (!Number.isNaN(n)) numbers.push(n);
  }

  const seasons: string[] = [];
  for (const m of q.matchAll(SEASON_RE)) {
    seasons.push(`${m[1]}-${m[2]}`);
  }
  if (/\bthis season\b/.test(q) && seasons.length === 0) seasons.push('2025-26');
  if (/\blast season\b/.test(q) && seasons.length === 0) seasons.push('2024-25');

  return {
    players: dedupe(players),
    teams: dedupe(teams),
    stats: dedupe(stats),
    numbers,
    seasons: dedupe(seasons),
  };
}

/** Fuse fallback for fuzzy player matching when Aho-Corasick misses. */
export function fuzzyPlayerMatch(
  query: string,
  candidates: string[],
  threshold = 0.3,
): string | null {
  const fuse = new Fuse(candidates, { threshold, includeScore: true });
  const results = fuse.search(normalize(query));
  return results[0]?.item ?? null;
}

export type { DictionaryEntry };
