import { z } from 'zod';
import type { ValidationResult } from '../types/agent';

// Used at every boundary: tool args, CLI config. The error text is readable by a model or a human.
export function validateWithSchema<S extends z.ZodType>(
  schema: S,
  input: unknown,
): ValidationResult<z.output<S>> {
  const result = schema.safeParse(input);

  return result.success
    ? { ok: true, data: result.data }
    : { ok: false, error: z.prettifyError(result.error) };
}
