import type OpenAI from 'openai';
import { FINISH_REASON, OPENAI_FINISH_REASON } from '../consts/providers';
import type { ChatMessage, LlmResponse, ToolCall, ToolDefinition } from '../types/llm';
import { LlmProviderError } from '../utils/errors';

export const toOpenAITool = (tool: ToolDefinition): OpenAI.Chat.ChatCompletionTool => ({
  type: 'function',
  function: { name: tool.name, description: tool.description, parameters: tool.inputSchema },
});

// One tool_results message becomes N "tool" messages in the OpenAI format.
export function toOpenAIMessages(message: ChatMessage): OpenAI.Chat.ChatCompletionMessageParam[] {
  if (message.role === 'user') {
    return [{ role: 'user', content: message.content }];
  }
  if (message.role === 'assistant') {
    return [message.raw as OpenAI.Chat.ChatCompletionMessageParam];
  }

  return message.results.map((r) => ({ role: 'tool', tool_call_id: r.toolCallId, content: r.content }));
}

// Weak models often send broken JSON. Keep the call, flag it, let the loop feed the error back.
function parseToolCall(id: string, name: string, args: string): ToolCall {
  try {
    return { id, name, input: JSON.parse(args) as unknown };
  } catch (error) {
    const reason = error instanceof Error ? error.message : 'unknown';

    return { id, name, input: undefined, parseError: `Arguments are not valid JSON: ${reason}` };
  }
}

export function fromOpenAIResponse(completion: OpenAI.Chat.ChatCompletion): LlmResponse {
  const choice = completion.choices[0];
  if (!choice) {
    throw new LlmProviderError('Provider returned no choices');
  }
  const toolCalls = (choice.message.tool_calls ?? [])
    .filter((c) => c.type === 'function')
    .map((c) => parseToolCall(c.id, c.function.name, c.function.arguments));
  const finishReason = OPENAI_FINISH_REASON[choice.finish_reason] ?? FINISH_REASON.other;
  const usage = {
    inputTokens: completion.usage?.prompt_tokens ?? 0,
    outputTokens: completion.usage?.completion_tokens ?? 0,
    cacheReadTokens: completion.usage?.prompt_tokens_details?.cached_tokens ?? 0,
    cacheWriteTokens: 0,
  };
  const text = choice.message.content ?? '';

  return { text, toolCalls, finishReason, usage, raw: choice.message };
}
