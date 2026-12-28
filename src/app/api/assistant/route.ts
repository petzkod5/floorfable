import { newMessageSchema } from "../../../lib/assistant/conversation.ts";
import { refuseStart, replyWithMessage } from "../../../server/assistant/replies.ts";
import { startMessage } from "../../../server/assistant/start-message.ts";
import { readJson, userRoute } from "../../../server/requests.ts";

export const runtime = "nodejs";

const MOST_BYTES = 300_000;

export const POST = userRoute(async (user, request) => {
  const message = await readJson(request, newMessageSchema, MOST_BYTES);
  if (message instanceof Response) {
    return message;
  }
  const outcome = await startMessage(user, message);
  return outcome === "started" ? replyWithMessage(user.id, message.id) : refuseStart(outcome);
});
