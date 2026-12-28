import type { ConversationReply } from "../../../../../lib/assistant/conversation.ts";
import { knownId } from "../../../../../server/assistant/change-route.ts";
import type { Context } from "../../../../../server/assistant/change-route.ts";
import { forgetConversation, readConversation } from "../../../../../server/assistant/read-messages.ts";
import { NEVER_STORED } from "../../../../../server/assistant/replies.ts";
import { failGone } from "../../../../../server/fable-replies.ts";
import { requireUser, requireUserOnThisSite } from "../../../../../server/requests.ts";

export const runtime = "nodejs";

export async function GET(request: Request, { params }: Context): Promise<Response> {
  const user = await requireUser(request);
  if (user instanceof Response) {
    return user;
  }
  const id = await knownId(params);
  if (id === null) {
    return failGone();
  }
  const messages = await readConversation(user.id, id);
  return Response.json({ messages } satisfies ConversationReply, { headers: NEVER_STORED });
}

export async function DELETE(request: Request, { params }: Context): Promise<Response> {
  const user = await requireUserOnThisSite(request);
  if (user instanceof Response) {
    return user;
  }
  const id = await knownId(params);
  if (id === null) {
    return failGone();
  }
  await forgetConversation(user.id, id);
  return new Response(null, { status: 204 });
}
