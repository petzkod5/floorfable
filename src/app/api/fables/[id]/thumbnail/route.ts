import { fail, requireUser } from "../../../../../server/requests.ts";
import { findThumbnail, THUMBNAIL_TYPE } from "../../../../../server/thumbnails.ts";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Context): Promise<Response> {
  const user = await requireUser(request);
  if (user instanceof Response) {
    return user;
  }
  const { id } = await params;
  const thumbnail = await findThumbnail(user.id, id);
  if (thumbnail === null) {
    return fail(404, "There's no small picture of that Fable.");
  }
  return new Response(thumbnail, {
    headers: {
      "content-type": THUMBNAIL_TYPE,
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
      "content-security-policy": "default-src 'none'; sandbox",
    },
  });
}
