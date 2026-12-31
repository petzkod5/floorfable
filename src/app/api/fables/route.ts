import { newFableSchema } from "../../../lib/fable.ts";
import { readFable } from "../../../server/fable-form.ts";
import { replyToSave } from "../../../server/fable-replies.ts";
import { listFables } from "../../../server/fables.ts";
import { userRoute } from "../../../server/requests.ts";
import { createFable } from "../../../server/save-fable.ts";

export const runtime = "nodejs";

export const GET = userRoute(async (user) =>
  Response.json({ fables: await listFables(user.id) }, { headers: { "cache-control": "private, no-store" } }),
);

export const POST = userRoute(async (user, request) => {
  const fable = await readFable(request, newFableSchema);
  if (fable instanceof Response) {
    return fable;
  }
  return replyToSave(await createFable(user, fable), 201);
});
