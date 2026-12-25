import type { HistoryReply } from "../../../../../lib/people.ts";
import { adminRoute } from "../../../../../server/admin.ts";
import { readHistory } from "../../../../../server/audit-log.ts";
import { db } from "../../../../../server/db.ts";
import { failGoneAccount } from "../../../../../server/managed-people.ts";
import { findConfirmedAccount } from "../../../../../server/people.ts";

export const runtime = "nodejs";

async function read(request: Request): Promise<Response> {
  const database = await db();
  const person = findConfirmedAccount(database, new URL(request.url).searchParams.get("id") ?? "");
  if (!person) {
    return failGoneAccount();
  }
  const entries = readHistory(database, person.email);
  return Response.json({ entries } satisfies HistoryReply, { headers: { "cache-control": "private, no-store" } });
}

export const { GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS } = adminRoute({ GET: read });
