import { CALL_KIND, TRAJECTORY_EVENT } from '../consts/trajectory';
import { computeCostUsd, estimateWorstCaseCostUsd } from '../observability/cost';
import { SYSTEM_PROMPT } from '../prompts/systemPrompt';
import type { AgentDeps, LlmStepResult } from '../types/agent';
import type { PriceLookup } from '../types/cost';
import type { ChatMessage, LlmRequest, LlmUsage } from '../types/llm';
import type { AgentState } from '../types/state';
import { estimateInputTokens } from '../utils/estimateTokens';
import { callLlmWithRetry } from './callLlmWithRetry';
import { deadlineOf } from './checkLimits';

// Uncached + cache read + cache write: what the model actually saw.
const totalInputTokens = (usage: LlmUsage): number =>
  usage.inputTokens + usage.cacheReadTokens + usage.cacheWriteTokens;

const buildRequest = (state: AgentState, deps: AgentDeps): LlmRequest => ({
  system: SYSTEM_PROMPT,
  messages: state.messages,
  tools: deps.registry.definitions,
  maxOutputTokens: deps.config.maxOutputTokens,
});

// Assistant turns are already logged as llm_response; log only the inputs added since the last call.
const newInputs = (state: AgentState): ChatMessage[] =>
  state.messages.slice(state.loggedMessageCount).filter((m) => m.role !== 'assistant');

export function worstCaseNextCallUsd(state: AgentState, deps: AgentDeps, price: PriceLookup): number {
  const { maxOutputTokens, ...sizedPart } = buildRequest(state, deps);

  return estimateWorstCaseCostUsd(estimateInputTokens(sizedPart), maxOutputTokens, price.price);
}

export async function llmStep(deps: AgentDeps, state: AgentState, price: PriceLookup): Promise<LlmStepResult | null> {
  const { config, provider, trajectory } = deps;
  state.step += 1;
  const step = state.step;
  const callId = trajectory.newCallId(CALL_KIND.llm);
  const request = buildRequest(state, deps);
  const requestPayload = { model: provider.model, messageCount: request.messages.length, newInputs: newInputs(state) };

  trajectory.record({ step, callId, type: TRAJECTORY_EVENT.llmRequest, payload: requestPayload });
  state.loggedMessageCount = state.messages.length;

  try {
    const retryOptions = { maxHttpRetries: config.maxHttpRetries, deadlineMs: deadlineOf(state, config), step, callId, trajectory };
    const { response, attempts, latencyMs } = await callLlmWithRetry(provider, request, retryOptions);
    const costUsd = computeCostUsd(response.usage, price.price);
    state.costUsd += costUsd;
    const { raw, ...loggable } = response;

    trajectory.record({
      step,
      callId,
      type: TRAJECTORY_EVENT.llmResponse,
      attempt: attempts,
      latencyMs,
      tokensIn: totalInputTokens(response.usage),
      tokensOut: response.usage.outputTokens,
      costUsd,
      payload: { ...loggable, costKnown: price.known, runCostUsd: state.costUsd },
    });

    return { response, callId };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    state.failures.push(`LLM call ${callId} failed: ${message}`);

    return null;
  }
}
