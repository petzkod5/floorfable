import { MAX_FABLES } from "../../../lib/fable.ts";
import { readFable } from "../../../server/fable-form.ts";
import { createFable, listFables } from "../../../server/fables.ts";
import { fail, requireUser, requireUserOnThisSite } from "../../../server/requests.ts";

export const runtime = "nodejs";

const FULL = `You've saved ${MAX_FABLES} Fables, which is the most there's room for. Delete one to save another.`;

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
  const fable = await readFable(request);
  if (fable instanceof Response) {
    return fable;
  }
  const id = await createFable(user.id, fable);
  return id === null ? fail(409, FULL) : Response.json({ id }, { status: 201 });
}
