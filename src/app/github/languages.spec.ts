import { fakeRepo } from '../testing';
import { countMainLanguages, formatBytes, formatShare, languageRows, OTHER } from './languages';

describe('languages', () => {
  it('counts main languages and ignores repositories without one', () => {
    const repos = [fakeRepo(1), fakeRepo(2), fakeRepo(3, { language: null })];
    expect(countMainLanguages(repos)).toEqual({ TypeScript: 2 });
  });

  it('orders by code size and works out shares', () => {
    const rows = languageRows({ CSS: 25, Go: 75 }, { Go: 1, CSS: 3 });
    expect(rows.map((r) => [r.name, r.byteShare, r.repoShare])).toEqual([
      ['Go', 0.75, 0.25],
      ['CSS', 0.25, 0.75],
    ]);
  });

  it('folds the smallest languages into Other without losing any', () => {
    const bytes = Object.fromEntries([...'ABCDEFGHIJ'].map((name, i) => [name, 100 - i]));
    const rows = languageRows(bytes, { J: 9, A: 1 });
    expect(rows.length).toBe(8);
    expect(rows.at(-1)?.name).toBe(OTHER);
    // J has the least code but leads the most repositories.
    expect(rows.some((r) => r.name === 'J')).toBe(true);
    expect(rows.reduce((n, r) => n + r.byteShare, 0)).toBeCloseTo(1);
    expect(new Set(rows.map((r) => r.color)).size).toBe(8);
  });

  it('returns nothing when there is no data', () => {
    expect(languageRows({}, {})).toEqual([]);
  });

  it('formats sizes and shares', () => {
    expect([12, 1234, 56_789, 999_900].map(formatBytes)).toEqual([
      '12 B',
      '1.2 kB',
      '57 kB',
      '1.0 MB',
    ]);
    expect([0, 0.0001, 0.5].map(formatShare)).toEqual(['0%', '<0.1%', '50.0%']);
  });
});
