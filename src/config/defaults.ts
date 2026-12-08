import type { Config } from '../types/config';

export const DEFAULT_CONFIG: Omit<Config, 'workspace' | 'outFile'> = {
  budgetUsd: 2,
  provider: 'anthropic',
  model: 'claude-sonnet-5-5', // Haiku is 9x cheaper but failed the one-shot submit_report in 2/3 runs (see README)
  maxSteps: 20,
  maxHttpRetries: 5,
  maxValidationRetries: 3,
  maxLinesPerRead: 200,
  maxFileBytes: 1_000_000,
  maxOutputTokens: 4096,
  timeoutSec: 600,
  ignoredDirs: ['.git', 'node_modules', 'dist', 'build', '.venv', 'venv', '__pycache__', 'coverage'],
};
