import { Anthropic } from "@anthropic-ai/sdk";
import type { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { BetaContentBlockParam, BetaMessage } from "@anthropic-ai/sdk/resources/beta/messages";

import { hasText } from "../lib/has-text.ts";
import { ClaudeError, toClaudeError } from "./claude-error.ts";
import type { PictureForClaude } from "./image.ts";

export type Effort = "low" | "medium" | "high";
export type Settings = { model: string; effort: Effort };

type Format<Answer> = Pick<ReturnType<typeof betaZodOutputFormat>, "type" | "schema"> & {
  parse: (text: string) => Answer;
};

export type ClaudeQuestion<Answer> = {
  settings: Settings;
  system: string;
  format: Format<Answer>;
  content: BetaContentBlockParam[];
  mostTokens?: number;
};

export const MAX_REPLY_TOKENS = 32_000;
const WITHOUT_REPEATS_OR_LOG = { maxRetries: 0, logLevel: "off" } as const;

export async function sendToClaude<Answer>(
  { settings, system, format, content, mostTokens }: ClaudeQuestion<Answer>,
  signal: AbortSignal,
): Promise<BetaMessage> {
  const { model, effort } = settings;
  const hasFallback = !model.includes("haiku") && mostTokens === undefined;
  try {
    return await new Anthropic(WITHOUT_REPEATS_OR_LOG).beta.messages
      .stream(
        {
          model,
          max_tokens: mostTokens ?? MAX_REPLY_TOKENS,
          ...(hasFallback && { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" }),
          system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
          output_config: { effort, format: { type: format.type, schema: format.schema } },
          messages: [{ role: "user", content }],
        },
        { signal },
      )
      .finalMessage();
  } catch (error) {
    throw toClaudeError(error);
  }
}

export function readAnswer<Answer>({ format }: ClaudeQuestion<Answer>, message: BetaMessage): Answer {
  const text = readText(message);
  try {
    return format.parse(text);
  } catch {
    throw new ClaudeError({ problem: "bad-answer", advice: null });
  }
}

export function toImageBlock({ data, type }: PictureForClaude): BetaContentBlockParam {
  return {
    type: "image",
    source: { type: "base64", media_type: type, data: Buffer.from(data).toString("base64") },
    transformations: { oversized_image: "error" },
  };
}

function readText({ stop_reason: whyItStopped, content }: BetaMessage): string {
  if (whyItStopped === "refusal") {
    throw new ClaudeError({ problem: "declined", advice: null });
  }
  if (whyItStopped === "max_tokens") {
    throw new ClaudeError({ problem: "too-detailed", advice: null });
  }
  const text = content.findLast((block) => block.type === "text")?.text;
  if (whyItStopped !== "end_turn" || !hasText(text)) {
    throw new ClaudeError({ problem: "bad-answer", advice: null });
  }
  return text;
}
