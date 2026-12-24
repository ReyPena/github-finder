import { DatePipe } from '@angular/common';
import { Component, computed, input, output } from '@angular/core';
import { ApiError } from '../github/api-error';

@Component({
  selector: 'app-error-message',
  imports: [DatePipe],
  host: { role: 'alert' },
  template: `
    @switch (problem().kind) {
      @case ('not-found') {
        <p>
          <strong>No GitHub user is called "{{ login() }}".</strong> Check the spelling.
        </p>
      }
      @case ('rate-limit') {
        <p>
          <strong>GitHub's hourly limit is used up.</strong> It allows 60 requests an hour without
          signing in.
          @if (problem().retryAt; as time) {
            Try again after {{ time | date: 'shortTime' }}.
          } @else {
            Try again later.
          }
        </p>
      }
      @case ('slow-down') {
        <p>
          <strong>GitHub asked for a pause.</strong> It got too many requests in a short time.
          @if (problem().retryAt; as time) {
            Try again after {{ time | date: 'shortTime' }}.
          }
        </p>
      }
      @case ('offline') {
        <p><strong>GitHub could not be reached.</strong> Check your connection.</p>
      }
      @default {
        <p><strong>GitHub returned an error.</strong> This is usually temporary.</p>
      }
    }
    @if (problem().kind !== 'not-found') {
      <button type="button" class="button" (click)="retry.emit()">Try again</button>
    }
  `,
  styles: `
    :host {
      display: block;
    }
    p {
      margin: 0 0 0.75rem;
      max-width: 34rem;
    }
  `,
})
export class ErrorMessage {
  readonly error = input.required<unknown>();
  readonly login = input('');
  readonly retry = output();

  protected readonly problem = computed(() => ApiError.from(this.error()));
}
