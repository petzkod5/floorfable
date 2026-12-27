import { idSchema } from "../../../../../lib/id.ts";
import { newTriesSchema } from "../../../../../lib/readings.ts";
import { failNoReading, refuseReading, replyWithState } from "../../../../../server/readings/replies.ts";
import { tryAgain } from "../../../../../server/readings/try-again.ts";
import { readJson, requireUserOnThisSite } from "../../../../../server/requests.ts";

export const runtime = "nodejs";

const MOST_BYTES = 2000;

type Context = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Context): Promise<Response> {
  const user = await requireUserOnThisSite(request);
  if (user instanceof Response) {
    return user;
  }
  const asked = await readJson(request, newTriesSchema, MOST_BYTES);
  if (asked instanceof Response) {
    return asked;
  }
  const { id } = await params;
  const { data: readingId } = idSchema.safeParse(id);
  if (readingId === undefined) {
    return failNoReading();
  }
  const outcome = await tryAgain({ user, readingId }, asked.tries);
  return outcome === "tried" ? replyWithState({ userId: user.id, id: readingId }) : refuseReading(outcome);
}
