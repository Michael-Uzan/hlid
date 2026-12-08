import type { ChatMessage } from './llm';
import type { AttackSurface, Observation, StopReason } from './report';

export interface ReadLogEntry {
  path: string;
  startLine: number;
  endLine: number;
  callId: string; // the read_file call that returned these lines
  lines: string[]; // exactly what the model was shown, lines[0] = startLine
}

export interface StopDecision {
  reason: StopReason;
  detail: string;
}

// Everything the agent knows so far. Owned by the loop; tools only append.
export interface AgentState {
  step: number;
  startedAtMs: number;
  messages: ChatMessage[];
  readLog: ReadLogEntry[];
  observations: Observation[];
  attackSurface: AttackSurface | null;
  checkedAreas: string[];
  costUsd: number;
  costKnown: boolean;
  failures: string[];
  consecutiveInvalidTurns: number; // bad tool args or no tool call; reset by a clean turn
  wrapUpSent: boolean;
  loggedMessageCount: number; // messages already written to the trajectory
  pendingStop: StopDecision | null; // set by submit_report or a fatal model reply
  stop: StopDecision | null;
}
