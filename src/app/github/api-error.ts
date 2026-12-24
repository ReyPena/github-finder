import { HttpErrorResponse } from '@angular/common/http';

export type ApiErrorKind = 'not-found' | 'rate-limit' | 'offline' | 'other';

export class ApiError extends Error {
  override readonly name = 'ApiError';

  constructor(
    readonly kind: ApiErrorKind,
    /** When a rate limit ends, if GitHub said. */
    readonly retryAt: Date | null = null,
  ) {
    super(`GitHub request failed: ${kind}`);
  }

  static from(error: unknown): ApiError {
    if (error instanceof ApiError) return error;
    if (!(error instanceof HttpErrorResponse)) return new ApiError('other');
    if (error.status === 0) return new ApiError('offline');
    if (error.status === 404) return new ApiError('not-found');
    if (isRateLimit(error)) return new ApiError('rate-limit', retryTime(error));
    return new ApiError('other');
  }
}

/** GitHub also uses 403 for blocked repositories, so the status alone is not enough. */
function isRateLimit(error: HttpErrorResponse): boolean {
  if (error.status === 429) return true;
  if (error.status !== 403) return false;
  const message: unknown = error.error?.message;
  return (
    error.headers.get('x-ratelimit-remaining') === '0' ||
    error.headers.has('retry-after') ||
    (typeof message === 'string' && /rate limit/i.test(message))
  );
}

function retryTime({ headers }: HttpErrorResponse): Date | null {
  const wait = Number(headers.get('retry-after'));
  if (wait > 0) return new Date(Date.now() + wait * 1000);
  const reset = Number(headers.get('x-ratelimit-reset'));
  return reset > 0 ? new Date(reset * 1000) : null;
}
