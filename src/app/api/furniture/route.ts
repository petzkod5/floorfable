import { furnitureSearchSchema } from "../../../lib/store-furniture.ts";
import { browseFurniture, explainCatalogFailure } from "../../../server/catalog/browse.ts";
import { fail, requireUser } from "../../../server/requests.ts";
import { recordUsage } from "../../../server/usage/record-usage.ts";

export const runtime = "nodejs";

export async function GET(request: Request): Promise<Response> {
  const user = await requireUser(request);
  if (user instanceof Response) {
    return user;
  }
  const { searchParams } = new URL(request.url);
  const { data: search, error } = furnitureSearchSchema.safeParse(Object.fromEntries(searchParams));
  if (!search) {
    return fail(400, error.issues[0]?.message ?? "Those filters weren't understood.");
  }
  try {
    const page = await browseFurniture(search);
    recordUsage([{ name: "stores-browsed", at: new Date(), userId: user.id, fableId: null, details: {} }]);
    return Response.json(page, { headers: { "cache-control": "private, no-store" } });
  } catch (error_) {
    return explainCatalogFailure(error_);
  }
}
