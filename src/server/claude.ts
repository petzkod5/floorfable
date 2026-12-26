import { Anthropic } from "@anthropic-ai/sdk";
import type { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { BetaContentBlockParam, BetaMessage } from "@anthropic-ai/sdk/resources/beta/messages";

import { hasText } from "../lib/has-text.ts";
import { addUpCost } from "./claude-cost.ts";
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

type Question<Answer> = {
  settings: Settings;
  system: string;
  format: Format<Answer>;
  content: BetaContentBlockParam[];
  asker: Asker | null;
};

const MAX_REPLY_TOKENS = 32_000;

export async function askClaude<Answer>(question: Question<Answer>): Promise<Cost & { answer: Answer }> {
  try {
    const messages = await sendWithOneRetry(question);
    const answer = question.format.parse(readText(messages.at(-1)));
    return { answer, ...addUpCost(messages, question.settings.model) };
  } catch (error) {
    throw toClaudeError(error);
  }
}

export function toImageBlock({ data, type }: PictureForClaude): BetaContentBlockParam {
  return {
    type: "image",
    source: { type: "base64", media_type: type, data: Buffer.from(data).toString("base64") },
    transformations: { oversized_image: "error" },
  };
}

async function sendWithOneRetry<Answer>(question: Question<Answer>): Promise<BetaMessage[]> {
  const first = await send(question);
  return first.stop_reason === "schema_enforcement_failed" ? [first, await send(question)] : [first];
}

function readText(message: BetaMessage | undefined): string {
  if (message?.stop_reason === "refusal") {
    throw new ClaudeError("declined");
  }
  if (message?.stop_reason === "max_tokens") {
    throw new ClaudeError("too-detailed");
  }
  const text = message?.content.findLast((block) => block.type === "text")?.text;
  if (message?.stop_reason !== "end_turn" || !hasText(text)) {
    throw new ClaudeError("incomplete");
  }
  return text;
}

async function send<Answer>({ settings, system, format, content, asker }: Question<Answer>): Promise<BetaMessage> {
  if (asker && !(await asker.mayStillAsk())) {
    throw new MayNotAskError();
  }
  const { model, effort } = settings;
  const client = new Anthropic();
  const hasFallback = !model.includes("haiku");
  return client.beta.messages
    .stream(
      {
        model,
        max_tokens: MAX_REPLY_TOKENS,
        ...(hasFallback && { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" }),
        system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
        output_config: { effort, format: { type: format.type, schema: format.schema } },
        messages: [{ role: "user", content }],
      },
      { signal: asker?.signal },
    )
    .finalMessage();
}
