import { explainFailure } from "../../../../server/explain-failure.ts";
import { failPictureGone } from "../../../../server/fable-replies.ts";
import { findPrepared } from "../../../../server/pictures.ts";
import { PRIVATE_PICTURE } from "../../../../server/private-picture.ts";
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
  const etag = `"${picture.id}"`;
  const headers = { ...PRIVATE_PICTURE, "cache-control": "private, no-cache", ...(showsItsEnd(request) && { etag }) };
  if (request.headers.get("if-none-match")?.includes(etag) === true) {
    return new Response(null, { status: 304, headers });
  }
  try {
    const file = await openFile(picture.key, request.signal);
    return new Response(file.transformToWebStream(), {
      headers: { ...headers, "content-type": picture.type },
    });
  } catch (error) {
    return explainFailure(request, error);
  }
}

function showsItsEnd(request: Request): boolean {
  return request.headers.get("connection") !== "close";
}
