import { Component, computed, input, linkedSignal } from '@angular/core';

/** The app's magnifying glass. It holds the word "git" until there is someone to show. */
/** Letters of the display face that fit across the glass, and the room each one takes. */
const LETTERS = 3;
const LETTER_WIDTH = 62;

/** The app's magnifying glass. It enlarges the name being typed until there is someone to show. */
@Component({
  selector: 'app-lens',
  host: { '[class.searching]': 'searching()', '[class.missing]': 'missing()' },
  template: `
    <svg
      viewBox="1 1 314 314"
      [attr.role]="src() ? 'img' : null"
      [attr.aria-label]="label()"
      [attr.aria-hidden]="src() ? null : true"
    >
      <circle class="glass" cx="158" cy="158" r="120" />
      @if (src(); as href) {
        <image
          [attr.href]="href"
          [class.loaded]="loaded()"
          (load)="loaded.set(true)"
          x="42"
          y="42"
          width="232"
          height="232"
        />
      } @else {
        <text
          [attr.x]="travel() ? 264 : 158"
          y="194"
          [class.long]="travel()"
          [style.--travel.px]="travel()"
        >
          {{ shown() }}
        </text>
      }
      <circle class="ring" cx="158" cy="158" r="135" />
    </svg>
  `,
  styles: `
    :host {
      position: relative;
      display: block;
    }
    /* The neck, from the ring to the handle beside it. */
    :host::after {
      content: '';
      position: absolute;
      top: calc(50% - 0.9rem);
      left: calc(100% - 0.75rem);
      width: 4rem;
      height: 1.8rem;
      background: var(--ink);
    }
    svg {
      display: block;
      width: 100%;
      border-radius: 50%;
      overflow: hidden;
    }
    .glass {
      fill: var(--paper);
    }
    .ring {
      fill: none;
      stroke: var(--ink);
      stroke-width: 44;
    }
    image {
      clip-path: circle(50%);
      transform-box: fill-box;
      transform-origin: center;
      opacity: 0;
    }
    .loaded {
      opacity: 1;
      animation: focus 450ms cubic-bezier(0.2, 0.8, 0.3, 1);
    }
    text {
      font: 800 118px var(--display);
      text-anchor: middle;
      fill: var(--ink);
    }
    .long {
      text-anchor: end;
    }
    :host(.searching) text {
      animation: read 700ms ease-in-out infinite alternate;
    }
    :host(.searching) image {
      filter: blur(12px);
    }
    :host(.missing) svg {
      animation: shake 360ms ease-out;
    }
    @keyframes focus {
      from {
        transform: scale(1.6);
        filter: blur(16px);
      }
    }
    @keyframes read {
      from {
        transform: translateX(-12px);
      }
      to {
        transform: translateX(calc(var(--travel) + 12px));
      }
    }
    @keyframes shake {
      25% {
        transform: translateX(-3%);
      }
      60% {
        transform: translateX(2%);
      }
    }
    @media (max-width: 50rem) {
      :host::after {
        top: calc(85% - 0.6rem);
        left: 15%;
        width: calc(20% + 2.5rem);
        height: 1.2rem;
        transform: rotate(135deg);
        transform-origin: 0 50%;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .loaded,
      :host(.searching) text,
      :host(.missing) svg {
        animation: none;
      }
    }
  `,
})
export class Lens {
  readonly avatar = input<string>();
  readonly login = input<string>();
  /** The name to enlarge while there is no avatar. */
  readonly text = input('');
  readonly searching = input(false);
  readonly missing = input(false);

  protected readonly src = computed(() => avatarUrl(this.avatar(), 460));
  protected readonly label = computed(() => (this.src() ? `Avatar of ${this.login()}` : null));
  /** Waits for the picture, so it comes into focus instead of popping in later. */
  protected readonly loaded = linkedSignal({ source: this.src, computation: () => false });
  protected readonly shown = computed(() => (this.missing() ? '?' : this.text().trim() || 'git'));
  /** How far a long name has to slide for its first letter to show. */
  protected readonly travel = computed(
    () => Math.max(0, this.shown().length - LETTERS) * LETTER_WIDTH,
  );
}

/** Asks GitHub's avatar server for a sensible size. */
export function avatarUrl(url: string | undefined, size: number): string | null {
  if (!url) return null;
  return `${url}${url.includes('?') ? '&' : '?'}s=${size}`;
}
