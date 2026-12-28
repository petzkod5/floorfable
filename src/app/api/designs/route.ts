import { newDesignSchema } from "../../../lib/design/design.ts";
import { refuseDesign, replyWithDesign } from "../../../server/designs/replies.ts";
import { startDesign } from "../../../server/designs/start-design.ts";
import { readJson, userRoute } from "../../../server/requests.ts";

export const runtime = "nodejs";

const MOST_BYTES = 2000;

export const POST = userRoute(async (user, request) => {
  const design = await readJson(request, newDesignSchema, MOST_BYTES);
  if (design instanceof Response) {
    return design;
  }
  const outcome = await startDesign(user, design);
  return outcome === "started" || outcome === "known"
    ? replyWithDesign({ userId: user.id, id: design.id })
    : refuseDesign(outcome);
});
