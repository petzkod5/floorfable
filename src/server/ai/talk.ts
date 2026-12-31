import type {
  BetaContentBlock,
  BetaContentBlockParam,
  BetaMessage,
  BetaTool,
} from "@anthropic-ai/sdk/resources/beta/messages";

import { MOST_AT_ONCE } from "../../lib/assistant/conversation.ts";
import type { Wanted } from "../../lib/assistant/conversation.ts";
import { hasText } from "../../lib/has-text.ts";
import { ClaudeError } from "./claude-error.ts";
import type { Asking, Settings } from "./claude.ts";

export type TurnBlock = BetaContentBlockParam;
export type Turn = { role: "user" | "assistant"; content: TurnBlock[] };
export type ClaudeTool = BetaTool;
export type ClaudeTalk = { settings: Settings; system: string; tools: ClaudeTool[]; messages: Turn[] };
export type TalkAnswer =
  | { kind: "said"; words: string }
  | { kind: "wants"; wanted: Wanted[]; content: BetaContentBlock[] };

const NUL = "\0";

export function talkAsking({ settings, system, tools, messages }: ClaudeTalk): Asking<TalkAnswer> {
  return {
    settings,
    system,
    request: { tools, messages, cache_control: { type: "ephemeral" } },
    read: readTalkAnswer,
  };
}

function readTalkAnswer({ stop_reason: whyItStopped, content }: BetaMessage): TalkAnswer {
  if (whyItStopped === "refusal") {
    throw new ClaudeError({ problem: "declined", advice: null });
  }
  if (whyItStopped === "max_tokens" || whyItStopped === "model_context_window_exceeded") {
    throw new ClaudeError({ problem: "too-detailed", advice: null });
  }
  const wanted = content.flatMap((block) =>
    block.type === "tool_use" ? [{ id: block.id, name: block.name, input: block.input }] : [],
  );
  if (whyItStopped === "tool_use" && wanted.length > 0 && wanted.length <= MOST_AT_ONCE) {
    return { kind: "wants", wanted, content };
  }
  const words = content.flatMap((block) => (block.type === "text" ? [block.text] : [])).join("\n\n");
  if (whyItStopped !== "end_turn" || !hasText(words)) {
    throw new ClaudeError({ problem: "bad-answer", advice: null });
  }
  return { kind: "said", words: words.replaceAll(NUL, "").trim() };
}
