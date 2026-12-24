import { fableChangesSchema } from "../../../../lib/fable.ts";
import { readFable } from "../../../../server/fable-form.ts";
import {
  deleteFable,
  getFable,
  MAX_ARRANGEMENT_LENGTH,
  MAX_PLAN_LENGTH,
  replaceFable,
  updateFable,
} from "../../../../server/fables.ts";
import { fail, readJson, requireUser, requireUserOnThisSite } from "../../../../server/requests.ts";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

const MAX_CHANGES_LENGTH = MAX_PLAN_LENGTH + MAX_ARRANGEMENT_LENGTH;
const NOT_FOUND = "That Fable isn't saved any more.";

export async function GET(request: Request, { params }: Context): Promise<Response> {
  const user = await requireUser(request);
  if (user instanceof Response) {
    return user;
  }
  const { id } = await params;
  const fable = await getFable(user.id, id);
  return fable ? Response.json(fable, { headers: { "cache-control": "private, no-store" } }) : fail(404, NOT_FOUND);
}

export async function PATCH(request: Request, { params }: Context): Promise<Response> {
  const user = await requireUserOnThisSite(request);
  if (user instanceof Response) {
    return user;
  }
  const changes = await readJson(request, fableChangesSchema, MAX_CHANGES_LENGTH);
  if (changes instanceof Response) {
    return changes;
  }
  const { id } = await params;
  const fable = await updateFable(user.id, id, changes);
  return fable ? Response.json(fable) : fail(404, NOT_FOUND);
}

export async function PUT(request: Request, { params }: Context): Promise<Response> {
  const user = await requireUserOnThisSite(request);
  if (user instanceof Response) {
    return user;
  }
  const fable = await readFable(request);
  if (fable instanceof Response) {
    return fable;
  }
  const { id } = await params;
  return (await replaceFable(user.id, id, fable)) ? Response.json({ id }) : fail(404, NOT_FOUND);
}

export async function DELETE(request: Request, { params }: Context): Promise<Response> {
  const user = await requireUserOnThisSite(request);
  if (user instanceof Response) {
    return user;
  }
  const { id } = await params;
  return (await deleteFable(user.id, id)) ? new Response(null, { status: 204 }) : fail(404, NOT_FOUND);
}
