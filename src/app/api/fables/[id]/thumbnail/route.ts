import { addressOf } from "../../../../../lib/picture.ts";
import { explainFailure } from "../../../../../server/explain-failure.ts";
import { failGone } from "../../../../../server/fable-replies.ts";
import { requireUser } from "../../../../../server/requests.ts";
import { findPictureOfFable, shrinkToThumbnail, THUMBNAIL_TYPE } from "../../../../../server/thumbnails.ts";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Context): Promise<Response> {
  const user = await requireUser(request);
  if (user instanceof Response) {
    return user;
  }
  const { id } = await params;
  const picture = await findPictureOfFable(user.id, id);
  if (!picture) {
    return failGone();
  }
  if ("builtIn" in picture) {
    return new Response(null, {
      status: 307,
      headers: { location: addressOf(picture), "cache-control": "private, no-store" },
    });
  }
  try {
    const thumbnail = await shrinkToThumbnail({ userId: user.id, id: picture.id }, request.signal);
    return new Response(thumbnail, {
      headers: {
        "content-type": THUMBNAIL_TYPE,
        "cache-control": "private, no-store",
        "x-content-type-options": "nosniff",
        "content-security-policy": "default-src 'none'; sandbox",
      },
    });
  } catch (error) {
    return explainFailure(request, error);
  }
}
