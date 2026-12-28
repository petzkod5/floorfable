import { disconnect } from "../../../../server/apps/connections.ts";
import { fail, userRoute } from "../../../../server/requests.ts";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

export const DELETE = userRoute(async (user, _request, { params }: Context) => {
  const { id } = await params;
  const isGone = !id.includes("\0") && (await disconnect(user.id, id));
  return isGone ? new Response(null, { status: 204 }) : fail(404, "That app isn't connected any more.");
});
