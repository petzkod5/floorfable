import { draftFileSchema } from "../../../../../lib/model-reviews.ts";
import type { DraftFile } from "../../../../../lib/model-reviews.ts";
import { adminRoute } from "../../../../../server/admin.ts";
import { explainModelFailure, readDraftFile } from "../../../../../server/catalog/model-reviews.ts";
import { fail } from "../../../../../server/requests.ts";

export const runtime = "nodejs";

const TYPES: Record<DraftFile["file"], string> = { shape: "model/gltf-binary", texture: "image/webp" };

async function send(request: Request): Promise<Response> {
  const { searchParams } = new URL(request.url);
  const { data: wanted } = draftFileSchema.safeParse(Object.fromEntries(searchParams));
  if (!wanted) {
    return fail(400, "Say which file of which draft to open.");
  }
  try {
    return new Response(await readDraftFile(wanted), {
      headers: {
        "content-type": TYPES[wanted.file],
        "cache-control": "private, no-store",
        "x-content-type-options": "nosniff",
        "content-security-policy": "default-src 'none'; sandbox",
      },
    });
  } catch (error) {
    return explainModelFailure(error);
  }
}

export const { GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS } = adminRoute({ GET: send });
