import type { BetaMessage, BetaUsage } from "@anthropic-ai/sdk/resources/beta/messages";

type Price = { input: number; output: number; cacheRead: number };
type Counts = "input_tokens" | "output_tokens" | "cache_creation_input_tokens" | "cache_read_input_tokens";
type Attempt = Pick<BetaUsage, Counts> & { model?: string | null };

export type Cost = { model: string; dollars: number; inputTokens: number; cachedTokens: number; outputTokens: number };

const TOKENS_PER_PRICE = 1_000_000;
export const CACHE_WRITE_SURCHARGE = 1.25;
const OPUS_PRICE: Price = { input: 4, output: 20, cacheRead: 0.2 };
const OLDER_OPUS_PRICE: Price = { input: 5, output: 25, cacheRead: 0.5 };
const SONNET_PRICE: Price = { input: 2, output: 10, cacheRead: 0.1 };
const PRICES = new Map<string, Price>([
  ["claude-opus-5-6", OPUS_PRICE],
  ["claude-opus-5-5", OPUS_PRICE],
  ["claude-opus-5", OLDER_OPUS_PRICE],
  ["claude-opus-4-8", OLDER_OPUS_PRICE],
  ["claude-sonnet-5-6", SONNET_PRICE],
  ["claude-sonnet-5-5", SONNET_PRICE],
  ["claude-sonnet-5", { ...SONNET_PRICE, cacheRead: 0.2 }],
  ["claude-haiku-5-5", { input: 0.1, output: 0.5, cacheRead: 0.01 }],
]);
const FREE_BEFORE_ANY_OUTPUT = new Set<string | null>(["cyber", "cryptanalysis", "general_harms", null]);

export function priceFor(model: string): Price {
  return PRICES.get(model) ?? OPUS_PRICE;
}

export function worstCostOf(model: string, inputBytes: number, outputTokens: number): number {
  const { input, output } = priceFor(model);
  return (inputBytes * input * CACHE_WRITE_SURCHARGE + outputTokens * output) / TOKENS_PER_PRICE;
}

export function affordableTokens(model: string, inputBytes: number, dollars: number): number {
  const { output } = priceFor(model);
  const left = dollars - worstCostOf(model, inputBytes, 0);
  return Math.max(0, Math.floor((left * TOKENS_PER_PRICE) / output));
}

export function costOf(message: BetaMessage, requestedModel: string): Cost {
  const { model, usage } = message;
  const { iterations } = usage;
  const attempts: Attempt[] = iterations && iterations.length > 0 ? iterations : [{ ...usage, model }];
  const reasons = whyDeclined(message);
  const billed = attempts.filter(({ output_tokens: written }, index) => {
    const reason = reasons[index];
    return written > 0 || reason === undefined || !FREE_BEFORE_ANY_OUTPUT.has(reason);
  });
  return {
    model,
    dollars: total(billed, (attempt) => priceOf(attempt, requestedModel)) / TOKENS_PER_PRICE,
    inputTokens: total(attempts, (attempt) => attempt.input_tokens + writtenToCache(attempt) + readFromCache(attempt)),
    cachedTokens: total(attempts, readFromCache),
    outputTokens: total(attempts, (attempt) => attempt.output_tokens),
  };
}

function whyDeclined({ content, stop_reason: whyItStopped, stop_details: details }: BetaMessage): (string | null)[] {
  const handedOn = content.filter((block) => block.type === "fallback").map(({ trigger }) => trigger.category);
  return whyItStopped === "refusal" ? [...handedOn, details?.category ?? null] : handedOn;
}

function priceOf(attempt: Attempt, requestedModel: string): number {
  const price = PRICES.get(attempt.model ?? requestedModel) ?? priceFor(requestedModel);
  return (
    attempt.input_tokens * price.input +
    writtenToCache(attempt) * price.input * CACHE_WRITE_SURCHARGE +
    readFromCache(attempt) * price.cacheRead +
    attempt.output_tokens * price.output
  );
}

function writtenToCache({ cache_creation_input_tokens: tokens }: Attempt): number {
  return tokens ?? 0;
}

function readFromCache({ cache_read_input_tokens: tokens }: Attempt): number {
  return tokens ?? 0;
}

function total(attempts: Attempt[], amountOf: (attempt: Attempt) => number): number {
  return attempts.reduce((sum, attempt) => sum + amountOf(attempt), 0);
}
