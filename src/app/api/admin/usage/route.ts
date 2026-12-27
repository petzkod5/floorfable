import { z } from "zod";

import { usagePeriodSchema } from "../../../../lib/usage.ts";
import { adminRoute } from "../../../../server/admin.ts";
import { fail } from "../../../../server/requests.ts";
import { readUsage } from "../../../../server/usage/read-usage.ts";

export const runtime = "nodejs";

const questionSchema = z.object({ period: usagePeriodSchema, leavesOutAdmins: z.stringbool() });

async function read(request: Request): Promise<Response> {
  const { searchParams } = new URL(request.url);
  const question = questionSchema.safeParse(Object.fromEntries(searchParams));
  if (!question.success) {
    return fail(400, "There are no numbers for that period.");
  }
  return Response.json(await readUsage(question.data), { headers: { "cache-control": "private, no-store" } });
}

export const { GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS } = adminRoute({ GET: read });
