import { z } from "zod";

import { auditGroupSchema } from "../../../../lib/audit.ts";
import { adminRoute } from "../../../../server/admin.ts";
import { positionSchema, readAuditLog } from "../../../../server/audit-log.ts";
import { db } from "../../../../server/db.ts";
import { fail } from "../../../../server/requests.ts";

export const runtime = "nodejs";

const questionSchema = z.object({ group: auditGroupSchema.optional(), before: positionSchema.optional() });

async function read(request: Request): Promise<Response> {
  const { searchParams } = new URL(request.url);
  const question = questionSchema.safeParse(Object.fromEntries(searchParams));
  if (!question.success) {
    return fail(400, "That part of the audit log doesn't exist.");
  }
  const part = readAuditLog(await db(), question.data);
  return Response.json(part, { headers: { "cache-control": "private, no-store" } });
}

export const { GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS } = adminRoute({ GET: read });
