import { Component, inject, input, linkedSignal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { form, FormField, pattern, required } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { GithubApi } from '../github/github-api';
import { SavedUsers } from '../github/saved-users';
import { ErrorMessage } from '../ui/error-message';
import { avatarUrl, Lens } from '../ui/lens';
import { SaveButton } from '../ui/save-button';
import { UserCounts } from '../ui/user-counts';

/** Well-known accounts to try on a first visit. */
const EXAMPLES = ['octocat', 'torvalds', 'gvanrossum', 'sindresorhus'];

@Component({
  selector: 'app-home',
  imports: [ErrorMessage, FormField, Lens, RouterLink, SaveButton, UserCounts],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home {
  /** The searched login, from the ?user= query parameter, so Back returns to the result. */
  readonly user = input<string>();

  private readonly api = inject(GithubApi);
  private readonly router = inject(Router);
  protected readonly saved = inject(SavedUsers);

  protected readonly examples = EXAMPLES;

  protected readonly model = linkedSignal(() => ({ name: this.user() ?? '' }));
  protected readonly search = form(this.model, (path) => {
    required(path.name, { message: 'Enter a username to search for.' });
    pattern(path.name, /^\s*@?[a-z\d][a-z\d_-]*\s*$/i, {
      message: 'Usernames only use letters, numbers and hyphens.',
    });
  });

  protected readonly result = rxResource({
    params: () => this.user() || undefined,
    stream: ({ params }) => this.api.getUser(params),
  });

  protected submit(event: Event): void {
    event.preventDefault();
    this.search.name().markAsTouched();
    if (this.search().invalid()) return;

    const login = this.model().name.trim().replace(/^@/, '');
    this.find(login);
  }

  protected find(login: string): void {
    if (login === this.user()) this.result.reload();
    else this.router.navigate([], { queryParams: { user: login } });
  }

  protected avatar(url: string): string | null {
    return avatarUrl(url, 176);
  }
}
