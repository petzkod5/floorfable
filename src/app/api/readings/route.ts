import { newReadingSchema } from "../../../lib/readings.ts";
import { refuseReading, replyWithState } from "../../../server/readings/replies.ts";
import { startReading } from "../../../server/readings/start-reading.ts";
import { readJson, requireUserOnThisSite } from "../../../server/requests.ts";

export const runtime = "nodejs";

const MOST_BYTES = 20_000;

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
