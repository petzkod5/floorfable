import { knownId } from "../../../../server/assistant/change-route.ts";
import type { Context } from "../../../../server/assistant/change-route.ts";
import { failNoMessage, replyWithMessage } from "../../../../server/assistant/replies.ts";
import { userRoute } from "../../../../server/requests.ts";

export const runtime = "nodejs";

export const GET = userRoute(async (user, _request, { params }: Context) => {
  const id = await knownId(params);
  return id === null ? failNoMessage() : replyWithMessage(user.id, id);
});
