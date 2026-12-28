import type { ConversationReply } from "../../../../../lib/assistant/conversation.ts";
import { knownId } from "../../../../../server/assistant/change-route.ts";
import type { Context } from "../../../../../server/assistant/change-route.ts";
import { forgetConversation, readConversation } from "../../../../../server/assistant/read-messages.ts";
import { NEVER_STORED } from "../../../../../server/assistant/replies.ts";
import { failGone } from "../../../../../server/fable-replies.ts";
import { userRoute } from "../../../../../server/requests.ts";

export const runtime = "nodejs";

export const GET = userRoute(async (user, _request, { params }: Context) => {
  const id = await knownId(params);
  if (id === null) {
    return failGone();
  }
  const messages = await readConversation(user.id, id);
  return Response.json({ messages } satisfies ConversationReply, { headers: NEVER_STORED });
});

export const DELETE = userRoute(async (user, _request, { params }: Context) => {
  const id = await knownId(params);
  if (id === null) {
    return failGone();
  }
  await forgetConversation(user.id, id);
  return new Response(null, { status: 204 });
});
