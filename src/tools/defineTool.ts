import type { z } from 'zod';
import { invalidArgsFeedback } from '../prompts/validationFeedback';
import type { AgentTool, ToolSpec } from '../types/tool';
import { TOOL_ERROR_CODE } from '../consts/toolErrorCodes';
import { ToolError } from '../utils/errors';
import { decodeStringifiedJson } from '../validation/decodeStringifiedJson';
import { validateWithSchema } from '../validation/validateWithSchema';

// One wrapper for every tool: validate args → run → turn any error into text for the model.
// A tool can never crash the run.
export function defineTool<S extends z.ZodType>(spec: ToolSpec<S>): AgentTool {
  return {
    name: spec.name,
    description: spec.description,
    argsSchema: spec.argsSchema,
    async handle(rawInput, ctx) {
      const validated = validateWithSchema(spec.argsSchema, decodeStringifiedJson(rawInput));
      if (!validated.ok) {
        return { content: invalidArgsFeedback(spec.name, validated.error), isError: true, invalidArgs: true };
      }

      try {
        const content = await spec.execute(validated.data, ctx);

        return { content, isError: false, invalidArgs: false };
      } catch (error) {
        if (error instanceof ToolError) {
          const invalidArgs = error.code === TOOL_ERROR_CODE.UNGROUNDED; // counts toward the retry cap

          return { content: `${error.code}: ${error.message}`, isError: true, invalidArgs };
        }
        const message = error instanceof Error ? error.message : String(error);
        ctx.state.failures.push(`Tool ${spec.name} crashed: ${message}`);

        return { content: `Internal error in ${spec.name}. Try another approach.`, isError: true, invalidArgs: false };
      }
    },
  };
}
