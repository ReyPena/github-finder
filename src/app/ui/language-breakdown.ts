import { Component, computed, input, signal } from '@angular/core';
import { formatBytes, formatShare, LanguageRow } from '../github/languages';
import { LanguageChart } from './language-chart';

/** The two language charts and the table that is both their legend and their data. */
@Component({
  selector: 'app-language-breakdown',
  imports: [LanguageChart],
  template: `
    @if (hasBytes()) {
      <app-language-chart
        kind="pie"
        heading="Code written"
        [slices]="byteSlices()"
        [total]="totalBytes()"
        unit="of code"
        [(active)]="active"
      />
    }
    @if (totalRepos()) {
      <app-language-chart
        kind="donut"
        heading="Main language of each repository"
        [slices]="repoSlices()"
        [total]="'' + totalRepos()"
        [unit]="totalRepos() === 1 ? 'repository' : 'repositories'"
        [(active)]="active"
      />
    }
    <table>
      <thead>
        <tr>
          <th scope="col">Language</th>
          @if (hasBytes()) {
            <th scope="col">Code</th>
          }
          <th scope="col">Repos</th>
        </tr>
      </thead>
      <tbody>
        @for (row of rows(); track row.name) {
          <tr
            [class.active]="active() === row.name"
            (pointerenter)="active.set(row.name)"
            (pointerleave)="active.set(null)"
          >
            <th scope="row">
              <span class="name"
                ><span class="swatch" [style.background]="row.color"></span>{{ row.name }}</span
              >
            </th>
            @if (hasBytes()) {
              <td>{{ share(row.byteShare) }}</td>
            }
            <td>{{ row.repos }}</td>
          </tr>
        }
      </tbody>
    </table>
  `,
  styles: `
    :host {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr));
      gap: 2.5rem 3rem;
      align-items: start;
    }
    table {
      border-collapse: collapse;
      width: 100%;
    }
    th,
    td {
      padding: 0.4rem 0.5rem;
      text-align: right;
      font-weight: 400;
      font-variant-numeric: tabular-nums;
    }
    th:first-child {
      text-align: left;
    }
    thead th {
      color: var(--soft);
      border-bottom: 1px solid var(--line);
    }
    .active {
      background: var(--mist);
    }
    .name {
      display: flex;
      align-items: center;
      gap: 0.6rem;
    }
    .swatch {
      flex: none;
      width: 0.8rem;
      height: 0.8rem;
      border-radius: 50%;
    }
  `,
})
export class LanguageBreakdown {
  readonly rows = input.required<LanguageRow[]>();

  protected readonly active = signal<string | null>(null);
  protected readonly share = formatShare;

  private readonly byteCount = computed(() => this.rows().reduce((n, row) => n + row.bytes, 0));
  protected readonly hasBytes = computed(() => this.byteCount() > 0);
  protected readonly totalBytes = computed(() => formatBytes(this.byteCount()));
  protected readonly totalRepos = computed(() => this.rows().reduce((n, r) => n + r.repos, 0));

  protected readonly byteSlices = computed(() =>
    this.rows().map(({ name, color, bytes, byteShare }) => ({
      name,
      color,
      share: byteShare,
      label: `${formatShare(byteShare)}, ${formatBytes(bytes)}`,
    })),
  );

  protected readonly repoSlices = computed(() =>
    this.rows().map(({ name, color, repos, repoShare }) => ({
      name,
      color,
      share: repoShare,
      label: `${formatShare(repoShare)}, ${repos} ${repos === 1 ? 'repository' : 'repositories'}`,
    })),
  );
}
