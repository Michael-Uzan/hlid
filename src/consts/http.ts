// 408 timeout, 429 rate limit, 5xx server errors, 529 Anthropic "overloaded".
export const RETRYABLE_STATUS: ReadonlySet<number> = new Set([408, 429, 500, 502, 503, 504, 529]);

export const BACKOFF = {
  baseMs: 1000,
  maxMs: 30_000,
} as const;
