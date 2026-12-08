import { FREE_MODEL_SUFFIX, MODEL_PRICING, TOKENS_PER_MILLION, ZERO_PRICE } from '../consts/pricing';
import type { Config } from '../types/config';
import type { ModelPrice, PriceLookup } from '../types/cost';
import type { LlmUsage } from '../types/llm';

export function resolvePrice(model: string, override: Config['priceOverride']): PriceLookup {
  if (override) {
    // Cache prices unknown for custom models: charge them at full input price (overestimate).
    const { inputPerMTok, outputPerMTok } = override;
    const price = { inputPerMTok, outputPerMTok, cacheReadPerMTok: inputPerMTok, cacheWritePerMTok: inputPerMTok };

    return { price, known: true };
  }
  const listed = MODEL_PRICING[model];
  if (listed) {
    return { price: listed, known: true };
  }

  return { price: ZERO_PRICE, known: model.endsWith(FREE_MODEL_SUFFIX) };
}

export function computeCostUsd(usage: LlmUsage, price: ModelPrice): number {
  const total =
    usage.inputTokens * price.inputPerMTok +
    usage.outputTokens * price.outputPerMTok +
    usage.cacheReadTokens * price.cacheReadPerMTok +
    usage.cacheWriteTokens * price.cacheWritePerMTok;

  return total / TOKENS_PER_MILLION;
}

// Upper bound for the NEXT call: all input uncached, model uses every allowed output token.
export function estimateWorstCaseCostUsd(
  estimatedInputTokens: number,
  maxOutputTokens: number,
  price: ModelPrice,
): number {
  const total = estimatedInputTokens * price.inputPerMTok + maxOutputTokens * price.outputPerMTok;

  return total / TOKENS_PER_MILLION;
}
