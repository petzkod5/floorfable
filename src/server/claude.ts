import { Anthropic } from "@anthropic-ai/sdk";
import type { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { BetaContentBlockParam, BetaMessage } from "@anthropic-ai/sdk/resources/beta/messages";

import { hasText } from "../lib/has-text.ts";
import { costOf } from "./claude-cost.ts";
import type { Cost } from "./claude-cost.ts";
import { ClaudeError, toClaudeError } from "./claude-error.ts";
import type { PictureForClaude } from "./image.ts";
import { MayNotAskError } from "./may-not-ask-error.ts";

export type Effort = "low" | "medium" | "high";
export type Settings = { model: string; effort: Effort };
export type Asker = { signal: AbortSignal; mayStillAsk: () => Promise<boolean> };

type Format<Answer> = Pick<ReturnType<typeof betaZodOutputFormat>, "type" | "schema"> & {
  parse: (text: string) => Answer;
};

export type ClaudeQuestion<Answer> = {
  settings: Settings;
  system: string;
  format: Format<Answer>;
  content: BetaContentBlockParam[];
};

const MAX_REPLY_TOKENS = 32_000;
const WITHOUT_REPEATS_OR_LOG = { maxRetries: 0, logLevel: "off" } as const;

export async function askClaude<Answer>(
  question: ClaudeQuestion<Answer>,
  asker: Asker | null,
): Promise<Cost & { answer: Answer }> {
  if (asker && !(await asker.mayStillAsk())) {
    throw new MayNotAskError();
  }
  const message = await sendToClaude(question, asker?.signal);
  return { answer: readAnswer(question, message), ...costOf(message, question.settings.model) };
}

export async function sendToClaude<Answer>(
  { settings, system, format, content }: ClaudeQuestion<Answer>,
  signal: AbortSignal | undefined,
): Promise<BetaMessage> {
  const { model, effort } = settings;
  const hasFallback = !model.includes("haiku");
  try {
    return await new Anthropic(WITHOUT_REPEATS_OR_LOG).beta.messages
      .stream(
        {
          model,
          max_tokens: MAX_REPLY_TOKENS,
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
    throw new ClaudeError("incomplete");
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
    throw new ClaudeError("declined");
  }
  if (whyItStopped === "max_tokens") {
    throw new ClaudeError("too-detailed");
  }
  const text = content.findLast((block) => block.type === "text")?.text;
  if (whyItStopped !== "end_turn" || !hasText(text)) {
    throw new ClaudeError("incomplete");
  }
  return text;
}
