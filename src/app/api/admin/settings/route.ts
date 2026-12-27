import { adminRoute } from "../../../../server/admin.ts";
import { readSettings } from "../../../../server/settings.ts";

async function read(): Promise<Response> {
  return Response.json(await readSettings(), { headers: { "cache-control": "private, no-store" } });
}

export const { GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS } = adminRoute({ GET: read });
