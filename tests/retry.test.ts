import { describe, expect, it } from 'vitest';
import { callLlmWithRetry } from '../src/agent/callLlmWithRetry';
import type { LlmProvider, LlmResponse } from '../src/types/llm';
import type { TrajectoryEventInput } from '../src/types/trajectory';
import { LlmProviderError } from '../src/utils/errors';

const okResponse: LlmResponse = {
  text: 'done',
  toolCalls: [],
  finishReason: 'end_turn',
  usage: { inputTokens: 1, outputTokens: 1, cacheReadTokens: 0, cacheWriteTokens: 0 },
  raw: [],
};

// Fails with each queued error in turn, then succeeds.
const flakyProvider = (failures: LlmProviderError[]): LlmProvider & { calls: number } => ({
  name: 'anthropic',
  model: 'fake',
  calls: 0,
  complete() {
    this.calls += 1;
    const failure = failures.shift();

    return failure ? Promise.reject(failure) : Promise.resolve(okResponse);
  },
});

const setup = (failures: LlmProviderError[], maxHttpRetries = 5) => {
  const events: TrajectoryEventInput[] = [];
  const sleeps: number[] = [];
  const provider = flakyProvider(failures);
  const run = () =>
    callLlmWithRetry(provider, { system: '', messages: [], tools: [], maxOutputTokens: 10 }, {
      maxHttpRetries,
      deadlineMs: Date.now() + 600_000,
      step: 1,
      callId: 'llm-1',
      trajectory: { newCallId: () => 'x', record: (e) => events.push(e) },
      sleep: (ms) => {
        sleeps.push(ms);

        return Promise.resolve();
      },
    });

  return { provider, events, sleeps, run };
};

describe('callLlmWithRetry', () => {
  it('retries 429 and 5xx with backoff, honouring retry-after, then succeeds', async () => {
    const { run, events, sleeps } = setup([
      new LlmProviderError('rate limited', { status: 429, retryAfterMs: 2000 }),
      new LlmProviderError('overloaded', { status: 529 }),
    ]);

    const outcome = await run();

    expect(outcome.attempts).toBe(3);
    expect(sleeps[0]).toBe(2000);
    expect(events.map((e) => [e.type, e.attempt, e.payload.willRetry])).toEqual([
      ['llm_error', 1, true],
      ['llm_error', 2, true],
    ]);
  });

  it('fails fast on 401: one attempt, no sleep', async () => {
    const { run, provider, sleeps } = setup([new LlmProviderError('bad key', { status: 401 })]);

    await expect(run()).rejects.toMatchObject({ status: 401 });
    expect(provider.calls).toBe(1);
    expect(sleeps).toEqual([]);
  });

  it('gives up after maxHttpRetries', async () => {
    const outage = () => new LlmProviderError('down', { status: 503 });
    const { run, provider } = setup([outage(), outage(), outage()], 2);

    await expect(run()).rejects.toMatchObject({ status: 503 });
    expect(provider.calls).toBe(3);
  });
});
