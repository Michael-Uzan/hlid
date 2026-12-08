import { RETRYABLE_STATUS } from '../consts/http';
import { TRAJECTORY_EVENT } from '../consts/trajectory';
import type { LlmProvider, LlmRequest } from '../types/llm';
import type { RetryOptions, RetryOutcome } from '../types/retry';
import { backoffDelayMs, sleep as realSleep } from '../utils/backoff';
import { LlmProviderError } from '../utils/errors';

const asProviderError = (error: unknown): LlmProviderError =>
  error instanceof LlmProviderError ? error : new LlmProviderError(String(error));

const isRetryable = (error: LlmProviderError): boolean =>
  error.isNetworkError || (error.status !== undefined && RETRYABLE_STATUS.has(error.status));

export async function callLlmWithRetry(
  provider: LlmProvider,
  request: LlmRequest,
  options: RetryOptions,
): Promise<RetryOutcome> {
  const { maxHttpRetries, deadlineMs, step, callId, trajectory, sleep = realSleep } = options;

  for (let attempt = 1; ; attempt++) {
    const started = Date.now();
    try {
      const response = await provider.complete(request);

      return { response, attempts: attempt, latencyMs: Date.now() - started };
    } catch (caught) {
      const error = asProviderError(caught);
      const delayMs = backoffDelayMs(attempt, error.retryAfterMs);
      const hasRetriesLeft = attempt <= maxHttpRetries;
      const fitsDeadline = Date.now() + delayMs < deadlineMs;
      const willRetry = isRetryable(error) && hasRetriesLeft && fitsDeadline;

      trajectory.record({
        step,
        callId,
        type: TRAJECTORY_EVENT.llmError,
        attempt,
        latencyMs: Date.now() - started,
        payload: { message: error.message, status: error.status, isNetworkError: error.isNetworkError, willRetry, delayMs },
      });

      if (!willRetry) {
        throw error;
      }
      await sleep(delayMs);
    }
  }
}
