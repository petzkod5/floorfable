import { sql } from "kysely";

import { currentDatabase } from "../../../server/current-database.ts";
import { fail } from "../../../server/requests.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  try {
    await sql`SELECT 1`.execute(currentDatabase());
    return Response.json({ status: "ok" }, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    console.error("The database can't be used:", error);
    return fail(503, "Floorfable can't use its database.");
  }
}
