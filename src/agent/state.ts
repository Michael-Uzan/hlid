import type { AgentState } from '../types/state';

export const createInitialState = (nowMs: number, costKnown: boolean): AgentState => ({
  step: 0,
  startedAtMs: nowMs,
  messages: [],
  readLog: [],
  observations: [],
  attackSurface: null,
  checkedAreas: [],
  costUsd: 0,
  costKnown,
  failures: [],
  consecutiveInvalidTurns: 0,
  wrapUpSent: false,
  loggedMessageCount: 0,
  pendingStop: null,
  stop: null,
});
