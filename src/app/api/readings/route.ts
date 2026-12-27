import { newReadingSchema } from "../../../lib/readings.ts";
import { refuseReading, replyWithState } from "../../../server/readings/replies.ts";
import { startReading } from "../../../server/readings/start-reading.ts";
import { findWaitingHomes } from "../../../server/readings/waiting-homes.ts";
import { readJson, requireUser, requireUserOnThisSite } from "../../../server/requests.ts";

export const runtime = "nodejs";

const MOST_BYTES = 20_000;

export async function GET(request: Request): Promise<Response> {
  const user = await requireUser(request);
  if (user instanceof Response) {
    return user;
  }
  const homes = await findWaitingHomes(user.id);
  return Response.json({ homes }, { headers: { "cache-control": "private, no-store" } });
}

export async function POST(request: Request): Promise<Response> {
  const user = await requireUserOnThisSite(request);
  if (user instanceof Response) {
    return user;
  }
  const reading = await readJson(request, newReadingSchema, MOST_BYTES);
  if (reading instanceof Response) {
    return reading;
  }
  const outcome = await startReading(user, reading);
  return outcome === "started" || outcome === "known"
    ? replyWithState({ userId: user.id, id: reading.id })
    : refuseReading(outcome);
}
