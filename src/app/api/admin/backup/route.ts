import type { LastBackupReply } from "../../../../lib/last-backup.ts";
import { adminRoute } from "../../../../server/admin.ts";
import { readLastBackup } from "../../../../server/backup/last-backup.ts";

export const runtime = "nodejs";

async function read(): Promise<Response> {
  const reply: LastBackupReply = { last: await readLastBackup() };
  return Response.json(reply, { headers: { "cache-control": "private, no-store" } });
}

export const { GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS } = adminRoute({ GET: read });
