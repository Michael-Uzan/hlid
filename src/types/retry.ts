import type { LlmResponse } from './llm';
import type { TrajectoryRecorder } from './trajectory';

export interface RetryOptions {
  maxHttpRetries: number;
  deadlineMs: number; // epoch ms; never sleep past the run timeout
  step: number;
  callId: string;
  trajectory: TrajectoryRecorder;
  sleep?: (ms: number) => Promise<void>; // injectable so tests don't really wait
}

export interface RetryOutcome {
  response: LlmResponse;
  attempts: number;
  latencyMs: number; // of the successful attempt
}
