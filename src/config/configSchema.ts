import { z } from 'zod';
import { PROVIDER } from '../consts/providers';

export const ProviderNameSchema = z.enum(PROVIDER);

const PriceOverrideSchema = z.object({
  inputPerMTok: z.number().nonnegative(),
  outputPerMTok: z.number().nonnegative(),
});

// API keys are deliberately not here: they stay in env so they never reach logs.
export const ConfigSchema = z.object({
  workspace: z.string().min(1),
  outFile: z.string().min(1),
  budgetUsd: z.number().positive(),
  provider: ProviderNameSchema,
  model: z.string().min(1),
  baseUrl: z.url().optional(),
  priceOverride: PriceOverrideSchema.optional(),
  maxSteps: z.int().min(1).max(200),
  maxHttpRetries: z.int().min(0).max(10),
  maxValidationRetries: z.int().min(0).max(10),
  maxLinesPerRead: z.int().min(10).max(2000),
  maxFileBytes: z.int().positive(),
  maxOutputTokens: z.int().positive(),
  timeoutSec: z.int().positive(),
  ignoredDirs: z.array(z.string().min(1)),
});
