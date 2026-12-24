import { DecimalPipe } from '@angular/common';
import { Component, input } from '@angular/core';
import { GithubUser } from '../github/models';

/** Repository and follower counts, each linking to its page on GitHub. */
@Component({
  selector: 'app-user-counts',
  imports: [DecimalPipe],
  template: `
    <ul>
      <li>
        <a [href]="user().html_url + '?tab=repositories'">
          <strong>{{ user().public_repos | number }}</strong>
          {{ user().public_repos === 1 ? 'repo' : 'repos' }}
        </a>
      </li>
      <li>
        <a [href]="user().html_url + '?tab=followers'">
          <strong>{{ user().followers | number }}</strong>
          {{ user().followers === 1 ? 'follower' : 'followers' }}
        </a>
      </li>
      <li>
        <a [href]="user().html_url + '?tab=following'">
          <strong>{{ user().following | number }}</strong> following
        </a>
      </li>
    </ul>
  `,
  styles: `
    ul {
      display: flex;
      flex-wrap: wrap;
      gap: 0.25rem 1.5rem;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    a {
      color: inherit;
      text-decoration: none;
    }
    a:hover {
      text-decoration: underline;
    }
  `,
})
export class UserCounts {
  readonly user = input.required<GithubUser>();
}
