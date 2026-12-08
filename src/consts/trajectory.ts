export const TRAJECTORY_EVENT = {
  runStart: 'run_start',
  preScan: 'pre_scan',
  llmRequest: 'llm_request',
  llmResponse: 'llm_response',
  llmError: 'llm_error',
  toolCall: 'tool_call',
  toolResult: 'tool_result',
  validationResult: 'validation_result',
  stopCondition: 'stop_condition',
  renderOutput: 'render_output',
} as const;

export const CALL_KIND = {
  llm: 'llm',
  tool: 'tool',
} as const;
