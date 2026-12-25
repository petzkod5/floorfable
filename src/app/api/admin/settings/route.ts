import { adminRoute } from "../../../../server/admin.ts";
import { db } from "../../../../server/db.ts";
import { readSettings } from "../../../../server/settings.ts";

export const runtime = "nodejs";

async function read(): Promise<Response> {
  return Response.json(readSettings(await db()), { headers: { "cache-control": "private, no-store" } });
}

export const { GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS } = adminRoute({ GET: read });
