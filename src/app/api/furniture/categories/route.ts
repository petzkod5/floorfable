import { explainCatalogFailure, listStoreCategories } from "../../../../server/catalog/browse.ts";
import { requireUser } from "../../../../server/requests.ts";

export const runtime = "nodejs";

export async function GET(request: Request): Promise<Response> {
  const user = await requireUser(request);
  if (user instanceof Response) {
    return user;
  }
  try {
    return Response.json(await listStoreCategories(), { headers: { "cache-control": "private, no-store" } });
  } catch (error) {
    return explainCatalogFailure(error);
  }
}
