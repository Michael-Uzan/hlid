import { parseArgs } from 'node:util';
import { CLI_OPTIONS } from '../consts/cli';
import type { ValidationResult } from '../types/agent';
import type { CliValues } from '../types/cli';

// Node's built-in parser: no dependency. strict = unknown flags are an error, not silently ignored.
export function parseCli(argv: string[]): ValidationResult<CliValues> {
  try {
    const { values } = parseArgs({ args: argv, options: CLI_OPTIONS, strict: true, allowPositionals: false });

    return { ok: true, data: values };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
}
