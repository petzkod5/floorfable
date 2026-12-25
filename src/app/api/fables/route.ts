import { newFableStampSchema } from "../../../lib/fable.ts";
import { readFable } from "../../../server/fable-form.ts";
import { replyToSave } from "../../../server/fable-replies.ts";
import { listFables } from "../../../server/fables.ts";
import { requireUser, requireUserOnThisSite } from "../../../server/requests.ts";
import { createFable } from "../../../server/save-fable.ts";

export const runtime = "nodejs";

export async function GET(request: Request): Promise<Response> {
  const user = await requireUser(request);
  if (user instanceof Response) {
    return user;
  }
  return Response.json({ fables: await listFables(user.id) }, { headers: { "cache-control": "private, no-store" } });
}

export async function POST(request: Request): Promise<Response> {
  const user = await requireUserOnThisSite(request);
  if (user instanceof Response) {
    return user;
  }
  const form = await readFable(request, newFableStampSchema);
  if (form instanceof Response) {
    return form;
  }
  return replyToSave(await createFable(user.id, form.stamp, form.fable), 201);
}
