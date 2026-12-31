import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type {
  BetaContentBlockParam,
  BetaMessage,
  BetaMessageStreamParams,
} from "@anthropic-ai/sdk/resources/beta/messages";
import type { z, ZodType } from "zod";

import { hasText } from "../../lib/has-text.ts";
import type { PictureForClaude } from "../image.ts";
import { ClaudeError } from "./claude-error.ts";

export type Effort = "low" | "medium" | "high";
export type Settings = { model: string; effort: Effort };

type AnswerFormat = Pick<ReturnType<typeof betaZodOutputFormat>, "type" | "schema">;
type Format<Answer> = AnswerFormat & {
  parse: (text: string) => Answer;
};

export type ClaudeQuestion<Answer> = {
  settings: Settings;
  system: string;
  format: Format<Answer>;
  content: BetaContentBlockParam[];
  mostTokens?: number;
};

export type Asking<Answer> = {
  settings: Settings;
  system: string;
  request: Pick<BetaMessageStreamParams, "messages" | "tools" | "cache_control"> & { format?: AnswerFormat };
  mostTokens?: number;
  read: (message: BetaMessage) => Answer;
};

export function formatOf<Schema extends ZodType>(schema: Schema): Format<z.infer<Schema>> {
  return betaZodOutputFormat(schema);
}

export function toAsking<Answer>(question: ClaudeQuestion<Answer>): Asking<Answer> {
  const { content, format, ...rest } = question;
  return {
    ...rest,
    request: { messages: [{ role: "user", content }], format: { type: format.type, schema: format.schema } },
    read: (message) => readAnswer(question, message),
  };
}

function readAnswer<Answer>({ format }: ClaudeQuestion<Answer>, message: BetaMessage): Answer {
  const text = readText(message);
  try {
    return format.parse(text);
  } catch (error) {
    throw new ClaudeError({ problem: "bad-answer", advice: null }, { cause: error });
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
