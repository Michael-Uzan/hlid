import type { FinishReason } from '../types/llm';

export const PROVIDER = {
  anthropic: 'anthropic',
  openaiCompat: 'openai-compat',
} as const;

export const FINISH_REASON = {
  toolUse: 'tool_use',
  endTurn: 'end_turn',
  maxTokens: 'max_tokens',
  refusal: 'refusal',
  other: 'other',
} as const;

// Ollama and LM Studio ignore the key, but the OpenAI SDK refuses to start without one.
export const PLACEHOLDER_API_KEY = 'not-needed';

// Provider-native stop reason → our FinishReason. Unknown values fall back to `other`.
export const ANTHROPIC_FINISH_REASON: Partial<Record<string, FinishReason>> = {
  tool_use: FINISH_REASON.toolUse,
  end_turn: FINISH_REASON.endTurn,
  max_tokens: FINISH_REASON.maxTokens,
  refusal: FINISH_REASON.refusal,
};

export const OPENAI_FINISH_REASON: Partial<Record<string, FinishReason>> = {
  tool_calls: FINISH_REASON.toolUse,
  stop: FINISH_REASON.endTurn,
  length: FINISH_REASON.maxTokens,
  content_filter: FINISH_REASON.refusal,
};
