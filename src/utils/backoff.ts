import { BACKOFF } from '../consts/http';

// Exponential (1s, 2s, 4s… capped) with jitter, so many clients don't retry in lockstep.
// A server-sent retry-after always wins: it knows better than our guess.
export function backoffDelayMs(attempt: number, retryAfterMs?: number): number {
  if (retryAfterMs !== undefined) {
    return retryAfterMs;
  }
  const exponential = Math.min(BACKOFF.maxMs, BACKOFF.baseMs * 2 ** (attempt - 1));
  const jitter = Math.random() * exponential * 0.5;

  return Math.round(exponential * 0.5 + jitter);
}

export const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
