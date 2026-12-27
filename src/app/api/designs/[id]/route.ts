import { idSchema } from "../../../../lib/id.ts";
import { leaveDesign } from "../../../../server/designs/leave-design.ts";
import { failNoDesign, refuseDesign, replyWithDesign } from "../../../../server/designs/replies.ts";
import { requireUser, requireUserOnThisSite } from "../../../../server/requests.ts";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Context): Promise<Response> {
  const user = await requireUser(request);
  if (user instanceof Response) {
    return user;
  }
  const id = await knownId(params);
  return id === null ? failNoDesign() : replyWithDesign({ userId: user.id, id });
}

export async function DELETE(request: Request, { params }: Context): Promise<Response> {
  const user = await requireUserOnThisSite(request);
  if (user instanceof Response) {
    return user;
  }
  const id = await knownId(params);
  if (id === null) {
    return failNoDesign();
  }
  const outcome = await leaveDesign(user, id);
  return outcome === "left" ? new Response(null, { status: 204 }) : refuseDesign(outcome);
}

async function knownId(params: Context["params"]): Promise<string | null> {
  const { id } = await params;
  return idSchema.safeParse(id).data ?? null;
}
