import { BUSY } from "../../../../../lib/auth-messages.ts";
import { tasteProfileSchema } from "../../../../../lib/design/taste.ts";
import { readTaste, saveTaste } from "../../../../../server/designs/taste-profiles.ts";
import { failBusy, failGone } from "../../../../../server/fable-replies.ts";
import { failSignedOut, readJson, userRoute } from "../../../../../server/requests.ts";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

const MOST_BYTES = 200_000;

export const GET = userRoute(async (user, _request, { params }: Context) => {
  const { id } = await params;
  const taste = await readTaste({ userId: user.id, id });
  return taste ? Response.json(taste, { headers: { "cache-control": "private, no-store" } }) : failGone();
});

export const PUT = userRoute(async (user, request, { params }: Context) => {
  const profile = await readJson(request, tasteProfileSchema, MOST_BYTES);
  if (profile instanceof Response) {
    return profile;
  }
  const { id } = await params;
  const outcome = await saveTaste(user, id, profile);
  if (outcome === "saved") {
    return new Response(null, { status: 204 });
  }
  if (outcome === BUSY) {
    return failBusy();
  }
  return outcome === "gone" ? failGone() : failSignedOut();
});
