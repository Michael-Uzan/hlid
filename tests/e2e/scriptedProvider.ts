import { FINISH_REASON, PROVIDER } from '../../src/consts/providers';
import type { LlmProvider, LlmRequest, LlmResponse, ToolCall } from '../../src/types/llm';

// A fake model: plays back pre-written turns. It plugs in through the same LlmProvider
// interface as Anthropic/OpenAI, so everything else in the pipeline runs for real.

interface ScriptedCall {
  name: string;
  input?: unknown;
  parseError?: string; // simulates what an adapter produces for broken JSON arguments
}

const NO_USAGE = { inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0 };
let callCounter = 0;

const toToolCall = ({ name, input, parseError }: ScriptedCall): ToolCall => {
  callCounter += 1;

  return { id: `call_${callCounter}`, name, input, ...(parseError ? { parseError } : {}) };
};

// One model turn that asks for one or more tool calls.
export const turn = (...calls: ScriptedCall[]): LlmResponse => ({
  text: '',
  toolCalls: calls.map(toToolCall),
  finishReason: FINISH_REASON.toolUse,
  usage: NO_USAGE,
  raw: null,
});

const outOfScript: LlmResponse = { text: 'Done.', toolCalls: [], finishReason: FINISH_REASON.endTurn, usage: NO_USAGE, raw: null };

export class ScriptedProvider implements LlmProvider {
  readonly name = PROVIDER.anthropic;
  readonly model = 'scripted';
  readonly requests: LlmRequest[] = []; // what the harness sent each turn, to check the feedback

  constructor(private readonly nextTurn: (turnIndex: number) => LlmResponse) {
  }

  static of(turns: LlmResponse[]): ScriptedProvider {
    return new ScriptedProvider((index) => turns[index] ?? outOfScript);
  }

  complete(request: LlmRequest): Promise<LlmResponse> {
    this.requests.push({ ...request, messages: [...request.messages] }); // snapshot: the loop keeps appending

    return Promise.resolve(this.nextTurn(this.requests.length - 1));
  }

  // Everything the model was told on a given turn, as text.
  sawOnTurn(turnIndex: number): string {
    return JSON.stringify(this.requests[turnIndex]?.messages ?? []);
  }
}
