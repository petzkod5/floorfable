import { knownId } from "../../../../server/assistant/change-route.ts";
import type { Context } from "../../../../server/assistant/change-route.ts";
import { failNoMessage, replyWithMessage } from "../../../../server/assistant/replies.ts";
import { requireUser } from "../../../../server/requests.ts";

export const runtime = "nodejs";

export async function GET(request: Request, { params }: Context): Promise<Response> {
  const user = await requireUser(request);
  if (user instanceof Response) {
    return user;
  }
  const id = await knownId(params);
  return id === null ? failNoMessage() : replyWithMessage(user.id, id);
}
