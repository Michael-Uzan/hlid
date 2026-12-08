import { PROVIDER } from '../consts/providers';
import type { Config } from '../types/config';
import type { LlmProvider } from '../types/llm';
import { AnthropicProvider } from './anthropic';
import { OpenAICompatProvider } from './openaiCompat';

// The only place that knows concrete providers. Adding one = one file + one case here.
export function createProvider(config: Pick<Config, 'provider' | 'model' | 'baseUrl'>): LlmProvider {
  switch (config.provider) {
    case PROVIDER.anthropic:
      return new AnthropicProvider(config.model);
    case PROVIDER.openaiCompat:
      return new OpenAICompatProvider(config.model, config.baseUrl);
  }
}
