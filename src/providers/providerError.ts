import type { SdkErrorGuards } from '../types/errors';
import { LlmProviderError } from '../utils/errors';

const parseRetryAfterMs = (headers: Headers | undefined): number | undefined => {
  const ms = Number(headers?.get('retry-after-ms'));
  if (ms > 0) {
    return ms;
  }
  const value = headers?.get('retry-after');
  if (!value) {
    return undefined;
  }
  const seconds = Number(value);
  if (!Number.isNaN(seconds)) {
    return seconds * 1000;
  }
  const date = Date.parse(value); // retry-after may also be an HTTP date

  return Number.isNaN(date) ? undefined : Math.max(0, date - Date.now());
};

// Order matters: in both SDKs the connection error is a subclass of the API error.
export function toProviderError(error: unknown, guards: SdkErrorGuards): LlmProviderError {
  if (guards.isConnectionError(error)) {
    const message = error instanceof Error ? error.message : 'Connection failed';

    return new LlmProviderError(message, { isNetworkError: true });
  }
  if (guards.isApiError(error)) {
    const retryAfterMs = parseRetryAfterMs(error.headers);

    return new LlmProviderError(error.message, { status: error.status, retryAfterMs });
  }
  const message = error instanceof Error ? error.message : String(error);

  return new LlmProviderError(message); // local failure (e.g. missing API key): never retried
}
