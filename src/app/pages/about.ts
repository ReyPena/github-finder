import { Component } from '@angular/core';
import { Lens } from '../ui/lens';

@Component({
  selector: 'app-about',
  imports: [Lens],
  template: `
    <section class="hero">
      <app-lens />
      <h1>About GitHub Finder</h1>
    </section>
    <div class="content">
      <p>
        GitHub Finder looks up a GitHub user and shows their profile, their public repositories and
        the languages they write in. Users you save stay in this browser.
      </p>
      <p>
        It asks <a href="https://docs.github.com/en/rest">GitHub's public API</a> directly, without
        signing in. GitHub allows 60 of those requests an hour from one address, so language totals
        cover up to 20 repositories per user.
      </p>
      <p>
        <a href="https://github.com/ReyPena">Rey Pena</a> built the first version in 2016 with
        AngularJS. This one is written in Angular.
        <a href="https://github.com/ReyPena/github-finder">See the source</a>.
      </p>
    </div>
  `,
  styles: `
    p {
      max-width: 38rem;
    }
  `,
})
export class About {}
