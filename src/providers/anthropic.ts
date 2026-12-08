import Anthropic from '@anthropic-ai/sdk';
import { PROVIDER } from '../consts/providers';
import type { LlmProvider, LlmRequest, LlmResponse } from '../types/llm';
import { fromAnthropicResponse, toAnthropicMessage, toAnthropicTool } from './anthropicMapping';
import { toProviderError } from './providerError';

const errorGuards = {
  isApiError: (e: unknown): e is InstanceType<typeof Anthropic.APIError> => e instanceof Anthropic.APIError,
  isConnectionError: (e: unknown): boolean => e instanceof Anthropic.APIConnectionError,
};

export class AnthropicProvider implements LlmProvider {
  readonly name = PROVIDER.anthropic;
  private readonly client: Anthropic;

  constructor(readonly model: string) {
    // maxRetries 0: our own retry loop handles 429/5xx so every attempt lands in the trajectory.
    this.client = new Anthropic({ maxRetries: 0 });
  }

  async complete(request: LlmRequest): Promise<LlmResponse> {
    try {
      const response = await this.client.messages.create({
        model: this.model,
        max_tokens: request.maxOutputTokens,
        system: request.system,
        tools: request.tools.map(toAnthropicTool),
        messages: request.messages.map(toAnthropicMessage),
        cache_control: { type: 'ephemeral' }, // history only grows, so each call reuses the cached prefix
      });

      return fromAnthropicResponse(response);
    } catch (error) {
      throw toProviderError(error, errorGuards);
    }
  }
}
