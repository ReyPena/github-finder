import { Component, computed, input, model } from '@angular/core';
import { arcPath } from './arc';

export interface Slice {
  name: string;
  color: string;
  /** Share of the whole, 0 to 1. */
  share: number;
  /** Value as text, such as "62.1%, 1.2 MB". */
  label: string;
}

const RADIUS = 100;

/** A pie, or a half donut with its total in the middle. */
@Component({
  selector: 'app-language-chart',
  template: `
    <figure>
      <figcaption>{{ heading() }}</figcaption>
      <svg [attr.viewBox]="viewBox()" role="img" [attr.aria-label]="description()">
        @for (arc of arcs(); track arc.name) {
          <path
            [attr.d]="arc.path"
            [attr.fill]="arc.color"
            [class.dim]="active() && active() !== arc.name"
            (pointerenter)="active.set(arc.name)"
            (pointerleave)="active.set(null)"
          />
        }
        @if (kind() === 'donut') {
          <text class="total" y="-14">{{ total() }}</text>
          <text class="unit" y="4">{{ unit() }}</text>
        }
      </svg>
      <p aria-hidden="true">{{ readout() }}</p>
    </figure>
  `,
  styles: `
    figure {
      margin: 0;
      text-align: center;
    }
    figcaption {
      font-weight: 600;
      margin-bottom: 0.75rem;
    }
    svg {
      display: block;
      width: 100%;
      max-width: 15rem;
      margin-inline: auto;
      overflow: visible;
    }
    path {
      stroke: var(--paper);
      stroke-width: 2;
      stroke-linejoin: round;
      transition: opacity 120ms;
    }
    .dim {
      opacity: 0.3;
    }
    text {
      text-anchor: middle;
      fill: var(--ink);
    }
    .total {
      font: 700 34px var(--display);
    }
    .unit {
      font-size: 12px;
    }
    p {
      min-height: 1.5em;
      margin: 0.75rem 0 0;
      color: var(--soft);
    }
  `,
})
export class LanguageChart {
  readonly kind = input.required<'pie' | 'donut'>();
  readonly heading = input.required<string>();
  readonly slices = input.required<Slice[]>();
  readonly total = input('');
  readonly unit = input('');
  /** Name of the highlighted language, shared with the table and the other chart. */
  readonly active = model<string | null>(null);

  protected readonly viewBox = computed(() =>
    this.kind() === 'pie' ? '-101 -101 202 202' : '-101 -101 202 112',
  );

  protected readonly arcs = computed(() => {
    const pie = this.kind() === 'pie';
    const sweep = pie ? 360 : 180;
    let angle = pie ? 0 : -90;
    return this.slices()
      .filter((slice) => slice.share > 0)
      .map((slice) => {
        const start = angle;
        angle += slice.share * sweep;
        return { ...slice, path: arcPath(pie ? 0 : RADIUS * 0.6, RADIUS, start, angle) };
      });
  });

  protected readonly description = computed(
    () =>
      `${this.heading()}: ` +
      this.arcs()
        .map((slice) => `${slice.name} ${slice.label}`)
        .join('; '),
  );

  protected readonly readout = computed(() => {
    const slice = this.arcs().find(({ name }) => name === this.active());
    if (slice) return `${slice.name}: ${slice.label}`;
    // The donut already has its total in the middle.
    return this.kind() === 'pie' ? `${this.total()} ${this.unit()}` : '';
  });
}
