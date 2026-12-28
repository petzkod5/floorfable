import { unreportedSchema } from "../../../../../lib/assistant/conversation.ts";
import { replyToChange } from "../../../../../server/assistant/change-route.ts";
import type { Context } from "../../../../../server/assistant/change-route.ts";
import { stopMessage } from "../../../../../server/assistant/continue-message.ts";
import { readJson } from "../../../../../server/requests.ts";

export const runtime = "nodejs";

const MOST_BYTES = 200_000;

export async function POST(request: Request, context: Context): Promise<Response> {
  return replyToChange(request, context, async (user, id) => {
    const done = await readJson(request, unreportedSchema, MOST_BYTES);
    return done instanceof Response ? done : stopMessage(user, id, done);
  });
}
