import { CHARS_PER_TOKEN_ESTIMATE } from '../consts/agent';
import type { LlmRequest } from '../types/llm';

// Rough, deliberately high. Used only for the pre-call budget check, never for billing.
export const estimateInputTokens = (request: Omit<LlmRequest, 'maxOutputTokens'>): number =>
  Math.ceil(JSON.stringify(request).length / CHARS_PER_TOKEN_ESTIMATE);
