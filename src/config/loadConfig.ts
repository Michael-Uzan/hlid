import { PROVIDER } from '../consts/providers';
import type { ValidationResult } from '../types/agent';
import type { CliValues } from '../types/cli';
import type { Config } from '../types/config';
import { validateWithSchema } from '../validation/validateWithSchema';
import { ConfigSchema } from './configSchema';
import { DEFAULT_CONFIG } from './defaults';

// Bad numbers become NaN, which the schema rejects with a clear message.
const toNumber = (value: string | undefined): number | undefined =>
  value === undefined ? undefined : Number(value);

const withoutUndefined = (obj: Record<string, unknown>): Record<string, unknown> =>
  Object.fromEntries(Object.entries(obj).filter(([, value]) => value !== undefined));

const priceOverrideFrom = (values: CliValues): Record<string, unknown> | undefined => {
  if (values['price-in'] === undefined && values['price-out'] === undefined) {
    return undefined;
  }

  return { inputPerMTok: toNumber(values['price-in']), outputPerMTok: toNumber(values['price-out']) };
};

// defaults ← CLI flags, then one Zod validation of the merged result.
export function loadConfig(values: CliValues): ValidationResult<Config> {
  const overrides = withoutUndefined({
    workspace: values.workspace,
    outFile: values.out,
    budgetUsd: toNumber(values.budget),
    provider: values.provider,
    model: values.model,
    baseUrl: values['base-url'],
    maxSteps: toNumber(values['max-steps']),
    timeoutSec: toNumber(values.timeout),
    priceOverride: priceOverrideFrom(values),
  });
  const result = validateWithSchema(ConfigSchema, { ...DEFAULT_CONFIG, ...overrides });

  if (result.ok && result.data.provider === PROVIDER.openaiCompat && values.model === undefined) {
    return { ok: false, error: '--model is required with --provider openai-compat' };
  }

  return result;
}
