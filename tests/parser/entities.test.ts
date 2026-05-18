import { describe, expect, it } from 'vitest';
import { extractEntities, fuzzyPlayerMatch } from '@/lib/parser/entities';
import { TEST_DICT } from './fixtures';

describe('extractEntities', () => {
  it('extracts a single player + stat', () => {
    const e = extractEntities('LeBron James points', TEST_DICT);
    expect(e.players).toEqual(['LeBron James']);
    expect(e.stats).toEqual(['pts']);
  });

  it('extracts two teams from a versus query', () => {
    const e = extractEntities('Lakers vs Celtics', TEST_DICT);
    expect(e.teams.length).toBe(2);
  });

  it('extracts numbers (threshold scenario)', () => {
    const e = extractEntities('Embiid 40+ points', TEST_DICT);
    expect(e.numbers).toContain(40);
  });

  it('extracts season form 2025-26', () => {
    const e = extractEntities('Curry stats 2025-26', TEST_DICT);
    expect(e.seasons).toEqual(['2025-26']);
  });

  it('infers this-season as 2025-26', () => {
    const e = extractEntities('Tatum points this season', TEST_DICT);
    expect(e.seasons).toEqual(['2025-26']);
  });

  it('infers last-season as 2024-25', () => {
    const e = extractEntities('Tatum points last season', TEST_DICT);
    expect(e.seasons).toEqual(['2024-25']);
  });

  it('resolves alias steph -> Stephen Curry', () => {
    const e = extractEntities('steph 3pt', TEST_DICT);
    expect(e.players[0]?.toLowerCase()).toContain('curry');
    expect(e.stats).toEqual(['fg3m']);
  });

  it('resolves nickname kd -> Kevin Durant', () => {
    const e = extractEntities('kd points', TEST_DICT);
    expect(e.players[0]?.toLowerCase()).toContain('durant');
  });
});

describe('fuzzyPlayerMatch', () => {
  it('handles a one-letter typo', () => {
    const got = fuzzyPlayerMatch('lebrn james', ['LeBron James', 'Stephen Curry']);
    expect(got).toBe('LeBron James');
  });

  it('returns null when nothing close enough', () => {
    const got = fuzzyPlayerMatch(
      'totally unrelated text here',
      ['LeBron James', 'Stephen Curry'],
      0.2,
    );
    expect(got).toBeNull();
  });
});
