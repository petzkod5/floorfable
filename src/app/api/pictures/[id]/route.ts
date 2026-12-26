import { explainFailure } from "../../../../server/explain-failure.ts";
import { failPictureGone } from "../../../../server/fable-replies.ts";
import { findPrepared } from "../../../../server/pictures.ts";
import { requireUser } from "../../../../server/requests.ts";
import { openFile } from "../../../../server/storage.ts";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Context): Promise<Response> {
  const user = await requireUser(request);
  if (user instanceof Response) {
    return user;
  }
  const { id } = await params;
  const picture = await findPrepared(user.id, id);
  if (!picture) {
    return failPictureGone();
  }
  try {
    const file = await openFile(picture.key, request.signal);
    return new Response(file.transformToWebStream(), {
      headers: {
        "content-type": picture.type,
        "cache-control": "private, no-store",
        "x-content-type-options": "nosniff",
        "content-security-policy": "default-src 'none'; sandbox",
      },
    });
  } catch (error) {
    return explainFailure(request, error);
  }
}
