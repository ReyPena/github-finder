import { Component, computed, input } from '@angular/core';

/** The app's magnifying glass. It holds the word "git" until there is someone to show. */
@Component({
  selector: 'app-lens',
  host: { '[class.searching]': 'searching()' },
  template: `
    <svg
      viewBox="0 0 362 362"
      [attr.role]="src() ? 'img' : null"
      [attr.aria-label]="label()"
      [attr.aria-hidden]="src() ? null : true"
    >
      <circle class="glass" cx="158" cy="158" r="120" />
      @if (src(); as href) {
        <image [attr.href]="href" x="42" y="42" width="232" height="232" />
      } @else {
        <text x="158" y="190">{{ missing() ? '?' : 'git' }}</text>
      }
      <circle class="ring" cx="158" cy="158" r="135" />
      <path class="ring handle" d="M 258 258 L 335 335" />
    </svg>
  `,
  styles: `
    :host {
      display: block;
    }
    svg {
      display: block;
      width: 100%;
    }
    .glass {
      fill: var(--paper);
    }
    .ring {
      fill: none;
      stroke: var(--ink);
      stroke-width: 44;
    }
    .handle {
      stroke-width: 52;
      stroke-linecap: round;
    }
    image {
      clip-path: circle(50%);
      transform-box: fill-box;
      transform-origin: center;
      animation: focus 350ms ease-out;
    }
    text {
      font: 800 118px var(--display);
      text-anchor: middle;
      fill: var(--ink);
    }
    :host(.searching) svg {
      animation: sweep 1.1s ease-in-out infinite alternate;
    }
    @keyframes focus {
      from {
        transform: scale(1.5);
        filter: blur(12px);
      }
    }
    @keyframes sweep {
      from {
        transform: translateX(-4%) rotate(-5deg);
      }
      to {
        transform: translateX(4%) rotate(5deg);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      image,
      :host(.searching) svg {
        animation: none;
      }
    }
  `,
})
export class Lens {
  readonly avatar = input<string>();
  readonly login = input<string>();
  readonly searching = input(false);
  readonly missing = input(false);

  protected readonly src = computed(() => avatarUrl(this.avatar(), 460));
  protected readonly label = computed(() => (this.src() ? `Avatar of ${this.login()}` : null));
}

/** Asks GitHub's avatar server for a sensible size. */
export function avatarUrl(url: string | undefined, size: number): string | null {
  if (!url) return null;
  return `${url}${url.includes('?') ? '&' : '?'}s=${size}`;
}
