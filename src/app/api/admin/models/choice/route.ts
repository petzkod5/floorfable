import { modelChoiceSchema } from "../../../../../lib/model-reviews.ts";
import type { Admin } from "../../../../../server/admin-change.ts";
import { adminRoute } from "../../../../../server/admin.ts";
import { explainModelFailure, saveModelChoice } from "../../../../../server/catalog/model-reviews.ts";
import { readJson } from "../../../../../server/requests.ts";

export const runtime = "nodejs";

const MAX_LENGTH = 4000;

async function choose(request: Request, admin: Admin): Promise<Response> {
  const wanted = await readJson(request, modelChoiceSchema, MAX_LENGTH);
  if (wanted instanceof Response) {
    return wanted;
  }
  try {
    await saveModelChoice(admin.id, wanted);
    return new Response(null, { status: 204 });
  } catch (error) {
    return explainModelFailure(error);
  }
}

export const { GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS } = adminRoute({ POST: choose });
