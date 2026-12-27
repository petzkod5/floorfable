import { BUSY } from "../../../../../lib/auth-messages.ts";
import { tasteProfileSchema } from "../../../../../lib/design/taste.ts";
import { readTaste, saveTaste } from "../../../../../server/designs/taste-profiles.ts";
import { failBusy, failGone } from "../../../../../server/fable-replies.ts";
import { failSignedOut, readJson, requireUser, requireUserOnThisSite } from "../../../../../server/requests.ts";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

const MOST_BYTES = 200_000;

export async function GET(request: Request, { params }: Context): Promise<Response> {
  const user = await requireUser(request);
  if (user instanceof Response) {
    return user;
  }
  const { id } = await params;
  const taste = await readTaste({ userId: user.id, id });
  return taste ? Response.json(taste, { headers: { "cache-control": "private, no-store" } }) : failGone();
}

export async function PUT(request: Request, { params }: Context): Promise<Response> {
  const user = await requireUserOnThisSite(request);
  if (user instanceof Response) {
    return user;
  }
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
}
