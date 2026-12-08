import OpenAI from 'openai';
import { PLACEHOLDER_API_KEY, PROVIDER } from '../consts/providers';
import type { LlmProvider, LlmRequest, LlmResponse } from '../types/llm';
import { fromOpenAIResponse, toOpenAIMessages, toOpenAITool } from './openaiMapping';
import { toProviderError } from './providerError';

const errorGuards = {
  isApiError: (e: unknown): e is InstanceType<typeof OpenAI.APIError> => e instanceof OpenAI.APIError,
  isConnectionError: (e: unknown): boolean => e instanceof OpenAI.APIConnectionError,
};

// Any server speaking the OpenAI Chat Completions format: OpenAI, OpenRouter, Ollama, LM Studio, Groq.
export class OpenAICompatProvider implements LlmProvider {
  readonly name = PROVIDER.openaiCompat;
  private readonly client: OpenAI;

  constructor(
    readonly model: string,
    baseURL: string | undefined,
  ) {
    const apiKey = process.env.OPENAI_API_KEY ?? PLACEHOLDER_API_KEY;
    this.client = new OpenAI({ apiKey, baseURL, maxRetries: 0 });
  }

  async complete(request: LlmRequest): Promise<LlmResponse> {
    const system = { role: 'system' as const, content: request.system };
    const messages = [system, ...request.messages.flatMap(toOpenAIMessages)];

    try {
      const completion = await this.client.chat.completions.create({
        model: this.model,
        // Deprecated by OpenAI in favour of max_completion_tokens, which Ollama/LM Studio don't support.
        // eslint-disable-next-line @typescript-eslint/no-deprecated
        max_tokens: request.maxOutputTokens,
        tools: request.tools.map(toOpenAITool),
        messages,
      });

      return fromOpenAIResponse(completion);
    } catch (error) {
      throw toProviderError(error, errorGuards);
    }
  }
}
