import { sql } from "kysely";

import { currentDatabase } from "../current-database.ts";
import { deleteFile } from "../storage.ts";

const AT_ONCE = 20;

export async function deleteOldFiles(isMine: () => Promise<boolean>): Promise<void> {
  const keys = await findOldFiles();
  if (keys.length === 0 || !(await isMine())) {
    return;
  }
  const outcomes = await Promise.allSettled(keys.map(async (key) => deleteFile(key)));
  const deleted = keys.filter((_, index) => outcomes[index]?.status === "fulfilled");
  await sql`DELETE FROM deleted_files WHERE key = ANY(${deleted}::uuid[])`.execute(currentDatabase());
  const failure = outcomes.find(({ status }) => status === "rejected");
  if (deleted.length === 0 && failure?.status === "rejected") {
    throw failure.reason;
  }
  await deleteOldFiles(isMine);
}

async function findOldFiles(): Promise<string[]> {
  const { rows } = await sql<{ key: string }>`
    SELECT key FROM deleted_files
    WHERE deleted_at <= clock_timestamp() - interval '1 day'
      AND NOT EXISTS (SELECT FROM pictures WHERE pictures.key = deleted_files.key)
    ORDER BY random() LIMIT ${AT_ONCE}
  `.execute(currentDatabase());
  return rows.map(({ key }) => key);
}
