import type Anthropic from '@anthropic-ai/sdk';
import type OpenAI from 'openai';
import { describe, expect, it } from 'vitest';
import { fromAnthropicResponse, toAnthropicMessage } from '../src/providers/anthropicMapping';
import { fromOpenAIResponse } from '../src/providers/openaiMapping';
import { toProviderError } from '../src/providers/providerError';

const anthropicResponse = {
  stop_reason: 'tool_use',
  content: [
    { type: 'thinking', thinking: '', signature: 'sig' },
    { type: 'text', text: 'Listing the root.' },
    { type: 'tool_use', id: 'tu_1', name: 'list_dir', input: { path: '.' } },
  ],
  usage: { input_tokens: 100, output_tokens: 20, cache_read_input_tokens: 80, cache_creation_input_tokens: 0 },
} as unknown as Anthropic.Message;

const openaiCompletion = (args: string): OpenAI.Chat.ChatCompletion =>
  ({
    choices: [
      {
        finish_reason: 'tool_calls',
        message: {
          role: 'assistant',
          content: 'Listing the root.',
          tool_calls: [{ id: 'tu_1', type: 'function', function: { name: 'list_dir', arguments: args } }],
        },
      },
    ],
    usage: { prompt_tokens: 100, completion_tokens: 20 },
  }) as unknown as OpenAI.Chat.ChatCompletion;

describe('provider adapters share one normalized contract', () => {
  it('maps the same tool call identically from both providers', () => {
    const fromAnthropic = fromAnthropicResponse(anthropicResponse);
    const fromOpenAI = fromOpenAIResponse(openaiCompletion('{"path":"."}'));
    const expected = { text: 'Listing the root.', finishReason: 'tool_use' };

    expect(fromAnthropic).toMatchObject(expected);
    expect(fromOpenAI).toMatchObject(expected);
    expect(fromAnthropic.toolCalls).toEqual(fromOpenAI.toolCalls);
  });

  it('flags malformed tool arguments instead of throwing', () => {
    const [call] = fromOpenAIResponse(openaiCompletion('{"path": ".')).toolCalls;

    expect(call).toMatchObject({ name: 'list_dir', input: undefined });
    expect(call?.parseError).toMatch(/not valid JSON/);
  });

  it('replays the assistant turn verbatim, thinking block included', () => {
    const response = fromAnthropicResponse(anthropicResponse);
    const replayed = toAnthropicMessage({ role: 'assistant', text: response.text, toolCalls: response.toolCalls, raw: response.raw });

    expect(replayed.content).toBe(anthropicResponse.content);
  });
});

describe('toProviderError', () => {
  class FakeConnectionError extends Error {
  }
  const guards = {
    isApiError: (e: unknown): e is { status: number; headers: Headers; message: string } =>
      typeof e === 'object' && e !== null && 'status' in e,
    isConnectionError: (e: unknown): boolean => e instanceof FakeConnectionError,
  };

  it('keeps the status and reads retry-after seconds', () => {
    const sdkError = { status: 429, headers: new Headers({ 'retry-after': '3' }), message: 'rate limited' };

    expect(toProviderError(sdkError, guards)).toMatchObject({ status: 429, retryAfterMs: 3000 });
  });

  it('marks connection failures as network errors (retryable)', () => {
    expect(toProviderError(new FakeConnectionError('ECONNRESET'), guards)).toMatchObject({ isNetworkError: true });
  });

  it('does not mark local failures (missing API key) as network errors', () => {
    expect(toProviderError(new Error('Could not resolve authentication'), guards)).toMatchObject({
      status: undefined,
      isNetworkError: false,
    });
  });
});
