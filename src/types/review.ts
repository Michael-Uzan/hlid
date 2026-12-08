import type { OutputPaths } from './cli';
import type { Config } from './config';
import type { LlmProvider } from './llm';
import type { Report } from './report';
import type { AgentState } from './state';
import type { TrajectoryRecorder } from './trajectory';

export interface ReviewOptions {
  config: Config;
  provider: LlmProvider;
  decorateTrajectory?: (recorder: TrajectoryRecorder) => TrajectoryRecorder; // e.g. console progress
}

export interface ReviewResult {
  report: Report;
  paths: OutputPaths;
  state: AgentState;
}
