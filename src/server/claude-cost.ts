import type { BetaMessage } from "@anthropic-ai/sdk/resources/beta/messages";

import type { Settings } from "./claude.ts";

type Price = { input: number; output: number; cacheRead: number };

export type Cost = { model: string; dollars: number; inputTokens: number; cachedTokens: number; outputTokens: number };

const TOKENS_PER_PRICE = 1_000_000;
const CACHE_WRITE_SURCHARGE = 1.25;
const OPUS_PRICE: Price = { input: 4, output: 20, cacheRead: 0.2 };
const PRICES = new Map<string, Price>([
  ["claude-opus-5-6", OPUS_PRICE],
  ["claude-sonnet-5-6", { input: 2, output: 10, cacheRead: 0.1 }],
  ["claude-haiku-5-5", { input: 0.1, output: 0.5, cacheRead: 0.01 }],
]);

export function costOf({ model, usage }: BetaMessage, requestedModel: string): Cost {
  const price = PRICES.get(model) ?? PRICES.get(requestedModel) ?? OPUS_PRICE;
  const written = usage.cache_creation_input_tokens ?? 0;
  const cached = usage.cache_read_input_tokens ?? 0;
  const priceOfTokens =
    usage.input_tokens * price.input +
    written * price.input * CACHE_WRITE_SURCHARGE +
    cached * price.cacheRead +
    usage.output_tokens * price.output;
  return {
    model,
    dollars: priceOfTokens / TOKENS_PER_PRICE,
    inputTokens: usage.input_tokens + written + cached,
    cachedTokens: cached,
    outputTokens: usage.output_tokens,
  };
}

export function describeCost({ model }: Settings, cost: Cost): string {
  return `${model}: $${cost.dollars.toFixed(4)} (${cost.inputTokens} tokens in, ${cost.cachedTokens} of them discounted, ${cost.outputTokens} out)`;
}
