import { catalogIdSchema } from "../../../../lib/arrangement.ts";
import { explainCatalogFailure, findStoreProduct } from "../../../../server/catalog/browse.ts";
import { fail, requireUser } from "../../../../server/requests.ts";

export const runtime = "nodejs";

export async function GET(request: Request): Promise<Response> {
  const user = await requireUser(request);
  if (user instanceof Response) {
    return user;
  }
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
}
