import { STOP_REASON } from '../consts/stopReasons';
import type { Config } from '../types/config';
import type { AgentState, StopDecision } from '../types/state';

export const deadlineOf = (state: AgentState, config: Config): number =>
  state.startedAtMs + config.timeoutSec * 1000;

// Checked before every LLM call. Budget uses the worst case of the NEXT call,
// so we never start a call that could push spend over the limit.
export function checkLimits(
  state: AgentState,
  config: Config,
  nextCallWorstCaseUsd: number,
  nowMs: number,
): StopDecision | null {
  if (nowMs >= deadlineOf(state, config)) {
    return { reason: STOP_REASON.timeout, detail: `Run exceeded ${config.timeoutSec}s` };
  }
  if (state.step >= config.maxSteps) {
    return { reason: STOP_REASON.maxSteps, detail: `Reached ${config.maxSteps} steps` };
  }
  const projected = state.costUsd + nextCallWorstCaseUsd;
  if (projected > config.budgetUsd) {
    const detail = `Spent $${state.costUsd.toFixed(4)}; next call could cost up to $${nextCallWorstCaseUsd.toFixed(4)} (budget $${config.budgetUsd})`;

    return { reason: STOP_REASON.budget, detail };
  }
  if (state.consecutiveInvalidTurns > config.maxValidationRetries) {
    const detail = `Model produced ${state.consecutiveInvalidTurns} invalid turns in a row`;

    return { reason: STOP_REASON.error, detail };
  }

  return null;
}
