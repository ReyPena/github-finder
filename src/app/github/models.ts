/** The fields this app uses from GitHub's REST API responses. */
export interface GithubUser {
  login: string;
  name: string | null;
  email: string | null;
  avatar_url: string;
  html_url: string;
  public_repos: number;
  followers: number;
  following: number;
}

/** Reads a user from the network or storage, or gives null if there is no login to go by. */
export function toUser(value: unknown): GithubUser | null {
  const user = value as Partial<Record<keyof GithubUser, unknown>> | null | undefined;
  const login = user?.login;
  if (!user || typeof login !== 'string' || !login) return null;
  const text = (field: unknown) => (typeof field === 'string' ? field : null);
  const count = (field: unknown) => (typeof field === 'number' ? field : 0);
  return {
    login,
    name: text(user.name),
    email: text(user.email),
    avatar_url: text(user.avatar_url) ?? '',
    html_url: text(user.html_url) ?? `https://github.com/${encodeURIComponent(login)}`,
    public_repos: count(user.public_repos),
    followers: count(user.followers),
    following: count(user.following),
  };
}

export interface GithubRepo {
  id: number;
  name: string;
  full_name: string;
  description: string | null;
  html_url: string;
  languages_url: string;
  default_branch: string;
  language: string | null;
  fork: boolean;
  pushed_at: string | null;
}

/** Bytes of code per language, as returned by a repository's languages_url. */
export type LanguageBytes = Record<string, number>;

export function isLanguageBytes(value: unknown): value is LanguageBytes {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    Object.values(value).every((bytes) => typeof bytes === 'number')
  );
}
