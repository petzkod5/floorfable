import { replyToChange } from "../../../../../server/assistant/change-route.ts";
import type { Context } from "../../../../../server/assistant/change-route.ts";
import { goOn } from "../../../../../server/assistant/continue-message.ts";

export const runtime = "nodejs";

export async function POST(request: Request, context: Context): Promise<Response> {
  return replyToChange(request, context, goOn);
}
