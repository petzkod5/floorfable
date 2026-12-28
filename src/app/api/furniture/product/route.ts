import { catalogIdSchema } from "../../../../lib/arrangement.ts";
import { explainCatalogFailure, findStoreProduct } from "../../../../server/catalog/browse.ts";
import { fail, userRoute } from "../../../../server/requests.ts";

export const runtime = "nodejs";

export const GET = userRoute(async (_user, request) => {
  const { data: id } = catalogIdSchema.safeParse(new URL(request.url).searchParams.get("id"));
  if (id === undefined) {
    return fail(400, "Say which product to look up.");
  }
  try {
    const product = await findStoreProduct(id);
    return product
      ? Response.json({ product }, { headers: { "cache-control": "private, no-store" } })
      : fail(404, "The stores don't know that product.");
  } catch (error) {
    return explainCatalogFailure(error);
  }
});
