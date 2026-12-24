import { HttpErrorResponse } from '@angular/common/http';

export type ApiErrorKind =
  | 'not-found'
  /** The hourly allowance is used up. */
  | 'rate-limit'
  /** GitHub's secondary limit: too many requests in a short time. */
  | 'slow-down'
  | 'offline'
  | 'other';

/** GitHub asks clients to wait this long after a secondary limit that names no time. */
const SLOW_DOWN_WAIT = 60_000;

export class ApiError extends Error {
  override readonly name = 'ApiError';

  constructor(
    readonly kind: ApiErrorKind,
    /** When to try again after hitting a limit, if known. */
    readonly retryAt: Date | null = null,
  ) {
    super(`GitHub request failed: ${kind}`);
  }

  static from(error: unknown): ApiError {
    if (error instanceof ApiError) return error;
    if (!(error instanceof HttpErrorResponse)) return new ApiError('other');
    if (error.status === 0) return new ApiError('offline');
    if (error.status === 404) return new ApiError('not-found');
    if (isLimit(error)) {
      const hourly = error.headers.get('x-ratelimit-remaining') === '0';
      return new ApiError(hourly ? 'rate-limit' : 'slow-down', retryTime(error, hourly));
    }
    return new ApiError('other');
  }
}

/** GitHub also uses 403 for blocked repositories, so the status alone is not enough. */
function isLimit(error: HttpErrorResponse): boolean {
  if (error.status === 429) return true;
  if (error.status !== 403) return false;
  const message: unknown = error.error?.message;
  return (
    error.headers.get('x-ratelimit-remaining') === '0' ||
    error.headers.has('retry-after') ||
    (typeof message === 'string' && /rate limit/i.test(message))
  );
}

function retryTime({ headers }: HttpErrorResponse, hourly: boolean): Date | null {
  const wait = Number(headers.get('retry-after'));
  if (wait > 0) return new Date(Date.now() + wait * 1000);
  if (!hourly) return new Date(Date.now() + SLOW_DOWN_WAIT);
  const reset = Number(headers.get('x-ratelimit-reset'));
  return reset > 0 ? new Date(reset * 1000) : null;
}
