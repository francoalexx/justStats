import { describe, expect, it } from 'vitest';
import { normalize, queryHash, resolvePlayerAlias, resolveTeamAlias } from '@/lib/parser/normalize';

describe('normalize', () => {
  it('lowercases', () => {
    expect(normalize('LEBRON')).toBe('lebron');
  });

  it('strips punctuation', () => {
    expect(normalize("steph's 3-pointers, please?")).toBe('steph s 3-pointers please');
  });

  it('collapses whitespace', () => {
    expect(normalize('  lebron   points  ')).toBe('lebron points');
  });

  it('handles diacritics', () => {
    expect(normalize('Nikola Jokić')).toBe('nikola jokic');
  });
});

describe('queryHash', () => {
  it('is stable for equivalent queries', () => {
    expect(queryHash('LeBron Points')).toBe(queryHash('lebron points'));
    expect(queryHash('LeBron Points!')).toBe(queryHash('lebron  points'));
  });

  it('differs for different queries', () => {
    expect(queryHash('LeBron Points')).not.toBe(queryHash('Curry Points'));
  });
});

describe('alias maps', () => {
  it('player alias steph', () => {
    expect(resolvePlayerAlias('steph')).toBe('stephen curry');
  });

  it('team alias dubs', () => {
    expect(resolveTeamAlias('dubs')).toBe('golden state warriors');
  });

  it('returns null for unknown', () => {
    expect(resolvePlayerAlias('nobody')).toBeNull();
  });
});
