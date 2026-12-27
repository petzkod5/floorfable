import { resultsSchema } from "../../../../../lib/assistant/conversation.ts";
import { replyToChange } from "../../../../../server/assistant/change-route.ts";
import type { Context } from "../../../../../server/assistant/change-route.ts";
import { takeResults } from "../../../../../server/assistant/continue-message.ts";
import { readJson } from "../../../../../server/requests.ts";

export const runtime = "nodejs";

const MOST_BYTES = 4_000_000;

export async function POST(request: Request, context: Context): Promise<Response> {
  return replyToChange(request, context, async (user, id) => {
    const results = await readJson(request, resultsSchema, MOST_BYTES);
    return results instanceof Response ? results : takeResults(user, id, results);
  });
}
