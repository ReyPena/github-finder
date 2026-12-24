import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { fakeRepo, fakeUser, rateLimited } from '../testing';
import { ApiError } from './api-error';
import { GithubApi, LanguageScan, MAX_LANGUAGE_REPOS, MAX_PAGES, RepoList } from './github-api';

describe('GithubApi', () => {
  let api: GithubApi;
  let http: HttpTestingController;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(GithubApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify({ ignoreCancelled: true }));

  const page = (n: number) =>
    http.expectOne((r) => r.url.endsWith('/users/ada/repos') && r.params.get('page') === `${n}`);
  const repos = (count: number, from = 0) =>
    Array.from({ length: count }, (_, i) => fakeRepo(from + i));

  describe('getUser', () => {
    function errorFor(flush: (url: string) => void): ApiError {
      let caught: unknown;
      api.getUser('ada').subscribe({ error: (error) => (caught = error) });
      flush('https://api.github.com/users/ada');
      return caught as ApiError;
    }

    it('returns the user', () => {
      let login = '';
      api.getUser('ada').subscribe((user) => (login = user.login));
      http.expectOne('https://api.github.com/users/ada').flush(fakeUser());
      expect(login).toBe('ada');
    });

    it('reports an unknown user', () => {
      const error = errorFor((url) =>
        http.expectOne(url).flush({}, { status: 404, statusText: 'Not Found' }),
      );
      expect(error.kind).toBe('not-found');
    });

    it('reports the rate limit and when it ends', () => {
      const error = errorFor((url) => http.expectOne(url).flush({}, rateLimited));
      expect(error.kind).toBe('rate-limit');
      expect(error.retryAt).toEqual(new Date(1_800_000_000_000));
    });

    it('does not mistake other refusals for the rate limit', () => {
      const error = errorFor((url) =>
        http.expectOne(url).flush({ message: 'Blocked' }, { status: 403, statusText: 'Forbidden' }),
      );
      expect(error.kind).toBe('other');
    });

    it('reports a lost connection', () => {
      const error = errorFor((url) => http.expectOne(url).error(new ProgressEvent('error')));
      expect(error.kind).toBe('offline');
    });
  });

  describe('getRepos', () => {
    it('follows pages past 100 repositories', () => {
      let list!: RepoList;
      api.getRepos('ada').subscribe((value) => (list = value));
      page(1).flush(repos(100));
      expect(list).toMatchObject({ done: false });
      page(2).flush(repos(30, 100));
      expect(list).toMatchObject({ done: true, error: null });
      expect(list.repos.length).toBe(130);
    });

    it('stops after the page limit', () => {
      let list!: RepoList;
      api.getRepos('ada').subscribe((value) => (list = value));
      for (let n = 1; n <= MAX_PAGES; n++) page(n).flush(repos(100, n * 100));
      expect(list.done).toBe(true);
      expect(list.repos.length).toBe(MAX_PAGES * 100);
    });

    it('keeps the first page when a later one fails', () => {
      let list!: RepoList;
      api.getRepos('ada').subscribe((value) => (list = value));
      page(1).flush(repos(100));
      page(2).flush({}, rateLimited);
      expect(list.repos.length).toBe(100);
      expect(list.done).toBe(true);
      expect(list.error?.kind).toBe('rate-limit');
    });
  });

  describe('scanLanguages', () => {
    const languages = () => http.match((r) => r.url.endsWith('/languages'));

    it('adds up bytes and skips a repository that fails', () => {
      let scan!: LanguageScan;
      api.scanLanguages(repos(3)).subscribe((value) => (scan = value));
      const [a, b, c] = languages();
      a.flush({ TypeScript: 100, CSS: 10 });
      b.flush({ TypeScript: 50 });
      expect(scan.done).toBe(false);
      c.flush({}, { status: 500, statusText: 'Server Error' });
      expect(scan).toEqual({
        bytes: { TypeScript: 150, CSS: 10 },
        read: 2,
        total: 3,
        done: true,
        error: null,
      });
    });

    it('stops at the rate limit and keeps what it has', () => {
      let scan!: LanguageScan;
      api.scanLanguages(repos(15)).subscribe((value) => (scan = value));
      const [first, second] = languages();
      first.flush({ Go: 5 });
      second.flush({}, rateLimited);
      expect(scan).toMatchObject({ bytes: { Go: 5 }, read: 1, total: 15, done: true });
      expect(scan.error?.kind).toBe('rate-limit');
    });

    it('never asks for more repositories than the cap', () => {
      let scan!: LanguageScan;
      api.scanLanguages(repos(60)).subscribe((value) => (scan = value));
      let asked = 0;
      for (let batch = languages(); batch.length; batch = languages()) {
        asked += batch.length;
        batch.forEach((request) => request.flush({ Go: 1 }));
      }
      expect(asked).toBe(MAX_LANGUAGE_REPOS);
      expect(scan).toMatchObject({ bytes: { Go: MAX_LANGUAGE_REPOS }, done: true });
    });

    it('does not ask again for a repository it has already read', () => {
      api.scanLanguages(repos(1)).subscribe();
      languages()[0].flush({ Go: 7 });
      let scan!: LanguageScan;
      api.scanLanguages(repos(1)).subscribe((value) => (scan = value));
      expect(languages()).toEqual([]);
      expect(scan).toMatchObject({ bytes: { Go: 7 }, done: true });
    });

    it('finishes at once with no repositories', () => {
      let scan!: LanguageScan;
      api.scanLanguages([]).subscribe((value) => (scan = value));
      expect(scan).toMatchObject({ done: true, total: 0 });
    });
  });
});
