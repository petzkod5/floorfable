import { PRIVATE_PICTURE } from "../../../../../server/private-picture.ts";
import { fail, requireUser } from "../../../../../server/requests.ts";
import { findThumbnail, THUMBNAIL_TYPE } from "../../../../../server/thumbnails.ts";

export const runtime = "nodejs";

const KEPT_FOR_A_WEEK = { ...PRIVATE_PICTURE, "cache-control": "private, max-age=604800" };

type Context = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Context): Promise<Response> {
  const user = await requireUser(request);
  if (user instanceof Response) {
    return user;
  }
  const { id } = await params;
  const thumbnail = await findThumbnail(user.id, id);
  if (!thumbnail) {
    return fail(404, "There's no small picture of that Fable.");
  }
  if ("address" in thumbnail) {
    return new Response(null, { status: 307, headers: { ...KEPT_FOR_A_WEEK, location: thumbnail.address } });
  }
  return new Response(thumbnail.drawn, { headers: { ...KEPT_FOR_A_WEEK, "content-type": THUMBNAIL_TYPE } });
}
