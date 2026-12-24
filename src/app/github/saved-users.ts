import { Service, signal } from '@angular/core';
import { GithubUser } from './models';

/** The key the 2016 version used, so users saved back then still show up. */
const KEY = 'usersLocal';

@Service()
export class SavedUsers {
  private readonly state = signal(read());
  readonly users = this.state.asReadonly();

  has(login: string): boolean {
    return this.state().some((user) => user.login === login);
  }

  save(user: GithubUser): void {
    if (!this.has(user.login)) this.update([...this.state(), pick(user)]);
  }

  remove(login: string): void {
    this.update(this.state().filter((user) => user.login !== login));
  }

  private update(users: GithubUser[]): void {
    this.state.set(users);
    try {
      localStorage.setItem(KEY, JSON.stringify(users));
    } catch {
      // Storage is full or blocked. The list still works until the page closes.
    }
  }
}

function read(): GithubUser[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    if (!Array.isArray(stored)) return [];
    const users = stored.filter((user) => typeof user?.login === 'string').map(pick);
    // The old version could save the same person twice.
    return users.filter((user, i) => users.findIndex((u) => u.login === user.login) === i);
  } catch {
    return [];
  }
}

function pick(user: GithubUser): GithubUser {
  const { login, name, email, avatar_url, html_url, public_repos, followers, following } = user;
  return { login, name, email, avatar_url, html_url, public_repos, followers, following };
}
