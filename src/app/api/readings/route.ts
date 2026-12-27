import { newReadingSchema } from "../../../lib/readings.ts";
import { refuseReading, replyWithState } from "../../../server/readings/replies.ts";
import { startReading } from "../../../server/readings/start-reading.ts";
import { findWaitingHomes } from "../../../server/readings/waiting-homes.ts";
import { readJson, userRoute } from "../../../server/requests.ts";

export const runtime = "nodejs";

const MOST_BYTES = 20_000;

export const GET = userRoute(async (user) => {
  const homes = await findWaitingHomes(user.id);
  return Response.json({ homes }, { headers: { "cache-control": "private, no-store" } });
});

export const POST = userRoute(async (user, request) => {
  const reading = await readJson(request, newReadingSchema, MOST_BYTES);
  if (reading instanceof Response) {
    return reading;
  }
  const outcome = await startReading(user, reading);
  return outcome === "started" || outcome === "known"
    ? replyWithState({ userId: user.id, id: reading.id })
    : refuseReading(outcome);
});
