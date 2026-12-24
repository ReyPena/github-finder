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
      display: grid;
      grid-template-columns: 11rem minmax(0, 1fr);
      min-height: 100dvh;
      background: linear-gradient(to right, var(--sun) 11rem, var(--paper) 0);
    }
    nav {
      position: sticky;
      top: 0;
      align-self: start;
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 0.25rem;
      height: 100dvh;
      padding: 3rem 1.25rem;
    }
    a {
      padding: 0.4rem 0.75rem;
      border-radius: 2rem;
      color: var(--ink);
      font: 600 1.1rem var(--display);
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
    @media (max-width: 50rem) {
      :host {
        grid-template-columns: minmax(0, 1fr);
        grid-template-rows: auto 1fr;
        background: none;
      }
      nav {
        position: static;
        flex-direction: row;
        height: auto;
        background: var(--sun);
        padding: 1rem 1.25rem 0;
      }
      a {
        font-size: 1rem;
      }
    }
  `,
})
export class App {}
