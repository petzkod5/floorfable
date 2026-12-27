import { BUSY } from "../../../../lib/auth-messages.ts";
import { replacedFableSchema } from "../../../../lib/fable.ts";
import { readChanges, readFable } from "../../../../server/fable-form.ts";
import { failBusy, failGone, replyToSave } from "../../../../server/fable-replies.ts";
import { deleteFable, getFable } from "../../../../server/fables.ts";
import { failSignedOut, requireUser, requireUserOnThisSite } from "../../../../server/requests.ts";
import { changeFable, replaceFable } from "../../../../server/save-fable.ts";
import { recordUsage } from "../../../../server/usage/record-usage.ts";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Context): Promise<Response> {
  const user = await requireUser(request);
  if (user instanceof Response) {
    return user;
  }
  const { id } = await params;
  const fable = await getFable(user.id, id);
  if (!fable) {
    return failGone();
  }
  recordUsage([{ name: "fable-opened", at: new Date(), userId: user.id, fableId: fable.id, details: {} }]);
  return Response.json(fable, { headers: { "cache-control": "private, no-store" } });
}

export async function PATCH(request: Request, { params }: Context): Promise<Response> {
  const user = await requireUserOnThisSite(request);
  if (user instanceof Response) {
    return user;
  }
  const changed = await readChanges(request);
  if (changed instanceof Response) {
    return changed;
  }
  const { id } = await params;
  return replyToSave(await changeFable({ owner: user, id }, changed));
}

export async function PUT(request: Request, { params }: Context): Promise<Response> {
  const user = await requireUserOnThisSite(request);
  if (user instanceof Response) {
    return user;
  }
  const fable = await readFable(request, replacedFableSchema);
  if (fable instanceof Response) {
    return fable;
  }
  const { id } = await params;
  return replyToSave(await replaceFable({ owner: user, id }, fable));
}

export async function DELETE(request: Request, { params }: Context): Promise<Response> {
  const user = await requireUserOnThisSite(request);
  if (user instanceof Response) {
    return user;
  }
  const { id } = await params;
  const isDeleted = await deleteFable(user, id);
  if (isDeleted === BUSY) {
    return failBusy();
  }
  if (isDeleted === "signed-out") {
    return failSignedOut();
  }
  return isDeleted ? new Response(null, { status: 204 }) : failGone();
}
