import { furnitureSearchSchema } from "../../../lib/store-furniture.ts";
import { browseFurniture, explainCatalogFailure } from "../../../server/catalog/browse.ts";
import { fail, requireUser } from "../../../server/requests.ts";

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
    return Response.json(await browseFurniture(search), { headers: { "cache-control": "private, no-store" } });
  } catch (error_) {
    return explainCatalogFailure(error_);
  }
}
