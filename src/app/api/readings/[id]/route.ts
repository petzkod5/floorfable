import { idSchema } from "../../../../lib/id.ts";
import { cancelReading } from "../../../../server/readings/cancel-reading.ts";
import { failNoReading, refuseReading, replyWithState } from "../../../../server/readings/replies.ts";
import { userRoute } from "../../../../server/requests.ts";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

export const GET = userRoute(async (user, _request, { params }: Context) => {
  const id = await knownId(params);
  return id === null ? failNoReading() : replyWithState({ userId: user.id, id });
});

export const DELETE = userRoute(async (user, _request, { params }: Context) => {
  const id = await knownId(params);
  if (id === null) {
    return failNoReading();
  }
  const outcome = await cancelReading(user, id);
  return outcome === "cancelled" ? new Response(null, { status: 204 }) : refuseReading(outcome);
});

async function knownId(params: Context["params"]): Promise<string | null> {
  const { id } = await params;
  return idSchema.safeParse(id).data ?? null;
}
