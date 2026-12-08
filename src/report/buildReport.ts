import { REPORT_NOTE } from '../consts/reportNotes';
import { STOP_REASON } from '../consts/stopReasons';
import { ReportSchema } from '../schemas/report';
import type { Config } from '../types/config';
import type { LlmProvider } from '../types/llm';
import type { Report } from '../types/report';
import type { AgentState } from '../types/state';
import { validateWithSchema } from '../validation/validateWithSchema';

const runNotes = (state: AgentState): string[] => {
  const notes = [...state.failures];
  const completed = state.stop?.reason === STOP_REASON.completed;
  if (!completed && state.attackSurface) {
    notes.push(REPORT_NOTE.partialAttackSurface);
  }
  if (!completed && !state.attackSurface) {
    notes.push(REPORT_NOTE.noAttackSurface);
  }
  if (!state.costKnown) {
    notes.push(REPORT_NOTE.unknownCost);
  }

  return notes;
};

// AgentState → Report, then validated against the same schema readers rely on.
// A schema failure here is a bug in Hlid, so it throws instead of writing a broken report.
export function buildReport(state: AgentState, config: Config, provider: LlmProvider): Report {
  const stop = state.stop ?? { reason: STOP_REASON.error, detail: REPORT_NOTE.noStopDecision };
  const candidate = {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    workspace: config.workspace, // as the user typed it: readable, and no local home path in shared reports
    attackSurface: state.attackSurface,
    observations: state.observations,
    checkedAreas: state.checkedAreas,
    stopMetadata: {
      stoppedReason: stop.reason,
      stopDetail: stop.detail,
      stepsExecuted: state.step,
      durationMs: Date.now() - state.startedAtMs,
      costUsd: state.costUsd,
      costKnown: state.costKnown,
      provider: provider.name,
      model: config.model,
      failures: runNotes(state),
    },
  };
  const validated = validateWithSchema(ReportSchema, candidate);
  if (!validated.ok) {
    throw new Error(`Internal error: report does not match its schema:\n${validated.error}`);
  }

  return validated.data;
}
