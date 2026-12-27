import { disconnect } from "../../../../server/apps/connections.ts";
import { fail, requireUserOnThisSite } from "../../../../server/requests.ts";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

export async function DELETE(request: Request, { params }: Context): Promise<Response> {
  const user = await requireUserOnThisSite(request);
  if (user instanceof Response) {
    return user;
  }
  const { id } = await params;
  const isGone = !id.includes("\0") && (await disconnect(user.id, id));
  return isGone ? new Response(null, { status: 204 }) : fail(404, "That app isn't connected any more.");
}
