import { explainCatalogFailure, listStoreCategories } from "../../../../server/catalog/browse.ts";
import { userRoute } from "../../../../server/requests.ts";

export const runtime = "nodejs";

export const GET = userRoute(async () => {
  try {
    return Response.json(await listStoreCategories(), { headers: { "cache-control": "private, no-store" } });
  } catch (error) {
    return explainCatalogFailure(error);
  }
});
