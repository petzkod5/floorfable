import { adminRoute } from "../../../../server/admin.ts";
import { explainModelFailure, listModelReviews } from "../../../../server/catalog/model-reviews.ts";

export const runtime = "nodejs";

async function list(): Promise<Response> {
  try {
    return Response.json(await listModelReviews(), { headers: { "cache-control": "private, no-store" } });
  } catch (error) {
    return explainModelFailure(error);
  }
}

export const { GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS } = adminRoute({ GET: list });
