import { GithubRepo, LanguageBytes } from './models';

export const OTHER = 'Other';
const OTHER_COLOR = '#8b8f98';
/** Checked for color-blind separation between neighbors, so the order matters. */
const COLORS = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2'];

export interface LanguageRow {
  name: string;
  color: string;
  bytes: number;
  /** Share of all bytes, 0 to 1. */
  byteShare: number;
  /** Repositories with this as their main language. */
  repos: number;
  repoShare: number;
}

export function countMainLanguages(repos: readonly GithubRepo[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const { language } of repos) {
    if (language) counts[language] = (counts[language] ?? 0) + 1;
  }
  return counts;
}

/**
 * Builds one set of rows for both charts, so a language has the same color and
 * position in each. Languages beyond the available colors are folded into "Other".
 */
export function languageRows(bytes: LanguageBytes, repos: Record<string, number>): LanguageRow[] {
  const byBytes = ranked(bytes);
  // Room for the languages with the most code, then those leading the most
  // repositories, then whatever else fits.
  const names = new Set(byBytes.slice(0, 5));
  for (const name of [...ranked(repos), ...byBytes]) {
    if (names.size === COLORS.length) break;
    names.add(name);
  }

  const totalBytes = sum(Object.values(bytes));
  const totalRepos = sum(Object.values(repos));
  const row = (name: string, color: string, size: number, count: number): LanguageRow => ({
    name,
    color,
    bytes: size,
    byteShare: totalBytes ? size / totalBytes : 0,
    repos: count,
    repoShare: totalRepos ? count / totalRepos : 0,
  });

  const rows = [...names]
    .sort((a, b) => (bytes[b] ?? 0) - (bytes[a] ?? 0) || (repos[b] ?? 0) - (repos[a] ?? 0))
    .map((name, i) => row(name, COLORS[i], bytes[name] ?? 0, repos[name] ?? 0));

  const otherBytes = totalBytes - sum(rows.map((r) => r.bytes));
  const otherRepos = totalRepos - sum(rows.map((r) => r.repos));
  if (otherBytes || otherRepos) rows.push(row(OTHER, OTHER_COLOR, otherBytes, otherRepos));
  return rows;
}

function ranked(values: Record<string, number>): string[] {
  return Object.keys(values)
    .filter((name) => values[name] > 0)
    .sort((a, b) => values[b] - values[a] || a.localeCompare(b));
}

function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1000) return `${bytes} B`;
  if (bytes < 999_500) return `${(bytes / 1000).toFixed(bytes < 9950 ? 1 : 0)} kB`;
  return `${(bytes / 1_000_000).toFixed(1)} MB`;
}

export function formatShare(share: number): string {
  if (share === 0) return '0%';
  if (share < 0.001) return '<0.1%';
  return `${(share * 100).toFixed(1)}%`;
}
