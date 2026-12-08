import { CALL_KIND, TRAJECTORY_EVENT } from '../consts/trajectory';
import { malformedJsonFeedback, unknownToolFeedback } from '../prompts/validationFeedback';
import type { AgentDeps, DispatchResult } from '../types/agent';
import type { ToolCall, ToolResult } from '../types/llm';
import type { AgentState } from '../types/state';
import type { ToolContext, ToolOutcome } from '../types/tool';

const resolveOutcome = async (call: ToolCall, deps: AgentDeps, ctx: ToolContext): Promise<ToolOutcome> => {
  if (call.parseError !== undefined) {
    return { content: malformedJsonFeedback(call.name, call.parseError), isError: true, invalidArgs: true };
  }
  const tool = deps.registry.get(call.name);
  if (!tool) {
    return { content: unknownToolFeedback(call.name, deps.registry.names()), isError: true, invalidArgs: true };
  }

  return tool.handle(call.input, ctx);
};

// Sequential on purpose: tools share state (readLog), and trajectory order = execution order.
// Every call gets a result, even invalid ones: the provider requires one per tool call.
export async function dispatchToolCalls(
  calls: ToolCall[],
  deps: AgentDeps,
  state: AgentState,
  llmCallId: string,
): Promise<DispatchResult> {
  const results: ToolResult[] = [];
  let anyInvalid = false;

  for (const call of calls) {
    const callId = deps.trajectory.newCallId(CALL_KIND.tool);
    const common = { step: state.step, callId, parentCallId: llmCallId };
    const ctx = { root: deps.root, config: deps.config, state, callId };

    deps.trajectory.record({ ...common, type: TRAJECTORY_EVENT.toolCall, payload: { name: call.name, input: call.input, parseError: call.parseError } });
    const started = Date.now();
    const outcome = await resolveOutcome(call, deps, ctx);
    deps.trajectory.record({ ...common, type: TRAJECTORY_EVENT.toolResult, latencyMs: Date.now() - started, payload: { name: call.name, ...outcome } });

    if (outcome.invalidArgs) {
      deps.trajectory.record({ ...common, type: TRAJECTORY_EVENT.validationResult, payload: { name: call.name, passed: false, errors: outcome.content } });
    }
    results.push({ toolCallId: call.id, content: outcome.content, isError: outcome.isError });
    anyInvalid ||= outcome.invalidArgs;
  }

  return { results, anyInvalid };
}
