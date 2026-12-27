import { idSchema } from "../../../../lib/id.ts";
import { cancelReading } from "../../../../server/readings/cancel-reading.ts";
import { failNoReading, refuseReading, replyWithState } from "../../../../server/readings/replies.ts";
import { requireUser, requireUserOnThisSite } from "../../../../server/requests.ts";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Context): Promise<Response> {
  const user = await requireUser(request);
  if (user instanceof Response) {
    return user;
  }
  const id = await knownId(params);
  return id === null ? failNoReading() : replyWithState({ userId: user.id, id });
}

export async function DELETE(request: Request, { params }: Context): Promise<Response> {
  const user = await requireUserOnThisSite(request);
  if (user instanceof Response) {
    return user;
  }
  const id = await knownId(params);
  if (id === null) {
    return failNoReading();
  }
  const outcome = await cancelReading(user, id);
  return outcome === "cancelled" ? new Response(null, { status: 204 }) : refuseReading(outcome);
}

async function knownId(params: Context["params"]): Promise<string | null> {
  const { id } = await params;
  return idSchema.safeParse(id).data ?? null;
}
