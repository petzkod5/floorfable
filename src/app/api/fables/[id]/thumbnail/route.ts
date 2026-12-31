import { PRIVATE_PICTURE } from "../../../../../server/private-picture.ts";
import { fail, requireUser } from "../../../../../server/requests.ts";
import { findThumbnail, THUMBNAIL_TYPE } from "../../../../../server/thumbnails.ts";

export const runtime = "nodejs";

const KEPT_FOR_30_DAYS = { ...PRIVATE_PICTURE, "cache-control": "private, max-age=2592000, immutable" };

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
  return new Response(thumbnail, { headers: { ...KEPT_FOR_30_DAYS, "content-type": THUMBNAIL_TYPE } });
}
