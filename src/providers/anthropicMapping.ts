import type Anthropic from '@anthropic-ai/sdk';
import { ANTHROPIC_FINISH_REASON, FINISH_REASON } from '../consts/providers';
import type { ChatMessage, LlmResponse, ToolDefinition } from '../types/llm';

export const toAnthropicTool = (tool: ToolDefinition): Anthropic.Tool => ({
  name: tool.name,
  description: tool.description,
  input_schema: { type: 'object', ...tool.inputSchema },
});

export function toAnthropicMessage(message: ChatMessage): Anthropic.MessageParam {
  if (message.role === 'user') {
    return { role: 'user', content: message.content };
  }
  if (message.role === 'assistant') {
    return { role: 'assistant', content: message.raw as Anthropic.ContentBlockParam[] };
  }
  const content = message.results.map(
    (r): Anthropic.ToolResultBlockParam => ({
      type: 'tool_result',
      tool_use_id: r.toolCallId,
      content: r.content,
      is_error: r.isError,
    }),
  );

  return { role: 'user', content };
}

export function fromAnthropicResponse(response: Anthropic.Message): LlmResponse {
  const text = response.content
    .filter((b): b is Anthropic.TextBlock => b.type === 'text')
    .map((b) => b.text)
    .join('\n');
  const toolCalls = response.content
    .filter((b): b is Anthropic.ToolUseBlock => b.type === 'tool_use')
    .map((b) => ({ id: b.id, name: b.name, input: b.input }));
  const finishReason = ANTHROPIC_FINISH_REASON[response.stop_reason ?? ''] ?? FINISH_REASON.other;
  const usage = {
    inputTokens: response.usage.input_tokens,
    outputTokens: response.usage.output_tokens,
    cacheReadTokens: response.usage.cache_read_input_tokens ?? 0,
    cacheWriteTokens: response.usage.cache_creation_input_tokens ?? 0,
  };

  return { text, toolCalls, finishReason, usage, raw: response.content };
}
