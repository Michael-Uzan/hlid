import { z } from 'zod';

// Zod schema → plain JSON Schema for the tool definition sent to the LLM.
export function toToolInputSchema(schema: z.ZodType): Record<string, unknown> {
  const { $schema, ...jsonSchema } = z.toJSONSchema(schema, { io: 'input' });

  return jsonSchema;
}
