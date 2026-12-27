import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <nav aria-label="Main">
      <a
        routerLink="/"
        routerLinkActive="current"
        [routerLinkActiveOptions]="{
          exact: false,
          paths: 'exact',
          queryParams: 'ignored',
          fragment: 'ignored',
          matrixParams: 'ignored',
        }"
        ariaCurrentWhenActive="page"
        >Home</a
      >
      <a routerLink="/about" routerLinkActive="current" ariaCurrentWhenActive="page">About</a>
      <a href="https://docs.github.com/en/rest">GitHub API</a>
    </nav>
    <main>
      <router-outlet />
    </main>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      min-height: 100dvh;
    }
    nav {
      display: flex;
      gap: 0.25rem;
      padding: 1rem var(--gutter);
      background: var(--sun);
    }
    a {
      display: flex;
      align-items: center;
      min-height: 2.75rem;
      padding: 0 1rem;
      border-radius: 2rem;
      color: var(--ink);
      font: 600 1.0625rem var(--display);
      text-decoration: none;
    }
    a:hover {
      text-decoration: underline;
      text-underline-offset: 0.2em;
    }
    .current {
      background: var(--ink);
      color: var(--paper);
    }
    main {
      display: flex;
      flex: 1;
      flex-direction: column;
    }
  `,
})
export class App {}
