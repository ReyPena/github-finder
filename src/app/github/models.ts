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
