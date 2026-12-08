import { PRE_SCAN, WRAP_UP_BUDGET_SHARE, WRAP_UP_STEPS_LEFT } from '../consts/agent';
import { FINISH_REASON } from '../consts/providers';
import { STOP_REASON } from '../consts/stopReasons';
import { TRAJECTORY_EVENT } from '../consts/trajectory';
import { resolvePrice } from '../observability/cost';
import { openingPrompt } from '../prompts/openingPrompt';
import { noToolCallNudge } from '../prompts/validationFeedback';
import { wrapUpPrompt } from '../prompts/wrapUpPrompt';
import type { AgentDeps, LlmStepResult } from '../types/agent';
import type { Config } from '../types/config';
import type { AgentState, StopDecision } from '../types/state';
import type { TrajectoryRecorder } from '../types/trajectory';
import { checkLimits } from './checkLimits';
import { dispatchToolCalls } from './dispatchTool';
import { llmStep, worstCaseNextCallUsd } from './llmStep';
import { runPreScan } from './preScan';
import { createInitialState } from './state';

const stopRun = (state: AgentState, stop: StopDecision, trajectory: TrajectoryRecorder): void => {
  state.stop = stop;
  const payload = { ...stop, costUsd: state.costUsd, observations: state.observations.length };
  trajectory.record({ step: state.step, callId: 'stop', type: TRAJECTORY_EVENT.stopCondition, payload });
};

const maybeAddWrapUp = (state: AgentState, config: Config): void => {
  const stepsLeft = config.maxSteps - state.step;
  const nearBudget = state.costUsd >= config.budgetUsd * WRAP_UP_BUDGET_SHARE;
  if (state.wrapUpSent || (stepsLeft > WRAP_UP_STEPS_LEFT && !nearBudget)) {
    return;
  }
  state.messages.push({ role: 'user', content: wrapUpPrompt(stepsLeft) });
  state.wrapUpSent = true;
};

async function handleResponse({ response, callId }: LlmStepResult, deps: AgentDeps, state: AgentState): Promise<void> {
  const { text, toolCalls, raw, finishReason } = response;
  if (text || toolCalls.length > 0) {
    state.messages.push({ role: 'assistant', text, toolCalls, raw }); // an empty assistant turn is rejected by the API
  }
  if (finishReason === FINISH_REASON.refusal) {
    state.pendingStop = { reason: STOP_REASON.error, detail: 'Model refused to continue' };

    return;
  }
  if (toolCalls.length === 0) {
    state.consecutiveInvalidTurns += 1;
    state.messages.push({ role: 'user', content: noToolCallNudge(finishReason === FINISH_REASON.maxTokens) });

    return;
  }
  const { results, anyInvalid } = await dispatchToolCalls(toolCalls, deps, state, callId);
  state.messages.push({ role: 'tool_results', results });
  state.consecutiveInvalidTurns = anyInvalid ? state.consecutiveInvalidTurns + 1 : 0;
}

// The single orchestrator (Req 3): limits → LLM → tools → state, until something says stop.
export async function runAgent(deps: AgentDeps): Promise<AgentState> {
  const { config, trajectory, provider } = deps;
  const price = resolvePrice(config.model, config.priceOverride);
  const state = createInitialState(Date.now(), price.known);
  const runInfo = { provider: provider.name, model: provider.model, budgetUsd: config.budgetUsd, maxSteps: config.maxSteps, costKnown: price.known, tools: deps.registry.names() };
  trajectory.record({ step: 0, callId: 'run', type: TRAJECTORY_EVENT.runStart, payload: runInfo });

  // Never throws: an unexpected crash becomes a stop with whatever partial state exists.
  try {
    const preScan = await runPreScan(deps.root, config.ignoredDirs);
    const preScanPayload = { ...preScan, files: preScan.files.slice(0, PRE_SCAN.maxListedInPrompt) };
    trajectory.record({ step: 0, callId: 'pre-scan', type: TRAJECTORY_EVENT.preScan, payload: preScanPayload });
    state.messages.push({ role: 'user', content: openingPrompt(preScan, config.maxSteps) });

    while (true) {
      const stop = state.pendingStop ?? checkLimits(state, config, worstCaseNextCallUsd(state, deps, price), Date.now());
      if (stop) {
        stopRun(state, stop, trajectory);
        break;
      }
      maybeAddWrapUp(state, config);
      const step = await llmStep(deps, state, price);
      if (!step) {
        stopRun(state, { reason: STOP_REASON.error, detail: state.failures.at(-1) ?? 'LLM call failed' }, trajectory);
        break;
      }
      await handleResponse(step, deps, state);
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    state.failures.push(`Unexpected error: ${message}`);
    stopRun(state, { reason: STOP_REASON.error, detail: `Unexpected error: ${message}` }, trajectory);
  }

  return state;
}
