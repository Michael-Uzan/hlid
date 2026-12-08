import type { ModelPrice } from '../types/cost';

// USD per 1M tokens, Anthropic first-party rates (checked 2026-11-26).
// Cache write = 1.25x input (5-min TTL). Haiku cache read assumed 0.1x input.
// Haiku 5.5 doubles its price above 100K prompt tokens; we ignore that tier (documented gap).
export const MODEL_PRICING: Readonly<Record<string, ModelPrice>> = {
  'claude-haiku-5-5': { inputPerMTok: 0.1, outputPerMTok: 0.5, cacheReadPerMTok: 0.01, cacheWritePerMTok: 0.125 },
  'claude-sonnet-5-5': { inputPerMTok: 2, outputPerMTok: 10, cacheReadPerMTok: 0.1, cacheWritePerMTok: 2.5 },
  'claude-opus-5-5': { inputPerMTok: 4, outputPerMTok: 20, cacheReadPerMTok: 0.2, cacheWritePerMTok: 5 },
};

export const FREE_MODEL_SUFFIX = ':free'; // OpenRouter free-tier variants

export const ZERO_PRICE: ModelPrice = {
  inputPerMTok: 0,
  outputPerMTok: 0,
  cacheReadPerMTok: 0,
  cacheWritePerMTok: 0,
};

export const TOKENS_PER_MILLION = 1_000_000;
