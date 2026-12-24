import { GithubRepo, GithubUser } from './github/models';

export function fakeUser(changes: Partial<GithubUser> = {}): GithubUser {
  return {
    login: 'ada',
    name: 'Ada L',
    email: null,
    avatar_url: 'https://avatars.example/ada?v=4',
    html_url: 'https://github.com/ada',
    public_repos: 2,
    followers: 3,
    following: 4,
    ...changes,
  };
}

export function fakeRepo(id: number, changes: Partial<GithubRepo> = {}): GithubRepo {
  return {
    id,
    name: `repo-${id}`,
    full_name: `ada/repo-${id}`,
    description: null,
    html_url: `https://github.com/ada/repo-${id}`,
    languages_url: `https://api.github.com/repos/ada/repo-${id}/languages`,
    default_branch: 'main',
    language: 'TypeScript',
    fork: false,
    pushed_at: '2026-01-01T00:00:00Z',
    ...changes,
  };
}

export const rateLimited = {
  status: 403,
  statusText: 'Forbidden',
  headers: { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': '1800000000' },
};
