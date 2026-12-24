import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import {
  catchError,
  EMPTY,
  expand,
  from,
  map,
  mergeMap,
  Observable,
  of,
  scan,
  startWith,
  takeWhile,
  tap,
  throwError,
} from 'rxjs';
import { ApiError, ApiErrorKind } from './api-error';
import { GithubRepo, GithubUser, isLanguageBytes, LanguageBytes, toUser } from './models';

const API = 'https://api.github.com/users/';
const PAGE_SIZE = 100;
/** Stops an organization with thousands of repositories from using up the hourly limit. */
export const MAX_PAGES = 5;
/** Languages cost one request per repository, and GitHub allows 60 requests an hour. */
export const MAX_LANGUAGE_REPOS = 20;
const PARALLEL_REQUESTS = 5;
/** Errors that the next repository would run into as well. */
const STOPS_SCAN: readonly ApiErrorKind[] = ['rate-limit', 'slow-down', 'offline'];

export interface RepoList {
  repos: GithubRepo[];
  /** False while more pages are on the way. */
  done: boolean;
  /** Set when a later page failed; the pages before it are kept. */
  error: ApiError | null;
}

export interface LanguageScan {
  bytes: LanguageBytes;
  /** Repositories read so far. */
  read: number;
  /** Repositories the scan set out to read. */
  total: number;
  done: boolean;
  /** Set when the scan had to stop early. */
  error: ApiError | null;
}

@Service()
export class GithubApi {
  private readonly http = inject(HttpClient);

  getUser(login: string): Observable<GithubUser> {
    // Browsers resolve dot segments even when escaped, which would ask for another endpoint.
    if (login === '.' || login === '..') return throwError(() => new ApiError('not-found'));
    return this.http.get<unknown>(API + encodeURIComponent(login)).pipe(
      map((body) => toUser(body) ?? malformed()),
      catchError((error) => throwError(() => ApiError.from(error))),
    );
  }

  /** Emits the growing list after each page, most recently pushed first. */
  getRepos(login: string): Observable<RepoList> {
    const url = `${API}${encodeURIComponent(login)}/repos`;
    const getPage = (page: number) =>
      this.http
        .get<GithubRepo[]>(url, { params: { per_page: PAGE_SIZE, page, sort: 'pushed' } })
        .pipe(
          map((repos) => ({
            page,
            repos: Array.isArray(repos) ? repos : malformed(),
            done: repos.length < PAGE_SIZE || page === MAX_PAGES,
            error: null as ApiError | null,
          })),
          catchError((cause) => {
            const error = ApiError.from(cause);
            return page === 1
              ? throwError(() => error)
              : of({ page, repos: [] as GithubRepo[], done: true, error });
          }),
        );

    return getPage(1).pipe(
      expand((result) => (result.done ? EMPTY : getPage(result.page + 1))),
      scan(
        (list: RepoList, { repos, done, error }) => ({
          // A push between two requests can move a repository onto the next page as well.
          repos: [
            ...list.repos,
            ...repos.filter((repo) => !list.repos.some(({ id }) => id === repo.id)),
          ],
          done,
          error,
        }),
        { repos: [], done: false, error: null },
      ),
    );
  }

  /** Adds up bytes per language, reporting progress. A repository that fails is skipped. */
  scanLanguages(repos: readonly GithubRepo[]): Observable<LanguageScan> {
    const targets = repos.slice(0, MAX_LANGUAGE_REPOS);
    const start: LanguageScan = {
      bytes: {},
      read: 0,
      total: targets.length,
      done: targets.length === 0,
      error: null,
    };
    let finished = 0;

    return from(targets).pipe(
      mergeMap(
        (repo) =>
          this.getLanguages(repo).pipe(
            map((bytes) => ({ bytes, error: null as ApiError | null })),
            catchError((cause) => of({ bytes: null, error: ApiError.from(cause) })),
          ),
        PARALLEL_REQUESTS,
      ),
      scan((state: LanguageScan, { bytes, error }) => {
        finished++;
        const fatal = error !== null && STOPS_SCAN.includes(error.kind);
        return {
          ...state,
          bytes: bytes ? addBytes(state.bytes, bytes) : state.bytes,
          read: state.read + (bytes ? 1 : 0),
          done: fatal || finished === targets.length,
          error: fatal ? error : null,
        };
      }, start),
      takeWhile((state) => !state.done, true),
      startWith(start),
    );
  }

  /** Keeps answers for the browser session, until the repository is pushed to again. */
  private getLanguages(repo: GithubRepo): Observable<LanguageBytes> {
    const key = `languages:${repo.id}:${repo.pushed_at}`;
    const cached = readCache(key);
    if (cached) return of(cached);
    return this.http.get<unknown>(repo.languages_url).pipe(
      map((body) => (isLanguageBytes(body) ? body : malformed())),
      tap((bytes) => writeCache(key, bytes)),
    );
  }
}

function malformed(): never {
  throw new ApiError('other');
}

function addBytes(a: LanguageBytes, b: LanguageBytes): LanguageBytes {
  const sum = { ...a };
  for (const [name, bytes] of Object.entries(b)) sum[name] = (sum[name] ?? 0) + bytes;
  return sum;
}

function readCache(key: string): LanguageBytes | null {
  try {
    const cached: unknown = JSON.parse(sessionStorage.getItem(key) ?? 'null');
    return isLanguageBytes(cached) ? cached : null;
  } catch {
    return null;
  }
}

function writeCache(key: string, bytes: LanguageBytes): void {
  try {
    sessionStorage.setItem(key, JSON.stringify(bytes));
  } catch {
    // Storage is full or blocked. The cache only saves requests, so carry on.
  }
}
