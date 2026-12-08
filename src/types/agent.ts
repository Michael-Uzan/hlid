import type { ToolRegistry } from '../tools/registry';
import type { Config } from './config';
import type { LlmProvider, LlmResponse, ToolResult } from './llm';
import type { TrajectoryRecorder } from './trajectory';

export interface AgentDeps {
  config: Config;
  root: string; // realpath of the workspace
  provider: LlmProvider;
  registry: ToolRegistry;
  trajectory: TrajectoryRecorder;
}

export interface PreScan {
  fileCount: number;
  truncated: boolean;
  files: string[];
  manifests: string[];
  extensionCounts: Record<string, number>;
  skippedDirs: string[];
}

export type ValidationResult<T> = { ok: true; data: T } | { ok: false; error: string };

export interface LlmStepResult {
  response: LlmResponse;
  callId: string;
}

export interface DispatchResult {
  results: ToolResult[];
  anyInvalid: boolean;
}
