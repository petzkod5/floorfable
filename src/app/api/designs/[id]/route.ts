import { idSchema } from "../../../../lib/id.ts";
import { leaveDesign } from "../../../../server/designs/leave-design.ts";
import { failNoDesign, refuseDesign, replyWithDesign } from "../../../../server/designs/replies.ts";
import { userRoute } from "../../../../server/requests.ts";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

export const GET = userRoute(async (user, _request, { params }: Context) => {
  const id = await knownId(params);
  return id === null ? failNoDesign() : replyWithDesign({ userId: user.id, id });
});

export const DELETE = userRoute(async (user, _request, { params }: Context) => {
  const id = await knownId(params);
  if (id === null) {
    return failNoDesign();
  }
  const outcome = await leaveDesign(user, id);
  return outcome === "left" ? new Response(null, { status: 204 }) : refuseDesign(outcome);
});

async function knownId(params: Context["params"]): Promise<string | null> {
  const { id } = await params;
  return idSchema.safeParse(id).data ?? null;
}
