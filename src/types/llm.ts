import type { FINISH_REASON } from '../consts/providers';
import type { ProviderName } from './config';

export interface ToolDefinition {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>; // JSON Schema
}

export interface ToolCall {
  id: string;
  name: string;
  input: unknown; // not validated yet: the loop runs Zod on it
  parseError?: string; // set when the model sent arguments that are not valid JSON
}

export interface ToolResult {
  toolCallId: string;
  content: string;
  isError: boolean;
}

// `raw` is the provider's own assistant message, replayed verbatim on the next call.
// Anthropic requires thinking blocks to be sent back unchanged, so we can't rebuild it.
export type ChatMessage =
  | { role: 'user'; content: string }
  | { role: 'assistant'; text: string; toolCalls: ToolCall[]; raw: unknown }
  | { role: 'tool_results'; results: ToolResult[] };

export interface LlmRequest {
  system: string;
  messages: ChatMessage[];
  tools: ToolDefinition[];
  maxOutputTokens: number;
}

export type FinishReason = (typeof FINISH_REASON)[keyof typeof FINISH_REASON];

export interface LlmUsage {
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
  cacheWriteTokens: number;
}

export interface LlmResponse {
  text: string;
  toolCalls: ToolCall[];
  finishReason: FinishReason;
  usage: LlmUsage;
  raw: unknown;
}

export interface LlmProvider {
  readonly name: ProviderName;
  readonly model: string;
  complete(request: LlmRequest): Promise<LlmResponse>;
}
