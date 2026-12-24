import { getPicture } from "../../../../../server/fables.ts";
import { fail, requireUser } from "../../../../../server/requests.ts";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Context): Promise<Response> {
  const user = await requireUser(request);
  if (user instanceof Response) {
    return user;
  }
  const { id } = await params;
  const floor = Number(new URL(request.url).searchParams.get("floor") ?? 0);
  const picture = Number.isSafeInteger(floor) ? await getPicture(user.id, id, floor) : null;
  if (!picture) {
    return fail(404, "That Fable isn't saved any more.");
  }
  return new Response(picture.data, {
    headers: {
      "content-type": picture.type,
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
      "content-security-policy": "default-src 'none'; sandbox",
    },
  });
}
