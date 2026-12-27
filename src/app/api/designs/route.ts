import { newDesignSchema } from "../../../lib/design/design.ts";
import { refuseDesign, replyWithDesign } from "../../../server/designs/replies.ts";
import { startDesign } from "../../../server/designs/start-design.ts";
import { readJson, requireUserOnThisSite } from "../../../server/requests.ts";

export const runtime = "nodejs";

const MOST_BYTES = 2000;

export async function POST(request: Request): Promise<Response> {
  const user = await requireUserOnThisSite(request);
  if (user instanceof Response) {
    return user;
  }
  const design = await readJson(request, newDesignSchema, MOST_BYTES);
  if (design instanceof Response) {
    return design;
  }
  const outcome = await startDesign(user, design);
  return outcome === "started" || outcome === "known"
    ? replyWithDesign({ userId: user.id, id: design.id })
    : refuseDesign(outcome);
}
