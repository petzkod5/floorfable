import { modelsWantedSchema } from "../../../../lib/store-models.ts";
import { explainCatalogFailure } from "../../../../server/catalog/browse.ts";
import { findReadyModels } from "../../../../server/catalog/store-models.ts";
import { readJson, userRoute } from "../../../../server/requests.ts";

export const runtime = "nodejs";

const MAX_BYTES = 64 * 1024;

export const POST = userRoute(async (_user, request) => {
  const wanted = await readJson(request, modelsWantedSchema, MAX_BYTES);
  if (wanted instanceof Response) {
    return wanted;
  }
  try {
    const models = await findReadyModels(wanted.products);
    return Response.json({ models }, { headers: { "cache-control": "private, no-store" } });
  } catch (error) {
    return explainCatalogFailure(error);
  }
});
