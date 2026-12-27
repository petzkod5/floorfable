import { talkToClaude } from "../../claude.ts";
import type { Settings } from "../../claude.ts";
import { hear } from "../ask-claude.ts";
import { whileClaimed } from "../claims.ts";
import { keepTrying, TO_SAVE } from "../keep-trying.ts";
import { admitMessage } from "./admit-message.ts";
import { ASSISTANT_PROMPT } from "./prompt.ts";
import { readAnswer } from "./read-answer.ts";
import { saveAnswer } from "./save-answer.ts";
import type { TakenMessage } from "./take-message.ts";
import { TOOLS } from "./tools.ts";

const SETTINGS: Settings = { model: "claude-sonnet-5-6", effort: "medium" };

export async function answerMessage(message: TakenMessage): Promise<void> {
  await whileClaimed({ on: "assistant_messages", claim: message.claim }, async (stopped) => {
    const callId = await admitMessage(message, SETTINGS.model);
    if (callId === null) {
      return;
    }
    const talk = { settings: SETTINGS, system: ASSISTANT_PROMPT, tools: TOOLS, messages: message.exchange };
    const send = async (signal: AbortSignal): ReturnType<typeof talkToClaude> => talkToClaude(talk, signal);
    const heard = await hear({ model: SETTINGS.model, send, read: readAnswer }, stopped);
    await keepTrying(async () => saveAnswer(message, callId, heard), TO_SAVE);
  });
}
