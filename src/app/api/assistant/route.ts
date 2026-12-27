import { newMessageSchema } from "../../../lib/assistant/conversation.ts";
import { refuseStart, replyWithMessage } from "../../../server/assistant/replies.ts";
import { startMessage } from "../../../server/assistant/start-message.ts";
import { readJson, requireUserOnThisSite } from "../../../server/requests.ts";

export const runtime = "nodejs";

const MOST_BYTES = 300_000;

export async function POST(request: Request): Promise<Response> {
  const user = await requireUserOnThisSite(request);
  if (user instanceof Response) {
    return user;
  }
  const message = await readJson(request, newMessageSchema, MOST_BYTES);
  if (message instanceof Response) {
    return message;
  }
  const outcome = await startMessage(user, message);
  return outcome === "started" ? replyWithMessage(user.id, message.id) : refuseStart(outcome);
}
