import { furnitureSearchSchema } from "../../../lib/store-furniture.ts";
import { browseFurniture, explainCatalogFailure } from "../../../server/catalog/browse.ts";
import { fail, requireUser } from "../../../server/requests.ts";
import { recordUse } from "../../../server/usage/record-use.ts";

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
    recordUse({ userId: user.id, what: { name: "stores-browsed" } });
    return Response.json(page, { headers: { "cache-control": "private, no-store" } });
  } catch (error_) {
    return explainCatalogFailure(error_);
  }
}
