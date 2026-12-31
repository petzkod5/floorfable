import { modelFileSchema } from "../../../../../lib/store-models.ts";
import type { ModelFile } from "../../../../../lib/store-models.ts";
import { explainCatalogFailure } from "../../../../../server/catalog/browse.ts";
import { openModelFile } from "../../../../../server/catalog/store-models.ts";
import { fail, userRoute } from "../../../../../server/requests.ts";

export const runtime = "nodejs";

const TYPES: Record<ModelFile["file"], string> = { shape: "model/gltf-binary", texture: "image/webp" };

export const GET = userRoute(async (_user, request) => {
  const { data: wanted } = modelFileSchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!wanted) {
    return fail(400, "Say which file of which product's 3D model to open.");
  }
  try {
    const file = await openModelFile(wanted);
    return file
      ? new Response(file, {
          headers: {
            "content-type": TYPES[wanted.file],
            "cache-control": "private, max-age=31536000, immutable",
            "x-content-type-options": "nosniff",
            "content-security-policy": "default-src 'none'; sandbox",
          },
        })
      : fail(404, "The stores don't have that 3D model.");
  } catch (error) {
    return explainCatalogFailure(error);
  }
});
