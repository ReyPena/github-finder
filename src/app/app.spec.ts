import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';
import { fakeRepo, fakeUser, rateLimited } from './testing';

describe('pages', () => {
  let http: HttpTestingController;
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes, withComponentInputBinding()),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create();
  });

  afterEach(() => http.verify());

  const page = () => harness.routeNativeElement as HTMLElement;
  const text = () => page().textContent.replace(/\s+/g, ' ');
  const button = (label: string) =>
    [...page().querySelectorAll('button')].find((b) => b.textContent.trim() === label)!;
  /** Lets resources deliver their value and the page redraw. */
  const settle = async () => {
    await new Promise((resolve) => setTimeout(resolve));
    harness.detectChanges();
  };

  async function answer(path: string, body: object, options = {}) {
    http.expectOne((r) => r.url === `https://api.github.com/${path}`).flush(body, options);
    await settle();
  }

  async function search(name: string) {
    const input = page().querySelector('input')!;
    input.value = name;
    input.dispatchEvent(new Event('input'));
    page()
      .querySelector('form')!
      .dispatchEvent(new Event('submit', { cancelable: true }));
    await settle();
  }

  it('searches for a user, saves them and deletes them', async () => {
    await harness.navigateByUrl('/');
    await search(' @ada ');
    await answer('users/ada', fakeUser());
    expect(page().querySelector('.result h2 a')?.getAttribute('href')).toBe('/profile/ada');

    button('Save').click();
    await settle();
    expect(page().querySelectorAll('.content > ul > li').length).toBe(1);

    button('Delete').click();
    await settle();
    expect(page().querySelectorAll('.content > ul > li').length).toBe(0);
    expect(button('Save')).toBeTruthy();
  });

  it('offers well-known users and asks GitHub only when one is chosen', async () => {
    await harness.navigateByUrl('/');
    await settle();
    http.expectNone(() => true);
    button('octocat').click();
    await settle();
    await answer('users/octocat', fakeUser({ login: 'octocat' }));
    expect(page().querySelector('input')?.value).toBe('octocat');
    expect(page().querySelector('.result h2 a')?.getAttribute('href')).toBe('/profile/octocat');
  });

  it('enlarges the name in the lens until the search has an answer', async () => {
    const lens = () => page().querySelector('app-lens text')?.textContent.trim();
    await harness.navigateByUrl('/');
    expect(lens()).toBe('git');
    await search('nobody');
    expect(lens()).toBe('nobody');
    await answer('users/nobody', {}, { status: 404, statusText: 'Not Found' });
    expect(lens()).toBe('?');
  });

  it('checks the username before asking GitHub', async () => {
    await harness.navigateByUrl('/');
    await search('');
    expect(text()).toContain('Enter a username');
    await search('no spaces');
    expect(text()).toContain('only use letters');
  });

  it('says when a user does not exist', async () => {
    await harness.navigateByUrl('/?user=nobody');
    await answer('users/nobody', {}, { status: 404, statusText: 'Not Found' });
    expect(text()).toContain('No GitHub user is called "nobody"');
  });

  it('shows a profile with charts and repositories', async () => {
    await harness.navigateByUrl('/profile/ada');
    await answer('users/ada', fakeUser());
    await answer('users/ada/repos', [fakeRepo(1), fakeRepo(2, { fork: true, language: 'Go' })]);
    // Only the repository that is not a fork is measured.
    await answer('repos/ada/repo-1/languages', { TypeScript: 300, CSS: 100 });

    const charts = [...page().querySelectorAll('app-language-chart svg')];
    expect(charts.map((c) => c.getAttribute('aria-label'))).toEqual([
      'Code written: TypeScript 75.0%, 300 B; CSS 25.0%, 100 B',
      'Main language of each repository: TypeScript 50.0%, 1 repository; Go 50.0%, 1 repository',
    ]);
    expect(page().querySelector('a[rel=nofollow]')?.getAttribute('href')).toBe(
      'https://github.com/ada/repo-1/archive/refs/heads/main.zip',
    );
  });

  it('handles a user without repositories', async () => {
    await harness.navigateByUrl('/profile/ada');
    await answer('users/ada', fakeUser({ name: null, public_repos: 0 }));
    await answer('users/ada/repos', []);
    expect(page().querySelector('h1')?.textContent).toBe('ada');
    expect(text()).toContain('ada has no public repositories yet');
  });

  it('keeps the repository list when the rate limit stops the language scan', async () => {
    await harness.navigateByUrl('/profile/ada');
    await answer('users/ada', fakeUser());
    await answer('users/ada/repos', [fakeRepo(1)]);
    await answer('repos/ada/repo-1/languages', {}, rateLimited);
    expect(text()).toContain('hourly limit is used up');
    expect(text()).toContain('Only 0 of 1 repositories');
    expect(text()).toContain('repo-1');
  });

  it('says when some repositories could not be measured', async () => {
    await harness.navigateByUrl('/profile/ada');
    await answer('users/ada', fakeUser());
    await answer('users/ada/repos', [fakeRepo(1, { language: null })]);
    await answer('repos/ada/repo-1/languages', {}, { status: 502, statusText: 'Bad Gateway' });
    expect(text()).toContain('Only 0 of 1 repositories could be measured');
    expect(text()).not.toContain('has not detected any languages');
  });

  it('drops the old answer when a new search overtakes it', async () => {
    await harness.navigateByUrl('/?user=ada');
    const slow = http.expectOne('https://api.github.com/users/ada');
    await search('grace');
    expect(slow.cancelled).toBe(true);
    await answer('users/grace', fakeUser({ login: 'grace', name: 'Grace H' }));
    expect(page().querySelector('.result h2')?.textContent).toContain('Grace H');
  });

  it('escapes odd branch names in download links', async () => {
    await harness.navigateByUrl('/profile/ada');
    await answer('users/ada', fakeUser());
    const repo = fakeRepo(1, { fork: true, default_branch: 'fix/#12' });
    await answer('users/ada/repos', [repo]);
    expect(page().querySelector('a[rel=nofollow]')?.getAttribute('href')).toBe(
      'https://github.com/ada/repo-1/archive/refs/heads/fix/%2312.zip',
    );
  });

  it('shows long lists in steps', async () => {
    await harness.navigateByUrl('/profile/ada');
    await answer('users/ada', fakeUser());
    const forks = Array.from({ length: 40 }, (_, i) => fakeRepo(i, { fork: true }));
    await answer('users/ada/repos', forks);
    expect(page().querySelectorAll('#repos ~ ul li').length).toBe(30);
    button('Show more (10 left)').click();
    await settle();
    expect(page().querySelectorAll('#repos ~ ul li').length).toBe(40);
  });
});
