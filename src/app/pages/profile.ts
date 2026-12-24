import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { DecimalPipe } from '@angular/common';
import { GithubApi, MAX_LANGUAGE_REPOS } from '../github/github-api';
import { countMainLanguages, languageRows } from '../github/languages';
import { ErrorMessage } from '../ui/error-message';
import { LanguageBreakdown } from '../ui/language-breakdown';
import { Lens } from '../ui/lens';
import { SaveButton } from '../ui/save-button';
import { UserCounts } from '../ui/user-counts';

const REPOS_SHOWN = 30;

/** Escapes everything but the slashes. encodeURI would leave # and ? in place. */
function escapePath(path: string): string {
  return path.split('/').map(encodeURIComponent).join('/');
}

@Component({
  selector: 'app-profile',
  imports: [DecimalPipe, ErrorMessage, LanguageBreakdown, Lens, SaveButton, UserCounts],
  templateUrl: './profile.html',
  styleUrl: './profile.scss',
})
export class Profile {
  /** Login, from the route. */
  readonly id = input.required<string>();

  private readonly api = inject(GithubApi);

  protected readonly user = rxResource({
    params: () => this.id(),
    stream: ({ params }) => this.api.getUser(params),
  });

  protected readonly repos = rxResource({
    // Waits for the user, so an unknown name costs one request instead of two.
    params: () => (this.user.hasValue() ? this.user.value().login : undefined),
    stream: ({ params }) => this.api.getRepos(params),
  });

  private readonly repoList = computed(() =>
    this.repos.hasValue() ? this.repos.value().repos : [],
  );

  /** Forks hold other people's code, so their bytes are left out. */
  private readonly ownRepos = computed(() =>
    this.repos.hasValue() && this.repos.value().done
      ? this.repoList().filter((repo) => !repo.fork)
      : undefined,
  );

  protected readonly scan = rxResource({
    params: () => this.ownRepos(),
    stream: ({ params }) => this.api.scanLanguages(params),
  });

  protected readonly rows = computed(() =>
    this.scan.hasValue() && this.scan.value().done
      ? languageRows(this.scan.value().bytes, countMainLanguages(this.repoList()))
      : [],
  );

  /** Says which repositories each chart covers. */
  protected readonly scanNote = computed(() => {
    const own = this.ownRepos()?.length ?? 0;
    const all = this.repoList();
    const detected = all.filter((repo) => repo.language).length;
    const code =
      own === 0
        ? 'Code size is not shown because every repository here is a fork.'
        : own > MAX_LANGUAGE_REPOS
          ? `Code size covers the ${MAX_LANGUAGE_REPOS} most recently pushed of ${own} repositories, not counting forks.`
          : 'Code size does not count forks.';
    return detected < all.length
      ? `${code} GitHub detected a main language in ${detected} of ${all.length} repositories.`
      : code;
  });

  private readonly limit = linkedSignal({ source: this.id, computation: () => REPOS_SHOWN });
  protected readonly shownRepos = computed(() =>
    this.repoList()
      .slice(0, this.limit())
      .map((repo) => ({
        ...repo,
        zip: `${repo.html_url}/archive/refs/heads/${escapePath(repo.default_branch)}.zip`,
      })),
  );
  protected readonly hiddenCount = computed(
    () => this.repoList().length - this.shownRepos().length,
  );

  protected showMore(): void {
    this.limit.update((limit) => limit + REPOS_SHOWN);
  }
}
