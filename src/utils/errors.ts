import type { ProviderErrorDetails, ToolErrorCode } from '../types/errors';

// Expected tool failure: sent back to the model as text so it can adjust. Never crashes the run.
export class ToolError extends Error {
  constructor(
    readonly code: ToolErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'ToolError';
  }
}

// Any provider failure, normalized so the retry logic never needs to know which SDK threw it.
export class LlmProviderError extends Error {
  readonly status: number | undefined;
  readonly retryAfterMs: number | undefined;
  readonly isNetworkError: boolean;

  constructor(message: string, details: ProviderErrorDetails = {}) {
    super(message);
    this.name = 'LlmProviderError';
    this.status = details.status;
    this.retryAfterMs = details.retryAfterMs;
    this.isNetworkError = details.isNetworkError ?? false;
  }
}
