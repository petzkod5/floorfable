import type { PeopleReply } from "../../../../lib/people.ts";
import { adminRoute } from "../../../../server/admin.ts";
import { db } from "../../../../server/db.ts";
import { listPeople } from "../../../../server/managed-people.ts";

export const runtime = "nodejs";

async function list(): Promise<Response> {
  const people = listPeople(await db());
  return Response.json({ people } satisfies PeopleReply, { headers: { "cache-control": "private, no-store" } });
}

export const { GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS } = adminRoute({ GET: list });
