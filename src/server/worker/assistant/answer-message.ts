import { talkToClaude } from "../../ai/ask-claude.ts";
import type { Settings } from "../../ai/claude.ts";
import { whileClaimed } from "../claims.ts";
import { keepTrying, TO_SAVE } from "../keep-trying.ts";
import { admitMessage } from "./admit-message.ts";
import { printCall } from "./print-call.ts";
import { ASSISTANT_PROMPT } from "./prompt.ts";
import { saveAnswer } from "./save-answer.ts";
import type { TakenMessage } from "./take-message.ts";
import { TOOLS } from "./tools.ts";

export const ASSISTANT_SETTINGS: Settings = { model: "claude-sonnet-5-6", effort: "medium" };

export async function answerMessage(message: TakenMessage): Promise<void> {
  await whileClaimed({ on: "assistant_messages", claim: message.claim }, async (stopped) => {
    const { id: jobId, userId, claim } = message;
    const talk = { settings: ASSISTANT_SETTINGS, system: ASSISTANT_PROMPT, tools: TOOLS, messages: message.exchange };
    const purpose = { feature: "assistant", userId, jobId, claim } as const;
    const startedAt = performance.now();
    const heard = await talkToClaude(talk, purpose, async (record) => admitMessage(message, record), stopped);
    if (!("refusal" in heard)) {
      try {
        await keepTrying(async () => saveAnswer(message, heard), TO_SAVE);
      } finally {
        printCall(message, heard, startedAt);
      }
    }
  });
}
